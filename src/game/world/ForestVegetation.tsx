import { memo, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { BallCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import {
  extractPrototypesFromGLB,
  loadGLTFWithDecoders,
  type MeshPrototype,
  SHARED_WIND_UNIFORMS,
} from '../engine/AssetManager.ts'
import type { GraphicsPresetConfig } from '../settings/GraphicsSettings.ts'
import {
  CHUNK_SIZE_3D,
  type ForestChunkData,
  generateForestWorldData,
  getActiveChunkKeySet,
  getChunkKeyForPos,
} from './WorldChunkManager.ts'

interface ForestAssetBank {
  oakHero: MeshPrototype[]
  oakLod: MeshPrototype[]
  broadleaf: MeshPrototype[]
  pines: MeshPrototype[]
  firs: MeshPrototype[]
  shrubs: MeshPrototype[]
  plants: MeshPrototype[]
  undergrowth: MeshPrototype[]
  roots: MeshPrototype[]
  stumps: MeshPrototype[]
  rocks: MeshPrototype[]
}

const OAK_NAMES = ['island_tree_02_LOD0']
const BROADLEAF_NAMES = ['pachira_a', 'pachira_c', 'pachira_d']
const PINE_NAMES = ['prototype_0206', 'prototype_0207']
const FIR_NAMES = ['prototype_0209', 'prototype_0210']
const SHRUB2_NAMES = ['shrub_02_a', 'shrub_02_b']
const SHRUB3_NAMES = ['shrub_01_a']
const CALATHEA_NAMES = ['calathea_orbifolia_01_a', 'calathea_orbifolia_01_b']
const NETTLE_NAMES = ['nettle_plant_tall_a_LOD0', 'nettle_plant_medium_a_LOD0']
// Exclude giant floating 7.5m root meshes (prototype_0188/0189) & bare dry sticks
const UNDERGROWTH_NAMES = [
  'prototype_0109', // fern 1
  'prototype_0110', // fern 2
  'prototype_0133', // grass 1
  'prototype_0018', // moss mound
  'prototype_0021', // pine needle carpet
  'prototype_0199', // fallen dead tree trunk (placed only on flat dry ground)
]
const ROCK_NAMES = ['prototype_0008', 'prototype_0009', 'prototype_0123']

interface ForestVegetationProps {
  preset: GraphicsPresetConfig
  playerPosRef: React.MutableRefObject<THREE.Vector3>
  cameraPosRef: React.MutableRefObject<THREE.Vector3>
}

interface ChunkGroupProps {
  chunk: ForestChunkData
  assets: ForestAssetBank
  shadowsEnabled: boolean
  drawDistance: number
  playerPosRef: React.MutableRefObject<THREE.Vector3>
}

interface InstanceTransform {
  x: number
  y: number
  z: number
  rx?: number
  ry: number
  rz?: number
  s: number
}

const UP_AXIS = new THREE.Vector3(0, 1, 0)

function PrototypeInstancedPart({
  geometry,
  material,
  transforms,
  castShadow,
  receiveShadow,
}: {
  geometry: THREE.BufferGeometry
  material: THREE.Material
  transforms: InstanceTransform[]
  castShadow: boolean
  receiveShadow: boolean
}) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null)

  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh || transforms.length === 0) return

    const dummy = new THREE.Object3D()
    const qYaw = new THREE.Quaternion()
    const qTilt = new THREE.Quaternion()
    const tiltEuler = new THREE.Euler()
    for (let i = 0; i < transforms.length; i++) {
      const t = transforms[i]
      dummy.position.set(t.x, t.y, t.z)
      qYaw.setFromAxisAngle(UP_AXIS, t.ry)
      if (t.rx || t.rz) {
        tiltEuler.set(t.rx ?? 0, 0, t.rz ?? 0)
        qTilt.setFromEuler(tiltEuler)
        dummy.quaternion.copy(qTilt).multiply(qYaw)
      } else {
        dummy.quaternion.copy(qYaw)
      }
      dummy.scale.setScalar(t.s)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [transforms])

  if (transforms.length === 0) return null

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, transforms.length]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      frustumCulled={false}
    />
  )
}

function renderProtoList(
  protos: MeshPrototype[],
  buckets: InstanceTransform[][],
  prefix: string,
  cast: boolean
) {
  return protos.map((proto, vIdx) => {
    const transforms = buckets[vIdx]
    if (!transforms || transforms.length === 0) return null
    return proto.parts.map((part, pIdx) => (
      <PrototypeInstancedPart
        key={`${prefix}_${vIdx}_${pIdx}`}
        geometry={part.geometry}
        material={part.material}
        transforms={transforms}
        castShadow={cast}
        receiveShadow={true}
      />
    ))
  })
}

const ForestChunkRenderer = memo(function ForestChunkRenderer({
  chunk,
  assets,
  shadowsEnabled,
  drawDistance,
  playerPosRef,
}: ChunkGroupProps) {
  const groupRef = useRef<THREE.Group | null>(null)
  const heroGroupRef = useRef<THREE.Group | null>(null)
  const farLodGroupRef = useRef<THREE.Group | null>(null)
  const wasInShadowRangeRef = useRef<boolean | null>(null)

  // Distance streaming, Hero/Far LOD switching & shadow-frustum culling without React re-renders
  useFrame(() => {
    const g = groupRef.current
    if (!g) return
    const dx = chunk.centerX - playerPosRef.current.x
    const dz = chunk.centerZ - playerPosRef.current.z
    const dist = Math.hypot(dx, dz)
    const isVis = dist <= drawDistance + CHUNK_SIZE_3D * 0.42
    g.visible = isVis

    if (isVis) {
      const useHero = dist <= 115
      if (heroGroupRef.current) heroGroupRef.current.visible = useHero
      if (farLodGroupRef.current) farLodGroupRef.current.visible = !useHero

      if (shadowsEnabled) {
        const inShadow = dist <= 115
        if (wasInShadowRangeRef.current !== inShadow) {
          wasInShadowRangeRef.current = inShadow
          g.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              obj.castShadow = inShadow
            }
          })
        }
      }
    }
  })

  const grouped = useMemo(() => {
    const oakTransforms: InstanceTransform[] = []
    const broadleafBuckets: InstanceTransform[][] = BROADLEAF_NAMES.map(() => [])
    const pineBuckets: InstanceTransform[][] = PINE_NAMES.map(() => [])
    const firBuckets: InstanceTransform[][] = FIR_NAMES.map(() => [])

    for (const t of chunk.trees) {
      const tr: InstanceTransform = { x: t.x, y: t.y, z: t.z, ry: t.rotationY, s: t.scale }
      if (t.species === 'oak') {
        oakTransforms.push(tr)
      } else if (t.species === 'broadleaf') {
        broadleafBuckets[t.variant % broadleafBuckets.length].push(tr)
      } else if (t.species === 'pine') {
        pineBuckets[t.variant % pineBuckets.length].push(tr)
      } else {
        firBuckets[t.variant % firBuckets.length].push(tr)
      }
    }

    return {
      oakTransforms,
      broadleafBuckets,
      pineBuckets,
      firBuckets,
    }
  }, [chunk])

  return (
    <group ref={groupRef} name={`chunk_${chunk.key}`}>
      {/* Ancient Broadleaf Oaks — Distance-Switched Hero LOD vs Simplified Far LOD */}
      {grouped.oakTransforms.length > 0 && (
        <>
          <group ref={heroGroupRef}>
            {assets.oakHero[0]?.parts.map((part, pIdx) => (
              <PrototypeInstancedPart
                key={`oak_hero_${pIdx}`}
                geometry={part.geometry}
                material={part.material}
                transforms={grouped.oakTransforms}
                castShadow={shadowsEnabled}
                receiveShadow={true}
              />
            ))}
          </group>
          <group ref={farLodGroupRef} visible={false}>
            {assets.oakLod[0]?.parts.map((part, pIdx) => (
              <PrototypeInstancedPart
                key={`oak_lod_${pIdx}`}
                geometry={part.geometry}
                material={part.material}
                transforms={grouped.oakTransforms}
                castShadow={false}
                receiveShadow={true}
              />
            ))}
          </group>
        </>
      )}

      {renderProtoList(assets.broadleaf, grouped.broadleafBuckets, 'broad', shadowsEnabled)}
      {renderProtoList(assets.pines, grouped.pineBuckets, 'pine', shadowsEnabled)}
      {renderProtoList(assets.firs, grouped.firBuckets, 'fir', shadowsEnabled)}
    </group>
  )
})

const ForestVegetation = memo(function ForestVegetation({
  preset,
  playerPosRef,
  cameraPosRef,
}: ForestVegetationProps) {
  const [assets, setAssets] = useState<ForestAssetBank | null>(null)
  const worldData = useMemo(() => generateForestWorldData(preset), [preset])

  // Merge non-chunk-LOD ground foliage & boulders into single whole-world InstancedMeshes (~3.5x fewer draw calls)
  const globalFloor = useMemo(() => {
    const rockBuckets: InstanceTransform[][] = ROCK_NAMES.map(() => [])
    const shrubBuckets: InstanceTransform[][] = Array.from({ length: 3 }, () => [])
    const plantBuckets: InstanceTransform[][] = Array.from({ length: 4 }, () => [])
    const underBuckets: InstanceTransform[][] = UNDERGROWTH_NAMES.map(() => [])
    const rootTransforms: InstanceTransform[] = []
    const stumpTransforms: InstanceTransform[] = []

    for (const chunk of worldData.chunks) {
      for (const r of chunk.rocks) {
        rockBuckets[r.variant % rockBuckets.length].push({
          x: r.x,
          y: r.y,
          z: r.z,
          rx: r.rotX,
          ry: r.rotY,
          rz: r.rotZ,
          s: r.scale,
        })
      }
      for (const u of chunk.undergrowth) {
        const tr: InstanceTransform = {
          x: u.x,
          y: u.y,
          z: u.z,
          rx: u.rotX,
          ry: u.rotY,
          rz: u.rotZ,
          s: u.scale,
        }
        if (u.kind === 'shrub') shrubBuckets[u.variant % shrubBuckets.length].push(tr)
        else if (u.kind === 'plant') plantBuckets[u.variant % plantBuckets.length].push(tr)
        else if (u.kind === 'under') underBuckets[u.variant % underBuckets.length].push(tr)
        else if (u.kind === 'root') rootTransforms.push(tr)
        else if (u.kind === 'stump') stumpTransforms.push(tr)
      }
    }

    return {
      rockBuckets,
      shrubBuckets,
      plantBuckets,
      underBuckets,
      rootTransforms,
      stumpTransforms,
    }
  }, [worldData])

  useEffect(() => {
    let cancelled = false
    async function loadAll() {
      const [
        oakHeroGrp,
        oakLodGrp,
        broadleafGrp,
        pineGrp,
        firGrp,
        shrub2Grp,
        shrub3Grp,
        calatheaGrp,
        nettleGrp,
        underGrp,
        rootGrp,
        stumpGrp,
        rockGrp,
      ] = await Promise.all([
        loadGLTFWithDecoders('/assets/models/forest/broadleaf_oak_hero.glb'),
        loadGLTFWithDecoders('/assets/models/forest/broadleaf_oak_lod.glb'),
        loadGLTFWithDecoders('/assets/models/forest/broadleaf_canopy.glb'),
        loadGLTFWithDecoders('/assets/models/forest/trees_pine.glb'),
        loadGLTFWithDecoders('/assets/models/forest/trees_fir.glb'),
        loadGLTFWithDecoders('/assets/models/forest/shrub_dense_02.glb'),
        loadGLTFWithDecoders('/assets/models/forest/shrub_dense_03.glb'),
        loadGLTFWithDecoders('/assets/models/forest/plant_broadleaf.glb'),
        loadGLTFWithDecoders('/assets/models/forest/plant_nettle.glb'),
        loadGLTFWithDecoders('/assets/models/forest/undergrowth.glb'),
        loadGLTFWithDecoders('/assets/models/forest/root_cluster_01.glb'),
        loadGLTFWithDecoders('/assets/models/forest/tree_stump_01.glb'),
        loadGLTFWithDecoders('/assets/models/forest/rocks_moss.glb'),
      ])
      if (cancelled) return

      setAssets({
        oakHero: extractPrototypesFromGLB(oakHeroGrp, OAK_NAMES, { startY: 0.6, maxY: 3.5, amp: 0.08 }),
        oakLod: extractPrototypesFromGLB(oakLodGrp, OAK_NAMES, { startY: 0.6, maxY: 3.5, amp: 0.08 }),
        broadleaf: extractPrototypesFromGLB(broadleafGrp, BROADLEAF_NAMES, { startY: 0.4, maxY: 1.9, amp: 0.07 }, false),
        pines: extractPrototypesFromGLB(pineGrp, PINE_NAMES, { startY: 2.5, maxY: 18.0, amp: 0.22 }),
        firs: extractPrototypesFromGLB(firGrp, FIR_NAMES, { startY: 2.0, maxY: 17.0, amp: 0.2 }),
        shrubs: [
          ...extractPrototypesFromGLB(shrub2Grp, SHRUB2_NAMES, { startY: 0.2, maxY: 1.7, amp: 0.09 }, true),
          ...extractPrototypesFromGLB(shrub3Grp, SHRUB3_NAMES, { startY: 0.03, maxY: 0.22, amp: 0.025 }, true),
        ],
        plants: [
          ...extractPrototypesFromGLB(calatheaGrp, CALATHEA_NAMES, { startY: 0.08, maxY: 0.42, amp: 0.04 }, true),
          ...extractPrototypesFromGLB(nettleGrp, NETTLE_NAMES, { startY: 0.05, maxY: 0.24, amp: 0.03 }, true),
        ],
        undergrowth: extractPrototypesFromGLB(underGrp, UNDERGROWTH_NAMES, { startY: 0.12, maxY: 1.0, amp: 0.06 }),
        roots: extractPrototypesFromGLB(rootGrp, ['root_cluster_01']),
        stumps: extractPrototypesFromGLB(stumpGrp, ['tree_stump_01']),
        rocks: extractPrototypesFromGLB(rockGrp, ROCK_NAMES),
      })
    }
    loadAll().catch((err) => console.error('[ForestVegetation] Asset load error:', err))
    return () => {
      cancelled = true
    }
  }, [])

  const lastChunkRef = useRef<string>('-1,-1')
  const [activeColliderKeys, setActiveColliderKeys] = useState<Set<string>>(() =>
    getActiveChunkKeySet(0, 0, 145)
  )

  useFrame(({ clock }) => {
    SHARED_WIND_UNIFORMS.uTime.value = clock.getElapsedTime()
    SHARED_WIND_UNIFORMS.uPlayerPos.value.copy(playerPosRef.current)
    SHARED_WIND_UNIFORMS.uCameraPos.value.copy(cameraPosRef.current)

    const curKey = getChunkKeyForPos(playerPosRef.current.x, playerPosRef.current.z)
    if (curKey !== lastChunkRef.current) {
      lastChunkRef.current = curKey
      const [cxStr, czStr] = curKey.split(',')
      const centerX = (Number(cxStr) + 0.5) * CHUNK_SIZE_3D
      const centerZ = (Number(czStr) + 0.5) * CHUNK_SIZE_3D
      const enterKeys = getActiveChunkKeySet(centerX, centerZ, 145)
      const keepKeys = getActiveChunkKeySet(centerX, centerZ, 170)
      setActiveColliderKeys((prev) => {
        const next = new Set<string>(enterKeys)
        for (const prevK of prev) {
          if (keepKeys.has(prevK)) next.add(prevK)
        }
        return next
      })
    }
  })

  // Hysteresis collider streaming: enter at <= 145m, unload only when > 170m
  const streamedObstacles = useMemo(() => {
    const trees: typeof worldData.allSolidTrees = []
    const rocks: typeof worldData.allSolidRocks = []
    for (const ch of worldData.chunks) {
      if (!activeColliderKeys.has(ch.key)) continue
      trees.push(...ch.trees)
      rocks.push(...ch.rocks)
    }
    return { trees, rocks }
  }, [worldData, activeColliderKeys])

  return (
    <group name="forest-vegetation-root">
      {/* Streamed Rapier Physics Colliders for Active Nearby Chunks Only */}
      <RigidBody type="fixed" colliders={false} name="forest-obstacles-body">
        {streamedObstacles.trees.map((t) => (
          <CylinderCollider
            key={t.id}
            args={[3.4, t.trunkColliderRadius]}
            position={[t.x, t.y + 3.4, t.z]}
          />
        ))}
        {streamedObstacles.rocks.map((r) => (
          <BallCollider
            key={r.id}
            args={[r.colliderRadius]}
            position={[r.x, r.y + r.colliderRadius * 0.55, r.z]}
          />
        ))}
      </RigidBody>

      {/* GPU-Instanced Whole-Map Floor Flora & Rocks + 4-Chunk LOD Trees */}
      {assets && (
        <>
          {renderProtoList(assets.rocks, globalFloor.rockBuckets, 'grock', preset.shadowsEnabled)}
          {renderProtoList(assets.shrubs, globalFloor.shrubBuckets, 'gshrub', false)}
          {renderProtoList(assets.plants, globalFloor.plantBuckets, 'gplant', false)}
          {renderProtoList(assets.undergrowth, globalFloor.underBuckets, 'gunder', false)}
          {globalFloor.rootTransforms.length > 0 &&
            assets.roots[0]?.parts.map((part, pIdx) => (
              <PrototypeInstancedPart
                key={`groot_${pIdx}`}
                geometry={part.geometry}
                material={part.material}
                transforms={globalFloor.rootTransforms}
                castShadow={false}
                receiveShadow={true}
              />
            ))}
          {globalFloor.stumpTransforms.length > 0 &&
            assets.stumps[0]?.parts.map((part, pIdx) => (
              <PrototypeInstancedPart
                key={`gstump_${pIdx}`}
                geometry={part.geometry}
                material={part.material}
                transforms={globalFloor.stumpTransforms}
                castShadow={preset.shadowsEnabled}
                receiveShadow={true}
              />
            ))}
          {worldData.chunks.map((chunk) => (
            <ForestChunkRenderer
              key={chunk.key}
              chunk={chunk}
              assets={assets}
              shadowsEnabled={preset.shadowsEnabled}
              drawDistance={preset.drawDistance}
              playerPosRef={playerPosRef}
            />
          ))}
        </>
      )}
    </group>
  )
})

export default ForestVegetation
