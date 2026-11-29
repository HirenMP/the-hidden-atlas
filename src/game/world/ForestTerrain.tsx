import { memo, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { HeightfieldCollider, RigidBody } from '@react-three/rapier'
import { loadPBRTextureBundle } from '../engine/AssetManager.ts'
import { buildTerrainHeightfieldData, TERRAIN_SEGMENTS } from '../engine/PhysicsManager.ts'
import {
  getTerrainHeight3D,
  getTerrainSurfaceWeights,
  TERRAIN_SIZE_3D,
} from '../engine/WorldCoords.ts'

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
      shader.uniforms.uLeavesNorm = { value: leaves.normal }
      shader.uniforms.uLeavesRough = { value: leaves.roughness }
      shader.uniforms.uTrailDiff = { value: trail.diffuse }
      shader.uniforms.uTrailNorm = { value: trail.normal }
      shader.uniforms.uTrailRough = { value: trail.roughness }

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
        uniform sampler2D uLeavesNorm;
        uniform sampler2D uLeavesRough;
        uniform sampler2D uTrailDiff;
        uniform sampler2D uTrailNorm;
        uniform sampler2D uTrailRough;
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
        vec2 tileUvMacro = vWorldXZ * 0.055 + vec2(0.37, 0.71);
        vec2 tileUvDetail = vWorldXZ * 0.24;

        float macroMix = terrainNoise(vWorldXZ * 0.55);
        float leafPatch = smoothstep(0.30, 0.74, terrainNoise(vWorldXZ));
        float pathMix = clamp(vBlend.x + smoothstep(0.62, 0.94, vBlend.z) * 0.72, 0.0, 1.0);
        float wetMix = clamp(vBlend.y, 0.0, 1.0);

        vec4 forestDiff = mix(
          texture2D( map, tileUv ),
          texture2D( map, tileUvMacro ),
          0.35 + macroMix * 0.25
        );
        forestDiff.rgb *= vec3(0.46, 0.62, 0.38);

        vec4 leavesDiff = mix(
          texture2D( uLeavesDiff, tileUvDetail ),
          texture2D( uLeavesDiff, tileUvMacro * 1.4 ),
          0.35
        );
        leavesDiff.rgb *= vec3(0.55, 0.46, 0.36);

        vec4 trailDiff = texture2D( uTrailDiff, tileUvDetail );
        trailDiff.rgb *= vec3(0.52, 0.42, 0.32);

        vec4 groundMix = mix(forestDiff, leavesDiff, leafPatch * 0.68);
        vec4 finalAlbedo = mix(groundMix, trailDiff, max(pathMix * 0.92, wetMix * 0.88));

        finalAlbedo.rgb *= mix(1.0, 0.40, wetMix);
        finalAlbedo.rgb *= mix(1.0, 0.72, smoothstep(0.2, 0.9, vBlend.z));
        diffuseColor *= finalAlbedo;
        `
      )

      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `
        float roughnessFactor = roughness;
        vec2 rUv = vWorldXZ * 0.19;
        vec2 rUvDet = vWorldXZ * 0.24;
        float rForest = texture2D( roughnessMap, rUv ).g;
        float rLeaves = texture2D( uLeavesRough, rUvDet ).g;
        float rTrail = texture2D( uTrailRough, rUvDet ).g;
        float lPatchR = smoothstep(0.30, 0.74, terrainNoise(vWorldXZ));
        float pMixR = clamp(vBlend.x + smoothstep(0.62, 0.94, vBlend.z) * 0.72, 0.0, 1.0);
        float rCombined = mix(mix(rForest, rLeaves, lPatchR * 0.68), rTrail, max(pMixR * 0.92, vBlend.y * 0.88));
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
          vec3 nL = texture2D( uLeavesNorm, nUvDet ).xyz * 2.0 - 1.0;
          vec3 nT = texture2D( uTrailNorm, nUvDet ).xyz * 2.0 - 1.0;
          float lPatchN = smoothstep(0.30, 0.74, terrainNoise(vWorldXZ));
          float pMixN = clamp(vBlend.x + smoothstep(0.62, 0.94, vBlend.z) * 0.72, 0.0, 1.0);
          vec3 mapN = normalize(mix(mix(nF, nL, lPatchN * 0.68), nT, max(pMixN * 0.92, vBlend.y * 0.85)));
          mapN.xy *= normalScale;
          normal = normalize( tbn * mapN );
        #endif
        `
      )
    }
    mat.customProgramCacheKey = () => 'tideline_terrain_pbr_splat_v2'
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
