import { memo, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { BallCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import {
  createTreeImpostorPrototype,
  extractPrototypesFromGLB,
  loadGLTFWithDecoders,
  type MeshPrototype,
  SHARED_WIND_UNIFORMS,
} from '../engine/AssetManager.ts'
import type { GraphicsPresetConfig } from '../settings/GraphicsSettings.ts'
import {
  CHUNK_SIZE_3D,
  generateForestWorldData,
  getActiveChunkKeySet,
  getChunkKeyForPos,
} from './WorldChunkManager.ts'

interface ForestAssetBank {
  oakHero: MeshPrototype[]
  oakLod: MeshPrototype[]
  broadleaf: MeshPrototype[]
  broadleafLod: MeshPrototype[]
  pines: MeshPrototype[]
  firs: MeshPrototype[]
  impostors: {
    oak: MeshPrototype
    broadleaf: MeshPrototype
    pine: MeshPrototype
    fir: MeshPrototype
  }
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

const RENDER_CELL_SIZE = 75

interface ForestVegetationProps {
  preset: GraphicsPresetConfig
  playerPosRef: React.MutableRefObject<THREE.Vector3>
  cameraPosRef: React.MutableRefObject<THREE.Vector3>
  onAssetsReady?: () => void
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

interface RenderCellData {
  key: string
  centerX: number
  centerZ: number
  oakTransforms: InstanceTransform[]
  broadleafBuckets: InstanceTransform[][]
  broadleafAll: InstanceTransform[]
  pineBuckets: InstanceTransform[][]
  pineAll: InstanceTransform[]
  firBuckets: InstanceTransform[][]
  firAll: InstanceTransform[]
  rockBuckets: InstanceTransform[][]
  shrubBuckets: InstanceTransform[][]
  plantBuckets: InstanceTransform[][]
  underBuckets: InstanceTransform[][]
  rootTransforms: InstanceTransform[]
  stumpTransforms: InstanceTransform[]
  hasTrees: boolean
  hasFloor: boolean
}

const UP_AXIS = new THREE.Vector3(0, 1, 0)
const DUMMY_OBJ = new THREE.Object3D()
const Q_YAW = new THREE.Quaternion()
const Q_TILT = new THREE.Quaternion()
const TILT_EULER = new THREE.Euler()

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

    for (let i = 0; i < transforms.length; i++) {
      const t = transforms[i]
      DUMMY_OBJ.position.set(t.x, t.y, t.z)
      Q_YAW.setFromAxisAngle(UP_AXIS, t.ry)
      if (t.rx || t.rz) {
        TILT_EULER.set(t.rx ?? 0, 0, t.rz ?? 0)
        Q_TILT.setFromEuler(TILT_EULER)
        DUMMY_OBJ.quaternion.copy(Q_TILT).multiply(Q_YAW)
      } else {
        DUMMY_OBJ.quaternion.copy(Q_YAW)
      }
      DUMMY_OBJ.scale.setScalar(t.s)
      DUMMY_OBJ.updateMatrix()
      mesh.setMatrixAt(i, DUMMY_OBJ.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
    if (mesh.boundingSphere) {
      mesh.boundingSphere.radius += 1.5
    }
  }, [transforms])

  if (transforms.length === 0) return null

  return (
    <instancedMesh
      ref={meshRef}
      args={[geometry, material, transforms.length]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      frustumCulled={true}
    />
  )
}

function renderProtoList(
  protos: MeshPrototype[],
  buckets: InstanceTransform[][],
  prefix: string,
  cast: boolean,
  receive = true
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
        receiveShadow={receive}
      />
    ))
  })
}

const ForestRenderCell = memo(function ForestRenderCell({
  cell,
  assets,
  shadowsEnabled,
  drawDistance,
  heroMaxDist,
  lodMaxDist,
  floorFloraDist,
  rockDist,
  playerPosRef,
}: {
  cell: RenderCellData
  assets: ForestAssetBank
  shadowsEnabled: boolean
  drawDistance: number
  heroMaxDist: number
  lodMaxDist: number
  floorFloraDist: number
  rockDist: number
  playerPosRef: React.MutableRefObject<THREE.Vector3>
}) {
  const cellRef = useRef<THREE.Group | null>(null)
  const heroTreesRef = useRef<THREE.Group | null>(null)
  const midLodTreesRef = useRef<THREE.Group | null>(null)
  const impostorOakBroadRef = useRef<THREE.Group | null>(null)
  const impostorPineFirRef = useRef<THREE.Group | null>(null)
  const rocksRef = useRef<THREE.Group | null>(null)
  const floraRef = useRef<THREE.Group | null>(null)
  const wasInShadowRef = useRef<boolean | null>(null)
  const wasRockShadowRef = useRef<boolean | null>(null)

  useFrame(() => {
    const g = cellRef.current
    if (!g) return
    const dx = cell.centerX - playerPosRef.current.x
    const dz = cell.centerZ - playerPosRef.current.z
    const dist = Math.hypot(dx, dz)

    const maxVis = drawDistance + RENDER_CELL_SIZE * 0.6
    const vis = dist <= maxVis
    g.visible = vis
    if (!vis) return

    if (cell.hasTrees) {
      const useHero = dist <= heroMaxDist
      const useMidOakBroad = !useHero && dist <= lodMaxDist
      const useImpOakBroad = !useHero && !useMidOakBroad
      const useImpPineFir = !useHero

      if (heroTreesRef.current) heroTreesRef.current.visible = useHero
      if (midLodTreesRef.current) midLodTreesRef.current.visible = useMidOakBroad
      if (impostorOakBroadRef.current) impostorOakBroadRef.current.visible = useImpOakBroad
      if (impostorPineFirRef.current) impostorPineFirRef.current.visible = useImpPineFir

      if (shadowsEnabled && heroTreesRef.current) {
        const inShadow = dist <= 54
        if (wasInShadowRef.current !== inShadow) {
          wasInShadowRef.current = inShadow
          heroTreesRef.current.traverse((obj) => {
            if ((obj as THREE.Mesh).isMesh) {
              obj.castShadow = inShadow
            }
          })
        }
      }
    }

    if (cell.hasFloor) {
      if (rocksRef.current) {
        const rockVis = dist <= rockDist
        rocksRef.current.visible = rockVis
        if (shadowsEnabled && rockVis) {
          const rockShadow = dist <= 48
          if (wasRockShadowRef.current !== rockShadow) {
            wasRockShadowRef.current = rockShadow
            rocksRef.current.traverse((obj) => {
              if ((obj as THREE.Mesh).isMesh) obj.castShadow = rockShadow
            })
          }
        }
      }
      if (floraRef.current) {
        floraRef.current.visible = dist <= floorFloraDist
      }
    }
  })

  return (
    <group ref={cellRef} name={`rcell_${cell.key}`}>
      {cell.hasTrees && (
        <>
          {/* Tier 1: Hero 3D Trees (close range) */}
          <group ref={heroTreesRef}>
            {cell.oakTransforms.length > 0 &&
              assets.oakHero[0]?.parts.map((part, pIdx) => (
                <PrototypeInstancedPart
                  key={`hoak_${pIdx}`}
                  geometry={part.geometry}
                  material={part.material}
                  transforms={cell.oakTransforms}
                  castShadow={shadowsEnabled}
                  receiveShadow={true}
                />
              ))}
            {renderProtoList(assets.broadleaf, cell.broadleafBuckets, 'hbroad', shadowsEnabled)}
            {renderProtoList(assets.pines, cell.pineBuckets, 'hpine', shadowsEnabled)}
            {renderProtoList(assets.firs, cell.firBuckets, 'hfir', shadowsEnabled)}
          </group>

          {/* Tier 2: Simplified Far-LOD Oaks & Broadleaf (mid range) */}
          <group ref={midLodTreesRef} visible={false}>
            {cell.oakTransforms.length > 0 &&
              assets.oakLod[0]?.parts.map((part, pIdx) => (
                <PrototypeInstancedPart
                  key={`moak_${pIdx}`}
                  geometry={part.geometry}
                  material={part.material}
                  transforms={cell.oakTransforms}
                  castShadow={false}
                  receiveShadow={true}
                />
              ))}
            {renderProtoList(
              assets.broadleafLod,
              cell.broadleafBuckets,
              'mbroad',
              false,
              true
            )}
          </group>

          {/* Tier 3: Crossed-Card Forest Impostors (4 tris/tree, distant horizon) */}
          <group ref={impostorOakBroadRef} visible={false}>
            {cell.oakTransforms.length > 0 &&
              assets.impostors.oak.parts.map((part, pIdx) => (
                <PrototypeInstancedPart
                  key={`ioak_${pIdx}`}
                  geometry={part.geometry}
                  material={part.material}
                  transforms={cell.oakTransforms}
                  castShadow={false}
                  receiveShadow={false}
                />
              ))}
            {cell.broadleafAll.length > 0 &&
              assets.impostors.broadleaf.parts.map((part, pIdx) => (
                <PrototypeInstancedPart
                  key={`ibroad_${pIdx}`}
                  geometry={part.geometry}
                  material={part.material}
                  transforms={cell.broadleafAll}
                  castShadow={false}
                  receiveShadow={false}
                />
              ))}
          </group>

          <group ref={impostorPineFirRef} visible={false}>
            {cell.pineAll.length > 0 &&
              assets.impostors.pine.parts.map((part, pIdx) => (
                <PrototypeInstancedPart
                  key={`ipine_${pIdx}`}
                  geometry={part.geometry}
                  material={part.material}
                  transforms={cell.pineAll}
                  castShadow={false}
                  receiveShadow={false}
                />
              ))}
            {cell.firAll.length > 0 &&
              assets.impostors.fir.parts.map((part, pIdx) => (
                <PrototypeInstancedPart
                  key={`ifir_${pIdx}`}
                  geometry={part.geometry}
                  material={part.material}
                  transforms={cell.firAll}
                  castShadow={false}
                  receiveShadow={false}
                />
              ))}
          </group>
        </>
      )}

      {/* Distance-Culled Floor Rocks & Flora */}
      {cell.hasFloor && (
        <>
          <group ref={rocksRef}>
            {renderProtoList(assets.rocks, cell.rockBuckets, 'frock', shadowsEnabled)}
          </group>
          <group ref={floraRef}>
            {renderProtoList(assets.shrubs, cell.shrubBuckets, 'fshrub', false)}
            {renderProtoList(assets.plants, cell.plantBuckets, 'fplant', false)}
            {renderProtoList(assets.undergrowth, cell.underBuckets, 'funder', false)}
            {cell.rootTransforms.length > 0 &&
              assets.roots[0]?.parts.map((part, pIdx) => (
                <PrototypeInstancedPart
                  key={`froot_${pIdx}`}
                  geometry={part.geometry}
                  material={part.material}
                  transforms={cell.rootTransforms}
                  castShadow={false}
                  receiveShadow={true}
                />
              ))}
            {cell.stumpTransforms.length > 0 &&
              assets.stumps[0]?.parts.map((part, pIdx) => (
                <PrototypeInstancedPart
                  key={`fstump_${pIdx}`}
                  geometry={part.geometry}
                  material={part.material}
                  transforms={cell.stumpTransforms}
                  castShadow={false}
                  receiveShadow={true}
                />
              ))}
          </group>
        </>
      )}
    </group>
  )
})

const ForestVegetation = memo(function ForestVegetation({
  preset,
  playerPosRef,
  cameraPosRef,
  onAssetsReady,
}: ForestVegetationProps) {
  const [assets, setAssets] = useState<ForestAssetBank | null>(null)
  const worldData = useMemo(() => generateForestWorldData(preset), [preset])

  // Bucket both trees and floor flora into 75m x 75m spatial cells for fine LOD & frustum culling
  const renderCells = useMemo<RenderCellData[]>(() => {
    const cellMap = new Map<string, RenderCellData>()
    const getCell = (x: number, z: number): RenderCellData => {
      const cx = Math.floor(x / RENDER_CELL_SIZE)
      const cz = Math.floor(z / RENDER_CELL_SIZE)
      const key = `${cx},${cz}`
      let c = cellMap.get(key)
      if (!c) {
        c = {
          key,
          centerX: (cx + 0.5) * RENDER_CELL_SIZE,
          centerZ: (cz + 0.5) * RENDER_CELL_SIZE,
          oakTransforms: [],
          broadleafBuckets: BROADLEAF_NAMES.map(() => []),
          broadleafAll: [],
          pineBuckets: PINE_NAMES.map(() => []),
          pineAll: [],
          firBuckets: FIR_NAMES.map(() => []),
          firAll: [],
          rockBuckets: ROCK_NAMES.map(() => []),
          shrubBuckets: Array.from({ length: 3 }, () => []),
          plantBuckets: Array.from({ length: 4 }, () => []),
          underBuckets: UNDERGROWTH_NAMES.map(() => []),
          rootTransforms: [],
          stumpTransforms: [],
          hasTrees: false,
          hasFloor: false,
        }
        cellMap.set(key, c)
      }
      return c
    }

    for (const chunk of worldData.chunks) {
      for (const t of chunk.trees) {
        const cell = getCell(t.x, t.z)
        cell.hasTrees = true
        const tr: InstanceTransform = { x: t.x, y: t.y, z: t.z, ry: t.rotationY, s: t.scale }
        if (t.species === 'oak') {
          cell.oakTransforms.push(tr)
        } else if (t.species === 'broadleaf') {
          cell.broadleafBuckets[t.variant % BROADLEAF_NAMES.length].push(tr)
          cell.broadleafAll.push(tr)
        } else if (t.species === 'pine') {
          cell.pineBuckets[t.variant % PINE_NAMES.length].push(tr)
          cell.pineAll.push(tr)
        } else {
          cell.firBuckets[t.variant % FIR_NAMES.length].push(tr)
          cell.firAll.push(tr)
        }
      }

      for (const r of chunk.rocks) {
        const cell = getCell(r.x, r.z)
        cell.hasFloor = true
        cell.rockBuckets[r.variant % ROCK_NAMES.length].push({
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
        const cell = getCell(u.x, u.z)
        cell.hasFloor = true
        const tr: InstanceTransform = {
          x: u.x,
          y: u.y,
          z: u.z,
          rx: u.rotX,
          ry: u.rotY,
          rz: u.rotZ,
          s: u.scale,
        }
        if (u.kind === 'shrub') cell.shrubBuckets[u.variant % 3].push(tr)
        else if (u.kind === 'plant') cell.plantBuckets[u.variant % 4].push(tr)
        else if (u.kind === 'under') cell.underBuckets[u.variant % UNDERGROWTH_NAMES.length].push(tr)
        else if (u.kind === 'root') cell.rootTransforms.push(tr)
        else if (u.kind === 'stump') cell.stumpTransforms.push(tr)
      }
    }

    return Array.from(cellMap.values())
  }, [worldData])

  useEffect(() => {
    let cancelled = false
    async function loadAll() {
      const [
        oakHeroGrp,
        oakLodGrp,
        broadleafGrp,
        broadleafLodGrp,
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
        loadGLTFWithDecoders('/assets/models/forest/broadleaf_canopy_lod.glb'),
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
        oakHero: extractPrototypesFromGLB(oakHeroGrp, OAK_NAMES, {
          startY: 0.6,
          maxY: 3.5,
          amp: 0.08,
          enableSightlineFade: true,
        }),
        oakLod: extractPrototypesFromGLB(oakLodGrp, OAK_NAMES, {
          startY: 0.6,
          maxY: 3.5,
          amp: 0.08,
          enableSightlineFade: false,
        }),
        broadleaf: extractPrototypesFromGLB(
          broadleafGrp,
          BROADLEAF_NAMES,
          { startY: 0.4, maxY: 1.9, amp: 0.07, enableSightlineFade: true },
          false
        ),
        broadleafLod: extractPrototypesFromGLB(
          broadleafLodGrp,
          BROADLEAF_NAMES,
          { startY: 0.4, maxY: 1.9, amp: 0.07, enableSightlineFade: false },
          false
        ),
        pines: extractPrototypesFromGLB(pineGrp, PINE_NAMES, {
          startY: 2.5,
          maxY: 18.0,
          amp: 0.22,
          enableSightlineFade: true,
        }),
        firs: extractPrototypesFromGLB(firGrp, FIR_NAMES, {
          startY: 2.0,
          maxY: 17.0,
          amp: 0.2,
          enableSightlineFade: true,
        }),
        impostors: {
          oak: createTreeImpostorPrototype('oak', 4.51, 1.71),
          broadleaf: createTreeImpostorPrototype('broadleaf', 1.41, 0.63),
          pine: createTreeImpostorPrototype('pine', 17.28, 8.0),
          fir: createTreeImpostorPrototype('fir', 15.12, 7.0),
        },
        shrubs: [
          ...extractPrototypesFromGLB(
            shrub2Grp,
            SHRUB2_NAMES,
            { startY: 0.2, maxY: 1.7, amp: 0.09, enableSightlineFade: false },
            true
          ),
          ...extractPrototypesFromGLB(
            shrub3Grp,
            SHRUB3_NAMES,
            { startY: 0.03, maxY: 0.22, amp: 0.025, enableSightlineFade: false },
            true
          ),
        ],
        plants: [
          ...extractPrototypesFromGLB(
            calatheaGrp,
            CALATHEA_NAMES,
            { startY: 0.08, maxY: 0.42, amp: 0.04, enableSightlineFade: false },
            true
          ),
          ...extractPrototypesFromGLB(
            nettleGrp,
            NETTLE_NAMES,
            { startY: 0.05, maxY: 0.24, amp: 0.03, enableSightlineFade: false },
            true
          ),
        ],
        undergrowth: extractPrototypesFromGLB(underGrp, UNDERGROWTH_NAMES, {
          startY: 0.12,
          maxY: 1.0,
          amp: 0.06,
          enableSightlineFade: false,
        }),
        roots: extractPrototypesFromGLB(rootGrp, ['root_cluster_01']),
        stumps: extractPrototypesFromGLB(stumpGrp, ['tree_stump_01']),
        rocks: extractPrototypesFromGLB(rockGrp, ROCK_NAMES),
      })
      onAssetsReady?.()
    }
    loadAll().catch((err) => console.error('[ForestVegetation] Asset load error:', err))
    return () => {
      cancelled = true
    }
  }, [onAssetsReady])

  const lastChunkRef = useRef<string>('')
  const [activeColliderKeys, setActiveColliderKeys] = useState<Set<string>>(() =>
    getActiveChunkKeySet(0, 0, 80)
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
      const enterKeys = getActiveChunkKeySet(centerX, centerZ, 80)
      const keepKeys = getActiveChunkKeySet(centerX, centerZ, 110)
      setActiveColliderKeys((prev) => {
        const next = new Set<string>(enterKeys)
        for (const prevK of prev) {
          if (keepKeys.has(prevK)) next.add(prevK)
        }
        if (next.size === prev.size) {
          let same = true
          for (const k of next) {
            if (!prev.has(k)) {
              same = false
              break
            }
          }
          if (same) return prev
        }
        return next
      })
    }
  })

  // Hysteresis collider streaming: enter at <= 80m, unload only when > 110m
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

  const heroMaxDist = preset.id === 'low' ? 44 : preset.id === 'medium' ? 58 : 74
  const lodMaxDist = heroMaxDist + 28
  const floorFloraDist = preset.id === 'low' ? 50 : preset.id === 'medium' ? 66 : 84
  const rockDist = Math.min(preset.drawDistance, 95)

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

      {/* 75m Spatial Cell Batching with 3-Tier LOD, Impostors & Native Frustum Culling */}
      {assets &&
        renderCells.map((cell) => (
          <ForestRenderCell
            key={cell.key}
            cell={cell}
            assets={assets}
            shadowsEnabled={preset.shadowsEnabled}
            drawDistance={preset.drawDistance}
            heroMaxDist={heroMaxDist}
            lodMaxDist={lodMaxDist}
            floorFloraDist={floorFloraDist}
            rockDist={rockDist}
            playerPosRef={playerPosRef}
          />
        ))}
    </group>
  )
})

export default ForestVegetation
