import { memo, useEffect, useMemo } from 'react'
import { WORLD_REGIONS_PHASE6 } from './worldRegions'
import * as THREE from 'three'
import { HeightfieldCollider, RigidBody } from '@react-three/rapier'
import { loadPBRTextureBundle } from '../engine/AssetManager.ts'
import { buildTerrainHeightfieldData, TERRAIN_SEGMENTS } from '../engine/PhysicsManager.ts'
import {
  getTerrainHeight3D,
  getTerrainSurfaceWeights,
  TERRAIN_SIZE_3D,
} from '../engine/WorldCoords.ts'

/**
 * Phase 7 regional ground character (render-only). Region weights come from the existing
 * WORLD_REGIONS_PHASE6 bounds with an 18 m soft edge; no new textures are sampled.
 * Verdant Woods is the reference and is left unchanged.
 */
const regionBounds = (id: string) => {
  const r = WORLD_REGIONS_PHASE6.find((region) => region.id === id)
  if (!r) return 'vec4(1e6, -1e6, 1e6, -1e6)'
  const { minX, maxX, minZ, maxZ } = r.bounds3D
  return `vec4(${minX.toFixed(1)}, ${maxX.toFixed(1)}, ${minZ.toFixed(1)}, ${maxZ.toFixed(1)})`
}
const REGION_GROUND_GLSL = /* glsl */ `
  #define RG_W(b) (smoothstep(b.x - 18.0, b.x + 18.0, vWorldXZ.x) * (1.0 - smoothstep(b.y - 18.0, b.y + 18.0, vWorldXZ.x)) * smoothstep(b.z - 18.0, b.z + 18.0, vWorldXZ.y) * (1.0 - smoothstep(b.w - 18.0, b.w + 18.0, vWorldXZ.y)))
  float rgThicket = RG_W(${regionBounds('shadow_thicket')});
  float rgRuins = RG_W(${regionBounds('forgotten_ruins')});
  float rgDrowned = RG_W(${regionBounds('drowned_valley')});
  float rgAbyssal = RG_W(${regionBounds('abyssal_wilds')});
  float rgCloud = RG_W(${regionBounds('cloudspire_ridge')});
  float rgLuma = dot(finalAlbedo.rgb, vec3(0.299, 0.587, 0.114));
  float rgRockNoise = terrainNoise(vWorldXZ * 0.31 + vec2(3.0, 11.0));
  // Shadow Thicket: darker, damper leaf litter under closed canopy.
  finalAlbedo.rgb = mix(finalAlbedo.rgb, finalAlbedo.rgb * vec3(0.74, 0.76, 0.70), rgThicket);
  // Forgotten Ruins: drier, paler trodden soil and fine masonry dust.
  finalAlbedo.rgb = mix(finalAlbedo.rgb, mix(finalAlbedo.rgb, vec3(rgLuma) * vec3(1.12, 1.06, 0.96), 0.35) * 1.06, rgRuins);
  // Drowned Valley: saturated silt and dark, wet soil.
  finalAlbedo.rgb = mix(finalAlbedo.rgb, finalAlbedo.rgb * vec3(0.72, 0.74, 0.70) + vec3(0.0, 0.006, 0.008), rgDrowned);
  // Abyssal Wilds: rugged, darker exposed rock on slopes.
  float rgAbyRock = rgAbyssal * clamp(slopeStone * 1.4 + rgRockNoise * 0.25, 0.0, 1.0);
  finalAlbedo.rgb = mix(finalAlbedo.rgb, vec3(rgLuma) * vec3(0.78, 0.74, 0.70) * (0.8 + 0.3 * rgRockNoise), rgAbyRock * 0.8);
  finalAlbedo.rgb *= mix(1.0, 0.86, rgAbyssal);
  // Cloudspire Ridge: thinner, cooler grass and exposed pale rock with altitude-like bleaching.
  float rgCloudRock = rgCloud * clamp(slopeStone * 1.6 + smoothstep(0.55, 0.85, rgRockNoise) * 0.6, 0.0, 1.0);
  finalAlbedo.rgb = mix(finalAlbedo.rgb, mix(finalAlbedo.rgb, vec3(rgLuma), 0.45) * vec3(0.98, 1.0, 1.04), rgCloud);
  finalAlbedo.rgb = mix(finalAlbedo.rgb, vec3(rgLuma) * vec3(1.18, 1.18, 1.2) * (0.85 + 0.25 * rgRockNoise), rgCloudRock * 0.75);
`

const ForestTerrain = memo(function ForestTerrain() {
  const heightfield = useMemo(
    () => buildTerrainHeightfieldData(TERRAIN_SEGMENTS, TERRAIN_SIZE_3D),
    []
  )

  const geometry = useMemo(() => {
    const geo = new THREE.PlaneGeometry(
      TERRAIN_SIZE_3D,
      TERRAIN_SIZE_3D,
      TERRAIN_SEGMENTS,
      TERRAIN_SEGMENTS
    )
    geo.rotateX(-Math.PI / 2)

    const pos = geo.attributes.position
    const count = pos.count
    const blendAttr = new Float32Array(count * 3) // [trailWeight, riverWetness, slope]

    for (let i = 0; i < count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const y = getTerrainHeight3D(x, z)
      pos.setY(i, y)

      const w = getTerrainSurfaceWeights(x, z)
      blendAttr[i * 3] = w.trailWeight
      blendAttr[i * 3 + 1] = w.riverWetness
      blendAttr[i * 3 + 2] = w.slope
    }

    geo.setAttribute('aBlend', new THREE.BufferAttribute(blendAttr, 3))
    geo.computeVertexNormals()
    return geo
  }, [])

  const material = useMemo(() => {
    const forest = loadPBRTextureBundle('leafy_grass', 1)
    const leaves = loadPBRTextureBundle('forest_leaves_04', 1)
    const trail = loadPBRTextureBundle('dirt_floor', 1)

    const mat = new THREE.MeshStandardMaterial({
      map: forest.diffuse,
      normalMap: forest.normal,
      normalScale: new THREE.Vector2(1.35, 1.35),
      roughnessMap: forest.roughness,
      aoMap: forest.ao,
      aoMapIntensity: 0.75,
      roughness: 0.94,
      metalness: 0.01,
    })

    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uLeavesDiff = { value: leaves.diffuse }
      shader.uniforms.uTrailDiff = { value: trail.diffuse }
      shader.uniforms.uTrailNorm = { value: trail.normal }

      shader.vertexShader =
        `
        attribute vec3 aBlend;
        varying vec3 vBlend;
        varying vec2 vWorldXZ;
        ` + shader.vertexShader

      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
        #include <begin_vertex>
        vBlend = aBlend;
        vWorldXZ = position.xz;
        `
      )

      shader.fragmentShader =
        `
        uniform sampler2D uLeavesDiff;
        uniform sampler2D uTrailDiff;
        uniform sampler2D uTrailNorm;
        varying vec3 vBlend;
        varying vec2 vWorldXZ;

        float terrainNoise(vec2 p) {
          float n1 = sin(p.x * 0.08 + sin(p.y * 0.065)) * 0.5 + 0.5;
          float n2 = cos(p.y * 0.13 - cos(p.x * 0.095)) * 0.5 + 0.5;
          float n3 = sin((p.x + p.y) * 0.21) * 0.25 + 0.25;
          return clamp(n1 * 0.45 + n2 * 0.4 + n3 * 0.2, 0.0, 1.0);
        }
        ` + shader.fragmentShader

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
        vec2 tileUv = vWorldXZ * 0.19;
        vec2 tileUvDetail = vWorldXZ * 0.24;

        float leafPatch = smoothstep(0.30, 0.74, terrainNoise(vWorldXZ));
        float pathMix = clamp(vBlend.x + smoothstep(0.62, 0.94, vBlend.z) * 0.72, 0.0, 1.0);
        float wetMix = clamp(vBlend.y, 0.0, 1.0);

        vec4 forestDiff = texture2D( map, tileUv );
        forestDiff.rgb *= vec3(0.46, 0.62, 0.38);

        vec4 leavesDiff = texture2D( uLeavesDiff, tileUvDetail );
        leavesDiff.rgb *= vec3(0.50, 0.45, 0.37);

        vec4 trailDiff = texture2D( uTrailDiff, tileUvDetail );
        trailDiff.rgb *= vec3(0.47, 0.42, 0.35);

        vec4 groundMix = mix(forestDiff, leavesDiff, leafPatch * 0.68);
        vec4 finalAlbedo = mix(groundMix, trailDiff, max(pathMix * 0.92, wetMix * 0.88));

        finalAlbedo.rgb *= mix(1.0, 0.40, wetMix);
        float slopeStone = smoothstep(0.25, 0.85, vBlend.z);
        finalAlbedo.rgb = mix(
          finalAlbedo.rgb,
          finalAlbedo.rgb * vec3(0.76, 0.80, 0.78) + vec3(0.03, 0.035, 0.035),
          slopeStone
        );
        // Visual pass: low-frequency world-space macro variation breaks texture tiling
        // and the uniform orange cast across the basin floor.
        float macroVar = terrainNoise(vWorldXZ * 0.045 + vec2(17.0, 5.0));
        finalAlbedo.rgb *= mix(vec3(0.84, 0.86, 0.82), vec3(1.06, 1.03, 0.96), macroVar);
        ${REGION_GROUND_GLSL}
        diffuseColor *= finalAlbedo;
        `
      )

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
        float roughnessFactor = roughness;
        float lPatchR = smoothstep(0.30, 0.74, terrainNoise(vWorldXZ));
        float pMixR = clamp(vBlend.x + smoothstep(0.62, 0.94, vBlend.z) * 0.72, 0.0, 1.0);
        float rCombined = mix(mix(0.92, 0.86, lPatchR * 0.68), 0.88, pMixR * 0.92);
        roughnessFactor *= rCombined;
        roughnessFactor = mix(roughnessFactor, 0.16, clamp(vBlend.y * 1.15, 0.0, 1.0));
        `
      )

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
        #ifdef USE_NORMALMAP_TANGENTSPACE
          vec2 nUv = vWorldXZ * 0.19;
          vec2 nUvDet = vWorldXZ * 0.24;
          vec3 nF = texture2D( normalMap, nUv ).xyz * 2.0 - 1.0;
          vec3 nT = texture2D( uTrailNorm, nUvDet ).xyz * 2.0 - 1.0;
          float pMixN = clamp(vBlend.x + smoothstep(0.62, 0.94, vBlend.z) * 0.72, 0.0, 1.0);
          vec3 mapN = normalize(mix(nF, nT, max(pMixN * 0.92, vBlend.y * 0.85)));
          mapN.xy *= normalScale;
          normal = normalize( tbn * mapN );
        #endif
        `
      )
    }
    mat.customProgramCacheKey = () => 'tideline_terrain_pbr_splat_v6_regional'
    return mat
  }, [])

  useEffect(() => {
    return () => {
      geometry.dispose()
      material.dispose()
    }
  }, [geometry, material])

  const heightfieldArgs = useMemo<
    [number, number, number[], { x: number; y: number; z: number }]
  >(
    () => [
      heightfield.nrows,
      heightfield.ncols,
      Array.from(heightfield.heights),
      {
        x: heightfield.scale[0],
        y: heightfield.scale[1],
        z: heightfield.scale[2],
      },
    ],
    [heightfield]
  )

  return (
    <RigidBody type="fixed" colliders={false} name="terrain-body" friction={1.1} restitution={0}>
      <HeightfieldCollider args={heightfieldArgs} />
      <mesh geometry={geometry} material={material} receiveShadow name="forest-terrain" />
    </RigidBody>
  )
})

export default ForestTerrain
