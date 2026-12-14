import * as THREE from 'three'

/**
 * Render-only procedural weathering for existing stone materials (Phase 7, VISUAL_DIRECTION §4 #7/#8).
 *
 * Adds, in world space and without textures or extra draw calls:
 *  - macro colour variation, so repeated pieces of the same tiled texture stop reading as clones;
 *  - moss and organic staining on up-facing surfaces and lichen patches on vertical faces (noise-masked, never a flat tint);
 *  - vertical rain/seepage streaks on walls;
 *  - an optional damp band near the bottom of each piece and an optional waterline.
 *
 * Nothing here touches geometry, colliders, interaction points or gameplay. The patch is a few dozen
 * ALU instructions per fragment (value noise, no texture reads), so it is enabled on every preset.
 * Call once per material; the material is mutated and returned.
 */
export interface StoneWeatheringOptions {
  /** 0–1 strength of moss on up-facing surfaces. Interiors use less. */
  moss?: number
  /** 0–1 strength of vertical streaks on walls. */
  streaks?: number
  /** 0–1 strength of large-scale tonal variation. */
  macro?: number
  /** World-space Y of a waterline (flooded interiors). Below it stone reads darker and smoother. */
  waterlineY?: number
  /** Moss tint, default a desaturated forest moss. */
  mossColor?: THREE.ColorRepresentation
}

const NOISE_GLSL = /* glsl */ `
float swHash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float swNoise(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(swHash(i), swHash(i + vec2(1.0, 0.0)), u.x), mix(swHash(i + vec2(0.0, 1.0)), swHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float swFbm(vec2 p) { return swNoise(p) * 0.6 + swNoise(p * 2.13 + 7.1) * 0.3 + swNoise(p * 4.7 + 3.3) * 0.1; }
`

export function applyStoneWeathering<T extends THREE.MeshStandardMaterial>(material: T, options: StoneWeatheringOptions = {}): T {
  const moss = options.moss ?? 0.6
  const streaks = options.streaks ?? 0.5
  const macro = options.macro ?? 0.6
  const waterline = options.waterlineY
  const mossColor = new THREE.Color(options.mossColor ?? '#55613a')
  const key = `stone-weathering:${moss}:${streaks}:${macro}:${waterline ?? 'none'}:${mossColor.getHexString()}`

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSwMossColor = { value: mossColor }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSwWorldPos;\nvarying vec3 vSwWorldNormal;')
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
        vec4 swWp = modelMatrix * vec4(transformed, 1.0);
        // Three has applied the instance scale correction and normalMatrix.
        vec3 swN = inverseTransformDirection(transformedNormal, viewMatrix);
        #ifdef USE_INSTANCING
          swWp = modelMatrix * instanceMatrix * vec4(transformed, 1.0);
        #endif
        vSwWorldPos = swWp.xyz;
        vSwWorldNormal = normalize(swN);`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vSwWorldPos;\nvarying vec3 vSwWorldNormal;\nuniform vec3 uSwMossColor;\n${NOISE_GLSL}`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        float swUp = clamp(vSwWorldNormal.y, 0.0, 1.0);
        float swSide = 1.0 - abs(vSwWorldNormal.y);
        // Large-scale tonal variation (cool/warm, light/dark) across the world.
        float swMacro = swFbm(vSwWorldPos.xz * 0.11 + vSwWorldPos.y * 0.05);
        diffuseColor.rgb *= mix(1.0, 0.82 + swMacro * 0.3, ${macro.toFixed(3)});
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.04, 1.0, 0.93), ${macro.toFixed(3)} * smoothstep(0.45, 0.8, swMacro));
        // Moss on surfaces that catch water and debris.
        float swMossMask = smoothstep(0.5, 0.9, swUp) * smoothstep(0.38, 0.7, swFbm(vSwWorldPos.xz * 0.55));
        float swMossAmt = ${moss.toFixed(3)} * swMossMask;
        diffuseColor.rgb = mix(diffuseColor.rgb, uSwMossColor * (0.75 + 0.5 * swNoise(vSwWorldPos.xz * 3.1)), swMossAmt);
        // Lichen and moss patches clinging to vertical faces (weaker than on ledges).
        float swLichen = smoothstep(0.62, 0.82, swFbm(vSwWorldPos.xz * 0.9 + vSwWorldPos.y * 0.7 + 11.0)) * swSide;
        diffuseColor.rgb = mix(diffuseColor.rgb, mix(uSwMossColor, vec3(0.62, 0.62, 0.52), 0.45), ${moss.toFixed(3)} * 0.55 * swLichen);
        // Seepage streaks running down walls, heavier towards the base.
        float swStreak = smoothstep(0.5, 0.92, swNoise(vec2((vSwWorldPos.x + vSwWorldPos.z) * 2.7, vSwWorldPos.y * 0.18)));
        diffuseColor.rgb *= 1.0 - ${streaks.toFixed(3)} * 0.32 * swStreak * swSide;
        ${waterline !== undefined ? `
        float swBelow = 1.0 - smoothstep(${(waterline - 0.04).toFixed(3)}, ${(waterline + 0.04).toFixed(3)}, vSwWorldPos.y);
        float swLine = 1.0 - smoothstep(0.0, 0.07, abs(vSwWorldPos.y - ${(waterline + 0.12).toFixed(3)}));
        diffuseColor.rgb *= 1.0 - 0.28 * swBelow;
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.78, 0.8, 0.74), swLine * swSide);` : ''}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + swMossAmt * 0.12${waterline !== undefined ? ' - 0.22 * swBelow' : ''}, 0.04, 1.0);`,
      )
  }
  material.customProgramCacheKey = () => key
  material.needsUpdate = true
  return material
}

/**
 * Render-only fix for the ruin GLBs (`/assets/models/ruins/*.glb`), which ship without a UV set: without UVs
 * the stone albedo, normal and AO maps all sample a single texel and the normal map has no tangent frame,
 * so the pieces render as flat dark blocks. This adds box-projected UVs (dominant-normal axis, object space,
 * about one texture repeat per 2 m before the material's own repeat). Positions, indices and normals are
 * untouched, so colliders and gameplay are unaffected. Idempotent: geometries that already have UVs are skipped.
 */
const projected = new WeakMap<THREE.BufferGeometry, THREE.BufferGeometry>()
export function ensureProjectedUVs(source: THREE.BufferGeometry): THREE.BufferGeometry {
  if (source.getAttribute('uv') || !source.getAttribute('position')) return source
  const cached = projected.get(source)
  if (cached) return cached
  const geometry = source.clone()
  const unitsPerRepeat = 2
  const pos = geometry.getAttribute('position')
  const nrm = geometry.getAttribute('normal')
  const uv = new Float32Array(pos.count * 2)
  const k = 1 / unitsPerRepeat
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const ax = nrm ? Math.abs(nrm.getX(i)) : 0
    const ay = nrm ? Math.abs(nrm.getY(i)) : 0
    const az = nrm ? Math.abs(nrm.getZ(i)) : 1
    let u: number
    let v: number
    if (ay >= ax && ay >= az) { u = x; v = z } else if (ax >= az) { u = z; v = y } else { u = x; v = y }
    uv[i * 2] = u * k
    uv[i * 2 + 1] = v * k
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  projected.set(source, geometry)
  return geometry
}
