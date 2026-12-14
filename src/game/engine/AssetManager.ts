import * as THREE from 'three'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'meshoptimizer'

export interface MeshPrototype {
  name: string
  parts: {
    geometry: THREE.BufferGeometry
    material: THREE.Material
  }[]
}

export interface PBRTextureBundle {
  diffuse: THREE.Texture
  normal: THREE.Texture
  roughness: THREE.Texture
  ao: THREE.Texture
}

let sharedKTX2Loader: KTX2Loader | null = null
let sharedGLTFLoader: GLTFLoader | null = null
const gltfCache = new Map<string, Promise<THREE.Group>>()
const gltfClipsCache = new Map<string, Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>>()
const pbrTexCache = new Map<string, PBRTextureBundle>()

// Shared wind shader uniform updated every frame with zero allocations
export const SHARED_WIND_UNIFORMS = {
  uTime: { value: 0 },
  uWindStrength: { value: 1.0 },
  uPlayerPos: { value: new THREE.Vector3(0, 0, 0) },
  uCameraPos: { value: new THREE.Vector3(0, 10, 10) },
}

export function initializeLoaders(renderer: THREE.WebGLRenderer): GLTFLoader {
  if (!sharedKTX2Loader) {
    const loader = new KTX2Loader()
    loader.setTranscoderPath('/basis/')
    loader.detectSupport(renderer)
    sharedKTX2Loader = loader
  }
  if (!sharedGLTFLoader) {
    sharedGLTFLoader = new GLTFLoader()
    sharedGLTFLoader.setMeshoptDecoder(MeshoptDecoder)
  }
  sharedGLTFLoader.setKTX2Loader(sharedKTX2Loader)
  return sharedGLTFLoader
}

export function getGLTFLoader(): GLTFLoader {
  if (!sharedGLTFLoader) {
    sharedGLTFLoader = new GLTFLoader()
    sharedGLTFLoader.setMeshoptDecoder(MeshoptDecoder)
    if (sharedKTX2Loader) {
      sharedGLTFLoader.setKTX2Loader(sharedKTX2Loader)
    }
  }
  return sharedGLTFLoader
}

export function loadGLTFWithDecoders(url: string): Promise<THREE.Group> {
  let p = gltfCache.get(url)
  if (!p) {
    p = new Promise((resolve, reject) => {
      getGLTFLoader().load(
        url,
        (gltf) => resolve(gltf.scene),
        undefined,
        (err) => {
          gltfCache.delete(url)
          reject(err)
        }
      )
    })
    gltfCache.set(url, p)
  }
  return p
}

export function loadGLTFWithAnimations(
  url: string
): Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }> {
  let p = gltfClipsCache.get(url)
  if (!p) {
    p = new Promise((resolve, reject) => {
      getGLTFLoader().load(
        url,
        (gltf) => resolve({ scene: gltf.scene, animations: gltf.animations }),
        undefined,
        (err) => {
          gltfClipsCache.delete(url)
          reject(err)
        }
      )
    })
    gltfClipsCache.set(url, p)
  }
  return p
}

/**
 * Loads a cached Poly Haven 1K PBR Texture bundle (Diffuse, Normal, Roughness, AO)
 */
export function loadPBRTextureBundle(
  folder: string,
  repeat = 1
): PBRTextureBundle {
  const key = `${folder}_${repeat}`
  const cached = pbrTexCache.get(key)
  if (cached) return cached

  const texLoader = new THREE.TextureLoader()
  const setupTex = (file: string, isSRGB: boolean) => {
    const tex = texLoader.load(`/assets/textures/${folder}/${file}`)
    tex.wrapS = THREE.RepeatWrapping
    tex.wrapT = THREE.RepeatWrapping
    tex.repeat.set(repeat, repeat)
    tex.anisotropy = 2
    tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace
    return tex
  }

  const bundle: PBRTextureBundle = {
    diffuse: setupTex('Diffuse.jpg', true),
    normal: setupTex('nor_gl.jpg', false),
    roughness: setupTex('Rough.jpg', false),
    ao: setupTex('AO.jpg', false),
  }
  pbrTexCache.set(key, bundle)
  return bundle
}

/**
 * Injects GPU-instanced wind sway + optional foreground camera occlusion dithering on foliage materials.
 */
export function enhanceFoliageMaterial(
  mat: THREE.Material,
  windHeightStart: number,
  windHeightMax: number,
  windAmp: number,
  enableSightlineFade = true
): THREE.Material {
  const std = mat.clone() as THREE.MeshStandardMaterial
  const matName = (std.name || '').toLowerCase()
  const isLeavesOrFern =
    /twig|fern|grass|cover|sapling|leaf|leaves|shrub|calathea|nettle/.test(matName) ||
    std.transparent
  const isBarkOrWood =
    !isLeavesOrFern &&
    /island_tree_02|pachira.*bark|bark|trunk|stump|root/.test(matName)

  if (isLeavesOrFern) {
    std.side = THREE.DoubleSide
    std.alphaTest = 0.4
    std.transparent = false
    std.depthWrite = true
    std.roughness = Math.max(0.65, std.roughness ?? 0.75)
    // Natural deep woodland foliage balance without neon glow. Visual pass: the albedo
    // boost and green self-illumination were lowered so leaves are lit by the sun/sky rather
    // than glowing uniformly (see 3D_VISUAL_ENHANCEMENT_REPORT.md).
    std.color.setRGB(0.96, 1.0, 0.9)
    std.emissive.set('#0b140e')
    std.emissiveIntensity = 0.08
  }

  const useSightlineFade = isLeavesOrFern && enableSightlineFade

  std.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = SHARED_WIND_UNIFORMS.uTime
    shader.uniforms.uWindStrength = SHARED_WIND_UNIFORMS.uWindStrength
    shader.uniforms.uPlayerPos = SHARED_WIND_UNIFORMS.uPlayerPos
    shader.uniforms.uCameraPos = SHARED_WIND_UNIFORMS.uCameraPos

    shader.vertexShader =
      `
      uniform float uTime;
      uniform float uWindStrength;
      varying vec3 vFoliageWorldPos;
      varying float vBarkLocalY;
      varying float vFoliageTint;
      ` + shader.vertexShader

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      vBarkLocalY = position.y;
      float swayMask = smoothstep(${windHeightStart.toFixed(2)}, ${windHeightMax.toFixed(2)}, position.y);
      #ifdef USE_INSTANCING
        vec4 wOrigin = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec4 wVertex = instanceMatrix * vec4(transformed, 1.0);
      #else
        vec4 wOrigin = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        vec4 wVertex = modelMatrix * vec4(transformed, 1.0);
      #endif
      float phase = wOrigin.x * 0.27 + wOrigin.z * 0.31;
      float gust = sin(uTime * 1.45 + phase) * 0.65 + sin(uTime * 2.9 + phase * 1.7) * 0.35;
      transformed.x += gust * ${windAmp.toFixed(3)} * swayMask * uWindStrength;
      transformed.z += cos(uTime * 1.15 + phase) * ${(windAmp * 0.55).toFixed(3)} * swayMask * uWindStrength;
      vFoliageWorldPos = wVertex.xyz;
      // Stable per-instance tonal seed (no extra attributes or draw calls)
      vFoliageTint = fract(sin(wOrigin.x * 12.9898 + wOrigin.z * 78.233) * 43758.5453);
      `
    )

    if (isBarkOrWood) {
      shader.fragmentShader =
        `
        varying float vBarkLocalY;
        ` + shader.fragmentShader

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        #include <map_fragment>
        // Blend damp mossy forest soil skirt around trunk base (clears photogrammetry light ground rim)
        diffuseColor.rgb *= mix(vec3(0.19, 0.16, 0.10), vec3(1.0), smoothstep(0.05, 0.50, vBarkLocalY));
        `
      )
    }

    if (isLeavesOrFern) {
      shader.fragmentShader =
        `
        varying float vFoliageTint;
        ` + shader.fragmentShader

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        #include <map_fragment>
        // Per-plant variation: some cooler/darker, some drier/olive, so canopies stop
        // reading as one cloned green.
        diffuseColor.rgb *= mix(vec3(0.82, 0.88, 0.84), vec3(1.05, 1.0, 0.84), vFoliageTint);
        `
      )
    }

    if (useSightlineFade) {
      shader.fragmentShader =
        `
        uniform vec3 uPlayerPos;
        uniform vec3 uCameraPos;
        varying vec3 vFoliageWorldPos;
        ` + shader.fragmentShader

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <alphatest_fragment>',
        `
        #include <alphatest_fragment>
        // Smoothly stipple-fade high branches directly blocking camera-to-explorer sightline (early-out below eye level)
        if (vFoliageWorldPos.y > uPlayerPos.y + 1.1) {
          vec3 camToPlayer = uPlayerPos + vec3(0.0, 1.3, 0.0) - uCameraPos;
          float rayLen = length(camToPlayer);
          if (rayLen > 2.4) {
            vec3 rayDir = camToPlayer / rayLen;
            vec3 toFrag = vFoliageWorldPos - uCameraPos;
            float proj = dot(toFrag, rayDir);
            if (proj > 0.4 && proj < rayLen - 0.7) {
              float perpDist = length(toFrag - rayDir * proj);
              if (perpDist < 1.15) {
                float hash = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
                if (hash > smoothstep(0.25, 1.15, perpDist)) discard;
              }
            }
          }
        }
        `
      )
    }
  }
  std.customProgramCacheKey = () =>
    `tideline_wind_fade_v5_${windHeightStart}_${windHeightMax}_${windAmp}_${useSightlineFade}_${isBarkOrWood}_${isLeavesOrFern}`

  return std
}

/**
 * Bakes node transform cleanly into new Float32 geometry attributes so
 * KHR_mesh_quantization (Int16/Int8 normalized) never wraps or truncates.
 * When recenterBelow is true, shifts X/Z center to 0 and minY to 0.
 */
function bakeWorldTransformToFloatGeometry(
  src: THREE.BufferGeometry,
  matrixWorld: THREE.Matrix4,
  recenterBelow = false
): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry()
  const posAttr = src.getAttribute('position')
  const normAttr = src.getAttribute('normal')

  if (posAttr) {
    const outPos = new Float32Array(posAttr.count * 3)
    const v = new THREE.Vector3()
    let minX = Infinity
    let maxX = -Infinity
    let minY = Infinity
    let minZ = Infinity
    let maxZ = -Infinity

    for (let i = 0; i < posAttr.count; i++) {
      v.fromBufferAttribute(posAttr, i).applyMatrix4(matrixWorld)
      outPos[i * 3] = v.x
      outPos[i * 3 + 1] = v.y
      outPos[i * 3 + 2] = v.z
      if (v.x < minX) minX = v.x
      if (v.x > maxX) maxX = v.x
      if (v.y < minY) minY = v.y
      if (v.z < minZ) minZ = v.z
      if (v.z > maxZ) maxZ = v.z
    }

    if (recenterBelow && posAttr.count > 0) {
      const cx = (minX + maxX) * 0.5
      const cz = (minZ + maxZ) * 0.5
      for (let i = 0; i < posAttr.count; i++) {
        outPos[i * 3] -= cx
        outPos[i * 3 + 1] -= minY
        outPos[i * 3 + 2] -= cz
      }
    }

    out.setAttribute('position', new THREE.BufferAttribute(outPos, 3))
  }

  if (normAttr) {
    const outNorm = new Float32Array(normAttr.count * 3)
    const normMat = new THREE.Matrix3().getNormalMatrix(matrixWorld)
    const n = new THREE.Vector3()
    for (let i = 0; i < normAttr.count; i++) {
      n.fromBufferAttribute(normAttr, i).applyMatrix3(normMat).normalize()
      outNorm[i * 3] = n.x
      outNorm[i * 3 + 1] = n.y
      outNorm[i * 3 + 2] = n.z
    }
    out.setAttribute('normal', new THREE.BufferAttribute(outNorm, 3))
  }

  for (const attrName of Object.keys(src.attributes)) {
    if (attrName === 'position' || attrName === 'normal') continue
    out.setAttribute(attrName, src.attributes[attrName])
  }

  const idx = src.getIndex()
  if (idx) out.setIndex(idx)
  for (const grp of src.groups) {
    out.addGroup(grp.start, grp.count, grp.materialIndex)
  }

  out.computeBoundingBox()
  out.computeBoundingSphere()
  return out
}

/**
 * Extracts bottom-centered prototype sub-meshes from a loaded GLTF group,
 * baking the node's local SRT matrix cleanly into Float32 attributes.
 */
export function extractPrototypesFromGLB(
  group: THREE.Group,
  names: string[],
  windConfig?: { startY: number; maxY: number; amp: number; enableSightlineFade?: boolean },
  recenterBelow = false
): MeshPrototype[] {
  group.updateMatrixWorld(true)
  const results: MeshPrototype[] = []

  for (const targetName of names) {
    const node = group.getObjectByName(targetName)
    if (!node) continue
    const parts: { geometry: THREE.BufferGeometry; material: THREE.Material }[] = []

    node.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        const geo = bakeWorldTransformToFloatGeometry(
          mesh.geometry,
          mesh.matrixWorld,
          recenterBelow
        )

        if (geo.groups && geo.groups.length > 0 && mats.length > 1) {
          for (let gIdx = 0; gIdx < geo.groups.length; gIdx++) {
            const grp = geo.groups[gIdx]
            const m = mats[grp.materialIndex ?? gIdx] || mats[0]
            const subGeo = extractGroupSubGeometry(geo, grp.start, grp.count)
            const finalMat = windConfig
              ? enhanceFoliageMaterial(
                  m,
                  windConfig.startY,
                  windConfig.maxY,
                  windConfig.amp,
                  windConfig.enableSightlineFade ?? true
                )
              : m
            parts.push({ geometry: subGeo, material: finalMat })
          }
          geo.dispose()
        } else {
          const finalMat = windConfig
            ? enhanceFoliageMaterial(
                mats[0],
                windConfig.startY,
                windConfig.maxY,
                windConfig.amp,
                windConfig.enableSightlineFade ?? true
              )
            : mats[0]
          parts.push({ geometry: geo, material: finalMat })
        }
      }
    })

    if (parts.length > 0) {
      results.push({ name: targetName, parts })
    }
  }

  return results
}

function extractGroupSubGeometry(
  src: THREE.BufferGeometry,
  start: number,
  count: number
): THREE.BufferGeometry {
  const index = src.getIndex()
  if (!index) {
    return src
  }
  const sub = new THREE.BufferGeometry()
  for (const attrName of Object.keys(src.attributes)) {
    sub.setAttribute(attrName, src.attributes[attrName])
  }
  const slice = index.array.slice(start, start + count)
  sub.setIndex(new THREE.BufferAttribute(slice, 1))
  sub.computeBoundingBox()
  sub.computeBoundingSphere()
  return sub
}

const softCircleTextureCache = new Map<string, THREE.CanvasTexture>()

/**
 * Generates a soft radial alpha-falloff sprite texture so volumetric mist,
 * campfire smoke, and fireflies render as organic feathered wisps instead of hard quads.
 */
export function createSoftCircleTexture(
  innerColor = 'rgba(255,255,255,1)',
  midColor = 'rgba(255,255,255,0.42)',
  size = 64
): THREE.CanvasTexture {
  const key = `${innerColor}_${midColor}_${size}`
  const cached = softCircleTextureCache.get(key)
  if (cached) return cached

  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const half = size * 0.5
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half)
    grad.addColorStop(0, innerColor)
    grad.addColorStop(0.45, midColor)
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  softCircleTextureCache.set(key, tex)
  return tex
}

const impostorTexCache = new Map<string, THREE.Texture>()

/**
 * Builds a lightweight 4-triangle crossed-quad tree impostor prototype anchored at base Y
 * using pre-baked orthographic species sprites from /assets/impostors/.
 */
export function createTreeImpostorPrototype(
  species: 'oak' | 'broadleaf' | 'pine' | 'fir',
  span: number,
  centerY: number
): MeshPrototype {
  const url = `/assets/impostors/impostor_${species}.png`
  let tex = impostorTexCache.get(url)
  if (!tex) {
    tex = new THREE.TextureLoader().load(url)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 1
    impostorTexCache.set(url, tex)
  }

  const half = span * 0.5
  const y0 = centerY - half
  const y1 = centerY + half

  // Two orthogonal crossed vertical quads (4 triangles total)
  const positions = new Float32Array([
    // Plane XY
    -half, y0, 0,
     half, y0, 0,
     half, y1, 0,
    -half, y1, 0,
    // Plane ZY
    0, y0, -half,
    0, y0,  half,
    0, y1,  half,
    0, y1, -half,
  ])
  const normals = new Float32Array([
    0, 0.35, 1, 0, 0.35, 1, 0, 0.35, 1, 0, 0.35, 1,
    1, 0.35, 0, 1, 0.35, 0, 1, 0.35, 0, 1, 0.35, 0,
  ])
  const uvs = new Float32Array([
    0, 0, 1, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1, 0, 1,
  ])
  const indices = [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeBoundingBox()
  geo.computeBoundingSphere()

  const mat = new THREE.MeshLambertMaterial({
    map: tex,
    alphaTest: 0.25,
    side: THREE.DoubleSide,
    transparent: false,
    color: '#d8e4d4',
  })

  return {
    name: `impostor_${species}`,
    parts: [{ geometry: geo, material: mat }],
  }
}
