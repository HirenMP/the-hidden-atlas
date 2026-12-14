import { memo, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { SurveyCabinet } from '../observatory/SurveyCabinet.tsx'
import type { SurveyAlignment, SurveyBeam } from '../observatory/silentMeridian.ts'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'
import {
  createSoftCircleTexture,
  loadGLTFWithDecoders,
  loadPBRTextureBundle,
} from '../engine/AssetManager.ts'
import { applyStoneWeathering, ensureProjectedUVs } from '../engine/stoneWeathering'
import {
  AQUEDUCT_OVERLOOK_POS_3D,
  AQUEDUCT_POS_3D,
  ASCENDING_WILDS_POS_3D,
  BLACKWATER_BASIN_POS_3D,
  BRIDGE_OF_WINDS_POS_3D,
  CAMP_POS_3D,
  CELESTIAL_OBSERVATORY_POS_3D,
  CROWN_OF_CLOUDSPIRE_POS_3D,
  DROWNED_BRIDGE_POS_3D,
  DROWNED_OVERLOOK_POS_3D,
  DROWNED_PANORAMA_POS_3D,
  ETERNAL_GROVE_POS_3D,
  FLOODED_SETTLEMENT_POS_3D,
  FORBIDDEN_THRESHOLD_POS_3D,
  FORGOTTEN_CATACOMBS_POS_3D,
  FORGOTTEN_STREETS_POS_3D,
  GATEWAY_ANCIENTS_POS_3D,
  getTerrainHeight3D,
  getTerrainSlopeTilt3D,
  GIANT_ROOT_TUNNEL_POS_3D,
  GUARDIANS_HALL_POS_3D,
  HIDDEN_CAVE_POS_3D,
  HOLLOW_LABYRINTH_POS_3D,
  HOLLOW_PEAK_POS_3D,
  LAST_SANCTUARY_POS_3D,
  LOST_CITY_OVERLOOK_POS_3D,
  MONOLITH_ECHOES_POS_3D,
  RESERVOIR_POS_3D,
  SHADOW_CAVE_POS_3D,
  SUNKEN_GATE_POS_3D,
  TEMPLE_CURRENTS_POS_3D,
  WATERFALL_CAVE_POS_3D,
} from '../engine/WorldCoords.ts'

interface RuinModels {
  montaigle1: THREE.Object3D | null
  montaigle2: THREE.Object3D | null
  montaigle3: THREE.Object3D | null
  arch: THREE.Group
  column: THREE.Group
  columnBroken: THREE.Group
  stairs: THREE.Group
  wall: THREE.Group
  bridge: THREE.Group
  bridgeCenter: THREE.Group
  basin: THREE.Group
  caveEntrance: THREE.Group
  relic: THREE.Group
  tent: THREE.Group
  firePit: THREE.Group
  bonfireLogs: THREE.Group
  lantern: THREE.Group
  crate: THREE.Group
  log: THREE.Group
}

interface AncientRuinsProps {
  restoredSiteIds: string[]
  isAudioMuted?: boolean
  playerPosRef?: React.MutableRefObject<THREE.Vector3>
  low?: boolean
  drawDistance?: number
  onAssetsReady?: () => void
  surveyAlignment: SurveyAlignment
  surveyBeam: SurveyBeam
  surveyEligible: boolean
  surveyChartVisible: boolean
  reducedMotion: boolean
}

interface PooledLightSource {
  x: number
  y: number
  z: number
  color: string
  intensity: number
  distance: number
  decay: number
  flicker?: boolean
}

const LIGHT_POOL_SIZE = 4

function applyStoneMat(obj: THREE.Object3D, mat: THREE.Material) {
  obj.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      const m = c as THREE.Mesh
      m.geometry = ensureProjectedUVs(m.geometry)
      m.material = mat
      m.castShadow = true
      m.receiveShadow = true
    }
  })
}

const AncientRuins = memo(function AncientRuins({
  restoredSiteIds,
  playerPosRef,
  low = false,
  drawDistance = 135,
  onAssetsReady,
  surveyAlignment,
  surveyBeam,
  surveyEligible,
  surveyChartVisible,
  reducedMotion,
}: AncientRuinsProps) {
  const [models, setModels] = useState<RuinModels | null>(null)

  const gateRestored = restoredSiteIds.includes('site_sunken_gate')
  const aqueductRestored = restoredSiteIds.includes('site_whispering_aqueduct')
  const reservoirRestored = restoredSiteIds.includes('site_silent_reservoir')

  const mossyStoneMat = useMemo(() => {
    const tex = loadPBRTextureBundle('brick_moss_001', 2)
    const material = new THREE.MeshStandardMaterial({
      map: tex.diffuse,
      normalMap: tex.normal,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: tex.roughness,
      aoMap: tex.ao,
      aoMapIntensity: 0.72,
      // Phase 7: neutral stone tint; green now comes from procedural moss, not a global cast.
      color: '#dcdccf',
      roughness: 0.84,
      metalness: 0.05,
    })
    return low ? material : applyStoneWeathering(material, { moss: 0.6, streaks: 0.45, macro: 0.7 })
  }, [low])

  const weatheredWallMat = useMemo(() => {
    const tex = loadPBRTextureBundle('rustic_stone_wall', 2)
    const material = new THREE.MeshStandardMaterial({
      map: tex.diffuse,
      normalMap: tex.normal,
      normalScale: new THREE.Vector2(1.2, 1.2),
      roughnessMap: tex.roughness,
      aoMap: tex.ao,
      aoMapIntensity: 0.9,
      // Phase 7: lighter weathered-limestone tint so moss, lichen and streaks read under forest shade.
      color: '#cfcdc2',
      roughness: 0.92,
      metalness: 0.04,
    })
    return low ? material : applyStoneWeathering(material, { moss: 0.4, streaks: 0.65, macro: 0.7 })
  }, [low])

  useEffect(() => {
    let cancelled = false
    async function load() {
      const [
        montaigleGrp,
        arch,
        column,
        columnBroken,
        stairs,
        wall,
        bridge,
        bridgeCenter,
        basin,
        caveEntrance,
        relic,
        tent,
        firePit,
        bonfireLogs,
        lantern,
        log,
      ] = await Promise.all([
        loadGLTFWithDecoders('/assets/models/forest/ruins_montaigle.glb'),
        loadGLTFWithDecoders('/assets/models/ruins/arch.glb'),
        loadGLTFWithDecoders('/assets/models/ruins/column.glb'),
        loadGLTFWithDecoders('/assets/models/ruins/column_broken.glb'),
        loadGLTFWithDecoders('/assets/models/ruins/stairs.glb'),
        loadGLTFWithDecoders('/assets/models/ruins/stone_wall.glb'),
        loadGLTFWithDecoders('/assets/models/ruins/bridge.glb'),
        loadGLTFWithDecoders('/assets/models/ruins/bridge_center.glb'),
        loadGLTFWithDecoders('/assets/models/ruins/stone_basin.glb'),
        loadGLTFWithDecoders('/assets/models/ruins/cave_entrance.glb'),
        loadGLTFWithDecoders('/assets/models/ruins/crystal_relic.glb'),
        loadGLTFWithDecoders('/assets/models/camp/tent.glb'),
        loadGLTFWithDecoders('/assets/models/props/stone_fire_pit/stone_fire_pit_1k.gltf'),
        loadGLTFWithDecoders('/assets/models/camp/bonfire.glb'),
        loadGLTFWithDecoders('/assets/models/props/wooden_lantern_01/wooden_lantern_01_1k.gltf'),
        loadGLTFWithDecoders('/assets/models/camp/wood_log.glb'),
      ])
      if (cancelled) return

      montaigleGrp.updateMatrixWorld(true)
      const prepMontaigle = (name: string) => {
        const node = montaigleGrp.getObjectByName(name)
        if (!node) return null
        const c = node.clone(true)
        c.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            child.castShadow = true
            child.receiveShadow = true
          }
        })
        return c
      }

      const cloneWithStone = (grp: THREE.Group, mat: THREE.Material) => {
        const c = grp.clone(true)
        applyStoneMat(c, mat)
        return c
      }

      const prepShadows = (grp: THREE.Group) => {
        const c = grp.clone(true)
        c.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            child.castShadow = true
            child.receiveShadow = true
          }
        })
        return c
      }

      setModels({
        montaigle1: prepMontaigle('prototype_0234'),
        montaigle2: prepMontaigle('prototype_0235'),
        montaigle3: prepMontaigle('prototype_0236'),
        arch: cloneWithStone(arch, mossyStoneMat),
        column: cloneWithStone(column, mossyStoneMat),
        columnBroken: cloneWithStone(columnBroken, weatheredWallMat),
        stairs: cloneWithStone(stairs, mossyStoneMat),
        wall: cloneWithStone(wall, weatheredWallMat),
        bridge: cloneWithStone(bridge, weatheredWallMat),
        bridgeCenter: cloneWithStone(bridgeCenter, weatheredWallMat),
        basin: cloneWithStone(basin, mossyStoneMat),
        caveEntrance: cloneWithStone(caveEntrance, weatheredWallMat),
        relic: prepShadows(relic),
        tent: prepShadows(tent),
        firePit: prepShadows(firePit),
        bonfireLogs: prepShadows(bonfireLogs),
        lantern: prepShadows(lantern),
        crate: prepShadows(bonfireLogs),
        log: prepShadows(log),
      })
      onAssetsReady?.()
    }
    load().catch((err) => console.error('[AncientRuins] Asset load error:', err))
    return () => {
      cancelled = true
    }
  }, [mossyStoneMat, weatheredWallMat, onAssetsReady])

  // Subtle floating relic crystal animations, campfire flicker, rising smoke & 4-slot PointLight pool
  const rootRef = useRef<THREE.Group | null>(null)
  const landmarkNearRef = useRef<WeakMap<THREE.Object3D, boolean>>(new WeakMap())
  const poolLightsRef = useRef<(THREE.PointLight | null)[]>([null, null, null, null])
  const poolTickRef = useRef(0)
  const topDistSqRef = useRef<number[]>([Infinity, Infinity, Infinity, Infinity])
  const topIdxRef = useRef<number[]>([-1, -1, -1, -1])
  const gateRelicRef = useRef<THREE.Group | null>(null)
  const aqRelicRef = useRef<THREE.Group | null>(null)
  const resRelicRef = useRef<THREE.Group | null>(null)
  const flameMeshRef = useRef<THREE.Mesh | null>(null)
  const smokePointsRef = useRef<THREE.Points | null>(null)

  const smokeData = useMemo(() => {
    const count = 22
    const pos = new Float32Array(count * 3)
    const phases = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const h = (i / count) * 3.4
      pos[i * 3] = Math.sin(i * 2.1) * 0.16
      pos[i * 3 + 1] = 0.55 + h
      pos[i * 3 + 2] = Math.cos(i * 1.7) * 0.16
      phases[i] = i * 0.65
    }
    return { count, pos, phases }
  }, [])

  const archVineGeo = useMemo(() => {
    const pts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.18, -0.7, 0.12),
      new THREE.Vector3(-0.08, -1.5, 0.22),
      new THREE.Vector3(0.12, -2.35, 0.08),
    ]
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.045, 5, false)
  }, [])

  const archVineMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#2b4a26',
        roughness: 0.9,
        metalness: 0.02,
      }),
    []
  )

  useEffect(() => {
    return () => {
      archVineGeo.dispose()
      archVineMat.dispose()
    }
  }, [archVineGeo, archVineMat])

  const landmarkLights = useMemo<PooledLightSource[]>(() => {
    const cY = getTerrainHeight3D(CAMP_POS_3D.x, CAMP_POS_3D.z)
    const fY = getTerrainHeight3D(CAMP_POS_3D.x + 2.2, CAMP_POS_3D.z + 1.8) - cY
    const lY = getTerrainHeight3D(CAMP_POS_3D.x - 1.4, CAMP_POS_3D.z - 1.0) - cY
    const gY = getTerrainHeight3D(SUNKEN_GATE_POS_3D.x, SUNKEN_GATE_POS_3D.z)
    const aY = getTerrainHeight3D(AQUEDUCT_POS_3D.x, AQUEDUCT_POS_3D.z)
    const rY = getTerrainHeight3D(RESERVOIR_POS_3D.x, RESERVOIR_POS_3D.z)
    const caY = getTerrainHeight3D(HIDDEN_CAVE_POS_3D.x, HIDDEN_CAVE_POS_3D.z)
    const oY = getTerrainHeight3D(DROWNED_OVERLOOK_POS_3D.x, DROWNED_OVERLOOK_POS_3D.z)
    const wcY = getTerrainHeight3D(WATERFALL_CAVE_POS_3D.x, WATERFALL_CAVE_POS_3D.z)
    const flY = getTerrainHeight3D(FLOODED_SETTLEMENT_POS_3D.x, FLOODED_SETTLEMENT_POS_3D.z)
    const pY = getTerrainHeight3D(DROWNED_PANORAMA_POS_3D.x, DROWNED_PANORAMA_POS_3D.z)
    const rtY = getTerrainHeight3D(GIANT_ROOT_TUNNEL_POS_3D.x, GIANT_ROOT_TUNNEL_POS_3D.z)
    const aoY = getTerrainHeight3D(AQUEDUCT_OVERLOOK_POS_3D.x, AQUEDUCT_OVERLOOK_POS_3D.z)
    const scY = getTerrainHeight3D(SHADOW_CAVE_POS_3D.x, SHADOW_CAVE_POS_3D.z)
    const gwY = getTerrainHeight3D(GATEWAY_ANCIENTS_POS_3D.x, GATEWAY_ANCIENTS_POS_3D.z)
    const guY = getTerrainHeight3D(GUARDIANS_HALL_POS_3D.x, GUARDIANS_HALL_POS_3D.z)
    const tcY = getTerrainHeight3D(TEMPLE_CURRENTS_POS_3D.x, TEMPLE_CURRENTS_POS_3D.z)
    const loY = getTerrainHeight3D(LOST_CITY_OVERLOOK_POS_3D.x, LOST_CITY_OVERLOOK_POS_3D.z)
    const asY = getTerrainHeight3D(ASCENDING_WILDS_POS_3D.x, ASCENDING_WILDS_POS_3D.z)
    const hpY = getTerrainHeight3D(HOLLOW_PEAK_POS_3D.x, HOLLOW_PEAK_POS_3D.z)
    const obY = getTerrainHeight3D(CELESTIAL_OBSERVATORY_POS_3D.x, CELESTIAL_OBSERVATORY_POS_3D.z)
    const crY = getTerrainHeight3D(CROWN_OF_CLOUDSPIRE_POS_3D.x, CROWN_OF_CLOUDSPIRE_POS_3D.z)
    const ftY = getTerrainHeight3D(FORBIDDEN_THRESHOLD_POS_3D.x, FORBIDDEN_THRESHOLD_POS_3D.z)
    const egY = getTerrainHeight3D(ETERNAL_GROVE_POS_3D.x, ETERNAL_GROVE_POS_3D.z)
    const hlY = getTerrainHeight3D(HOLLOW_LABYRINTH_POS_3D.x, HOLLOW_LABYRINTH_POS_3D.z)
    const bbY = getTerrainHeight3D(BLACKWATER_BASIN_POS_3D.x, BLACKWATER_BASIN_POS_3D.z)
    const meY = getTerrainHeight3D(MONOLITH_ECHOES_POS_3D.x, MONOLITH_ECHOES_POS_3D.z)
    const fcY = getTerrainHeight3D(FORGOTTEN_CATACOMBS_POS_3D.x, FORGOTTEN_CATACOMBS_POS_3D.z)
    const lsY = getTerrainHeight3D(LAST_SANCTUARY_POS_3D.x, LAST_SANCTUARY_POS_3D.z)

    return [
      { x: CAMP_POS_3D.x + 2.2, y: cY + fY + 1.14, z: CAMP_POS_3D.z + 1.8, color: '#ff8c38', intensity: 5.5, distance: 18, decay: 1.8, flicker: true },
      { x: CAMP_POS_3D.x - 1.4, y: cY + lY + 1.75, z: CAMP_POS_3D.z - 1.0, color: '#fde047', intensity: 2.2, distance: 10, decay: 2 },
      { x: SUNKEN_GATE_POS_3D.x - 1.9, y: gY + 1.8, z: SUNKEN_GATE_POS_3D.z - 5.2, color: '#f59e0b', intensity: 3.8, distance: 12, decay: 2 },
      { x: SUNKEN_GATE_POS_3D.x + 1.9, y: gY + 1.8, z: SUNKEN_GATE_POS_3D.z - 5.2, color: '#f59e0b', intensity: 3.8, distance: 12, decay: 2 },
      { x: SUNKEN_GATE_POS_3D.x, y: gY + 2.6, z: SUNKEN_GATE_POS_3D.z, color: gateRestored ? '#34d399' : '#22d3ee', intensity: gateRestored ? 5.0 : 2.2, distance: 14, decay: 2 },
      { x: AQUEDUCT_POS_3D.x + 4.2, y: aY + 1.9, z: AQUEDUCT_POS_3D.z + 2.4, color: '#f59e0b', intensity: 3.4, distance: 12, decay: 2 },
      { x: AQUEDUCT_POS_3D.x, y: aY + 2.9, z: AQUEDUCT_POS_3D.z + 1.2, color: aqueductRestored ? '#34d399' : '#38bdf8', intensity: aqueductRestored ? 5.0 : 2.2, distance: 14, decay: 2 },
      { x: RESERVOIR_POS_3D.x, y: rY + 2.7, z: RESERVOIR_POS_3D.z, color: reservoirRestored ? '#34d399' : '#00f2fe', intensity: reservoirRestored ? 5.5 : 2.5, distance: 16, decay: 2 },
      { x: HIDDEN_CAVE_POS_3D.x, y: caY + 1.6, z: HIDDEN_CAVE_POS_3D.z + 0.5, color: '#38bdf8', intensity: 1.8, distance: 9, decay: 2 },
      { x: DROWNED_OVERLOOK_POS_3D.x - 1.8, y: oY + 2.25, z: DROWNED_OVERLOOK_POS_3D.z - 2.8, color: '#fbbf24', intensity: 3.4, distance: 14, decay: 2 },
      { x: WATERFALL_CAVE_POS_3D.x, y: wcY + 2.2, z: WATERFALL_CAVE_POS_3D.z, color: '#f59e0b', intensity: 3.5, distance: 12, decay: 2 },
      { x: FLOODED_SETTLEMENT_POS_3D.x, y: flY + 2.4, z: FLOODED_SETTLEMENT_POS_3D.z, color: '#38bdf8', intensity: 3.0, distance: 14, decay: 2 },
      { x: DROWNED_PANORAMA_POS_3D.x, y: pY + 2.2, z: DROWNED_PANORAMA_POS_3D.z, color: '#fbbf24', intensity: 2.8, distance: 12, decay: 2 },
      { x: GIANT_ROOT_TUNNEL_POS_3D.x, y: rtY + 2.4, z: GIANT_ROOT_TUNNEL_POS_3D.z, color: '#34d399', intensity: 2.2, distance: 12, decay: 2 },
      { x: AQUEDUCT_OVERLOOK_POS_3D.x, y: aoY + 2.0, z: AQUEDUCT_OVERLOOK_POS_3D.z, color: '#38bdf8', intensity: 2.6, distance: 12, decay: 2 },
      { x: SHADOW_CAVE_POS_3D.x, y: scY + 2.2, z: SHADOW_CAVE_POS_3D.z, color: '#f59e0b', intensity: 3.2, distance: 11, decay: 2 },
      { x: GATEWAY_ANCIENTS_POS_3D.x, y: gwY + 3.0, z: GATEWAY_ANCIENTS_POS_3D.z, color: '#fbbf24', intensity: 3.2, distance: 16, decay: 2 },
      { x: GUARDIANS_HALL_POS_3D.x, y: guY + 3.6, z: GUARDIANS_HALL_POS_3D.z, color: '#fde68a', intensity: 3.2, distance: 18, decay: 2 },
      { x: TEMPLE_CURRENTS_POS_3D.x - 4.5, y: tcY + 2.2, z: TEMPLE_CURRENTS_POS_3D.z + 2.8, color: reservoirRestored ? '#34d399' : '#38bdf8', intensity: 2.8, distance: 14, decay: 2 },
      { x: LOST_CITY_OVERLOOK_POS_3D.x, y: loY + 2.4, z: LOST_CITY_OVERLOOK_POS_3D.z, color: '#fde68a', intensity: 2.8, distance: 14, decay: 2 },
      { x: ASCENDING_WILDS_POS_3D.x - 2.4, y: asY + 1.8, z: ASCENDING_WILDS_POS_3D.z - 1.6, color: '#fbbf24', intensity: 2.5, distance: 12, decay: 2 },
      { x: HOLLOW_PEAK_POS_3D.x, y: hpY + 2.2, z: HOLLOW_PEAK_POS_3D.z, color: '#f59e0b', intensity: 3.4, distance: 12, decay: 2 },
      { x: CELESTIAL_OBSERVATORY_POS_3D.x, y: obY + 3.0, z: CELESTIAL_OBSERVATORY_POS_3D.z, color: '#38bdf8', intensity: 3.0, distance: 15, decay: 2 },
      { x: CROWN_OF_CLOUDSPIRE_POS_3D.x, y: crY + 2.6, z: CROWN_OF_CLOUDSPIRE_POS_3D.z - 2.5, color: '#fde68a', intensity: 3.2, distance: 14, decay: 2 },
      { x: FORBIDDEN_THRESHOLD_POS_3D.x, y: ftY + 2.6, z: FORBIDDEN_THRESHOLD_POS_3D.z, color: '#34d399', intensity: 3.2, distance: 15, decay: 2 },
      { x: ETERNAL_GROVE_POS_3D.x, y: egY + 2.4, z: ETERNAL_GROVE_POS_3D.z, color: '#10b981', intensity: 3.4, distance: 16, decay: 2 },
      { x: HOLLOW_LABYRINTH_POS_3D.x, y: hlY + 2.2, z: HOLLOW_LABYRINTH_POS_3D.z, color: '#38bdf8', intensity: 2.8, distance: 15, decay: 2 },
      { x: BLACKWATER_BASIN_POS_3D.x, y: bbY + 2.4, z: BLACKWATER_BASIN_POS_3D.z, color: '#22d3ee', intensity: 2.8, distance: 16, decay: 2 },
      { x: MONOLITH_ECHOES_POS_3D.x, y: meY + 4.0, z: MONOLITH_ECHOES_POS_3D.z, color: '#22d3ee', intensity: 4.2, distance: 18, decay: 2 },
      { x: FORGOTTEN_CATACOMBS_POS_3D.x, y: fcY + 2.4, z: FORGOTTEN_CATACOMBS_POS_3D.z, color: '#f59e0b', intensity: 3.6, distance: 14, decay: 2 },
      { x: LAST_SANCTUARY_POS_3D.x, y: lsY + 4.5, z: LAST_SANCTUARY_POS_3D.z - 2.0, color: '#fde68a', intensity: 4.5, distance: 20, decay: 2 },
    ]
  }, [gateRestored, aqueductRestored, reservoirRestored])

  useFrame(({ camera, clock }, rawDelta) => {
    const t = clock.getElapsedTime()
    const dt = Math.min(rawDelta, 0.05)
    const refPos = playerPosRef?.current ?? camera.position

    if (rootRef.current) {
      const maxVisDist = drawDistance + 36
      const children = rootRef.current.children
      for (let i = 0; i < children.length; i++) {
        const child = children[i]
        const dist = Math.hypot(child.position.x - refPos.x, child.position.z - refPos.z)
        const vis = dist <= maxVisDist
        child.visible = vis
        if (vis) {
          const near = dist <= 58
          if (landmarkNearRef.current.get(child) !== near) {
            landmarkNearRef.current.set(child, near)
            child.traverse((obj) => {
              if ((obj as THREE.Mesh).isMesh && !obj.userData.excludeLandmarkShadow) {
                obj.castShadow = near
              }
            })
          }
        }
      }
    }

    // Update 4-slot dynamic PointLight pool (zero allocations, zero shader recompiles)
    poolTickRef.current = (poolTickRef.current + 1) & 3
    if (poolTickRef.current === 0) {
      const topD = topDistSqRef.current
      const topI = topIdxRef.current
      for (let k = 0; k < LIGHT_POOL_SIZE; k++) {
        topD[k] = Infinity
        topI[k] = -1
      }
      const maxRangeSq = 56 * 56
      for (let i = 0; i < landmarkLights.length; i++) {
        const ls = landmarkLights[i]
        const dx = ls.x - refPos.x
        const dz = ls.z - refPos.z
        const dSq = dx * dx + dz * dz
        if (dSq > maxRangeSq) continue
        if (dSq < topD[LIGHT_POOL_SIZE - 1]) {
          let slot = LIGHT_POOL_SIZE - 1
          while (slot > 0 && dSq < topD[slot - 1]) {
            topD[slot] = topD[slot - 1]
            topI[slot] = topI[slot - 1]
            slot--
          }
          topD[slot] = dSq
          topI[slot] = i
        }
      }
      for (let k = 0; k < LIGHT_POOL_SIZE; k++) {
        const pl = poolLightsRef.current[k]
        if (!pl) continue
        const idx = topI[k]
        if (idx < 0) {
          pl.intensity = 0
        } else {
          const ls = landmarkLights[idx]
          const d = Math.sqrt(topD[k])
          const fade = d <= 42 ? 1 : Math.max(0, 1 - (d - 42) / 14)
          pl.position.set(ls.x, ls.y, ls.z)
          pl.color.set(ls.color)
          pl.distance = ls.distance
          pl.decay = ls.decay
          pl.intensity = ls.intensity * fade
        }
      }
    } else {
      // Smoothly flicker campfire if currently active in slot 0
      const pl0 = poolLightsRef.current[0]
      if (pl0 && topIdxRef.current[0] === 0 && pl0.intensity > 0) {
        pl0.intensity = 5.5 + Math.sin(t * 11) * 0.8 + Math.cos(t * 17) * 0.5
      }
    }

    if (gateRelicRef.current) {
      gateRelicRef.current.rotation.y = t * 0.9
      gateRelicRef.current.position.y = 2.6 + Math.sin(t * 2.1) * 0.18
    }
    if (aqRelicRef.current) {
      aqRelicRef.current.rotation.y = t * 0.9 + 1.1
      aqRelicRef.current.position.y = 2.9 + Math.sin(t * 2.1 + 1.0) * 0.18
    }
    if (resRelicRef.current) {
      resRelicRef.current.rotation.y = t * 0.9 + 2.2
      resRelicRef.current.position.y = 2.7 + Math.sin(t * 2.1 + 2.0) * 0.18
    }
    if (flameMeshRef.current && (poolTickRef.current & 1) === 0) {
      const s = 0.95 + Math.sin(t * 14) * 0.12
      flameMeshRef.current.scale.set(1, s, 1)
    }
    if (smokePointsRef.current && (poolTickRef.current & 1) === 0) {
      const campDist = Math.hypot(CAMP_POS_3D.x - refPos.x, CAMP_POS_3D.z - refPos.z)
      if (campDist <= 45) {
        const attr = smokePointsRef.current.geometry.attributes.position as THREE.BufferAttribute
        const arr = attr.array as Float32Array
        for (let i = 0; i < smokeData.count; i++) {
          const ph = smokeData.phases[i]
          arr[i * 3 + 1] += dt * 1.7
          arr[i * 3] = Math.sin(t * 1.1 + ph) * (0.12 + arr[i * 3 + 1] * 0.09)
          arr[i * 3 + 2] = Math.cos(t * 0.9 + ph) * (0.12 + arr[i * 3 + 1] * 0.09)
          if (arr[i * 3 + 1] > 4.0) {
            arr[i * 3 + 1] = 0.52
          }
        }
        attr.needsUpdate = true
      }
    }
  })

  const smokeSprite = useMemo(
    () => createSoftCircleTexture('rgba(232,240,245,0.88)', 'rgba(180,196,210,0.34)', 64),
    []
  )

  const cloned = useMemo(() => {
    if (!models) return null
    return {
      tent: models.tent.clone(),
      firePit: models.firePit.clone(),
      bonfireLogs: models.bonfireLogs.clone(),
      log1: models.log.clone(),
      log2: models.log.clone(),
      lantern: models.lantern.clone(),
      bridgeCenter: models.bridgeCenter.clone(),
      montaigle1: models.montaigle1 ? models.montaigle1.clone() : null,
      montaigle2: models.montaigle2 ? models.montaigle2.clone() : null,
      montaigle3: models.montaigle3 ? models.montaigle3.clone() : null,
      gateArch: models.arch.clone(),
      gateStairs: models.stairs.clone(),
      gateCols: [0, 1, 2, 3].map((i) =>
        (i % 2 === 0 ? models.column : models.columnBroken).clone()
      ),
      gateBasin: models.basin.clone(),
      gateRelic: models.relic.clone(),
      templeStairsDown: models.stairs.clone(),
      templeEntranceWallL: models.wall.clone(),
      templeEntranceWallR: models.wall.clone(),
      templeEntranceLanternL: models.lantern.clone(),
      templeEntranceLanternR: models.lantern.clone(),
      aqArches: [0, 1, 2, 3, 4].map(() => models.arch.clone()),
      aqColumns: [0, 1, 2, 3].map((i) => (i % 2 === 0 ? models.column : models.columnBroken).clone()),
      aqStairs: models.stairs.clone(),
      aqChamberDoor: models.wall.clone(),
      aqLanterns: [models.lantern.clone(), models.lantern.clone()],
      resCols: [0, 1, 2, 3, 4, 5].map((i) =>
        (i % 3 === 0 ? models.columnBroken : models.column).clone()
      ),
      resBasin: models.basin.clone(),
      caveEntrance: models.caveEntrance.clone(),
      caveRelic: models.relic.clone(),
      shadowCaveArch: models.caveEntrance.clone(),
      shadowCaveBasin: models.basin.clone(),
      shadowCaveLantern: models.lantern.clone(),
      rootTunnelLogs: [0, 1, 2, 3].map(() => models.log.clone()),
      aqueductOverlookCol: models.columnBroken.clone(),
      // Stage 4B Forgotten Ruins clones
      gatewayArches: [models.arch.clone(), models.arch.clone()],
      gatewayCols: [0, 1, 2, 3].map(() => models.column.clone()),
      gatewayStairs: models.stairs.clone(),
      gatewayLanterns: [models.lantern.clone(), models.lantern.clone()],
      streetWalls: [0, 1, 2, 3, 4, 5].map(() => models.wall.clone()),
      streetCols: [0, 1, 2, 3].map(() => models.columnBroken.clone()),
      streetStairs: models.stairs.clone(),
      guardianCols: [0, 1, 2, 3, 4, 5].map((i) =>
        (i < 4 ? models.column : models.columnBroken).clone()
      ),
      currentsArch: models.arch.clone(),
      currentsBridge: models.bridgeCenter.clone(),
      currentsBasin: models.basin.clone(),
      currentsCols: [0, 1].map(() => models.column.clone()),
      resPortalArch: models.arch.clone(),
      resStairs: models.stairs.clone(),
      resChamberDoor: models.wall.clone(),
      overlookCols: [models.column.clone(), models.columnBroken.clone()],
      // Stage 4C Cloudspire Ridge clones
      ascendingCol: models.columnBroken.clone(),
      ascendingLantern: models.lantern.clone(),
      bridgeWinds: [models.bridgeCenter.clone(), models.bridgeCenter.clone(), models.bridgeCenter.clone()],
      bridgeWindsPosts: [0, 1, 2, 3].map(() => models.column.clone()),
      hollowCaveArch: models.caveEntrance.clone(),
      hollowCaveLantern: models.lantern.clone(),
      obsCols: [0, 1, 2, 3, 4, 5].map((i) =>
        (i % 2 === 0 ? models.column : models.columnBroken).clone()
      ),
      obsBasin: models.basin.clone(),
      crownCols: [models.column.clone(), models.columnBroken.clone()],
      crownLantern: models.lantern.clone(),
      // Stage 4D The Abyssal Wilds clones
      thresholdArch: models.arch.clone(),
      thresholdCols: [models.column.clone(), models.column.clone()],
      thresholdLanterns: [models.lantern.clone(), models.lantern.clone()],
      groveCols: [0, 1, 2, 3].map((i) => (i % 2 === 0 ? models.columnBroken : models.column).clone()),
      groveLanterns: [models.lantern.clone(), models.lantern.clone()],
      labyrinthWalls: [0, 1, 2, 3].map(() => models.wall.clone()),
      labyrinthCols: [models.columnBroken.clone(), models.columnBroken.clone()],
      blackwaterCols: [0, 1, 2, 3].map((i) => (i % 2 === 0 ? models.columnBroken : models.column).clone()),
      blackwaterBridge: models.bridgeCenter.clone(),
      monolithCols: [0, 1, 2, 3].map(() => models.columnBroken.clone()),
      catacombArch: models.caveEntrance.clone(),
      catacombCols: [models.column.clone(), models.column.clone()],
      catacombLanterns: [models.lantern.clone(), models.lantern.clone()],
      sanctuaryArch: models.arch.clone(),
      sanctuaryCols: [0, 1, 2, 3].map(() => models.column.clone()),
      sanctuaryStairs: models.stairs.clone(),
      sanctuaryLanterns: [models.lantern.clone(), models.lantern.clone()],
    }
  }, [models])

  if (!cloned) return null

  const campY = getTerrainHeight3D(CAMP_POS_3D.x, CAMP_POS_3D.z)
  const tentYOffset = getTerrainHeight3D(CAMP_POS_3D.x - 3.8, CAMP_POS_3D.z - 2.5) - campY
  const fireYOffset = getTerrainHeight3D(CAMP_POS_3D.x + 2.2, CAMP_POS_3D.z + 1.8) - campY
  const log1X = CAMP_POS_3D.x - 0.1
  const log1Z = CAMP_POS_3D.z + 3.3
  const log1YOffset = getTerrainHeight3D(log1X, log1Z) - campY - 0.2
  const log1Tilt = getTerrainSlopeTilt3D(log1X, log1Z)
  const log2X = CAMP_POS_3D.x + 4.3
  const log2Z = CAMP_POS_3D.z + 2.8
  const log2YOffset = getTerrainHeight3D(log2X, log2Z) - campY - 0.2
  const log2Tilt = getTerrainSlopeTilt3D(log2X, log2Z)
  const lanternYOffset = getTerrainHeight3D(CAMP_POS_3D.x - 1.4, CAMP_POS_3D.z - 1.0) - campY
  const gateY = getTerrainHeight3D(SUNKEN_GATE_POS_3D.x, SUNKEN_GATE_POS_3D.z)
  const aqY = getTerrainHeight3D(AQUEDUCT_POS_3D.x, AQUEDUCT_POS_3D.z)
  const resY = getTerrainHeight3D(RESERVOIR_POS_3D.x, RESERVOIR_POS_3D.z)
  const caveY = getTerrainHeight3D(HIDDEN_CAVE_POS_3D.x, HIDDEN_CAVE_POS_3D.z)
  const overlookY = getTerrainHeight3D(DROWNED_OVERLOOK_POS_3D.x, DROWNED_OVERLOOK_POS_3D.z)
  const wfCaveY = getTerrainHeight3D(WATERFALL_CAVE_POS_3D.x, WATERFALL_CAVE_POS_3D.z)
  const bridgeY = getTerrainHeight3D(DROWNED_BRIDGE_POS_3D.x, DROWNED_BRIDGE_POS_3D.z)
  const floodedY = getTerrainHeight3D(FLOODED_SETTLEMENT_POS_3D.x, FLOODED_SETTLEMENT_POS_3D.z)
  const panoramaY = getTerrainHeight3D(DROWNED_PANORAMA_POS_3D.x, DROWNED_PANORAMA_POS_3D.z)
  const rootTunnelY = getTerrainHeight3D(GIANT_ROOT_TUNNEL_POS_3D.x, GIANT_ROOT_TUNNEL_POS_3D.z)
  const aqOverlookY = getTerrainHeight3D(AQUEDUCT_OVERLOOK_POS_3D.x, AQUEDUCT_OVERLOOK_POS_3D.z)
  const shadowCaveY = getTerrainHeight3D(SHADOW_CAVE_POS_3D.x, SHADOW_CAVE_POS_3D.z)
  const gatewayY = getTerrainHeight3D(GATEWAY_ANCIENTS_POS_3D.x, GATEWAY_ANCIENTS_POS_3D.z)
  const streetsY = getTerrainHeight3D(FORGOTTEN_STREETS_POS_3D.x, FORGOTTEN_STREETS_POS_3D.z)
  const guardiansY = getTerrainHeight3D(GUARDIANS_HALL_POS_3D.x, GUARDIANS_HALL_POS_3D.z)
  const currentsY = getTerrainHeight3D(TEMPLE_CURRENTS_POS_3D.x, TEMPLE_CURRENTS_POS_3D.z)
  const cityOverlookY = getTerrainHeight3D(LOST_CITY_OVERLOOK_POS_3D.x, LOST_CITY_OVERLOOK_POS_3D.z)
  const ascendingY = getTerrainHeight3D(ASCENDING_WILDS_POS_3D.x, ASCENDING_WILDS_POS_3D.z)
  const bridgeWindsBankY = getTerrainHeight3D(BRIDGE_OF_WINDS_POS_3D.x - 9.0, BRIDGE_OF_WINDS_POS_3D.z)
  const hollowPeakY = getTerrainHeight3D(HOLLOW_PEAK_POS_3D.x, HOLLOW_PEAK_POS_3D.z)
  const observatoryY = getTerrainHeight3D(CELESTIAL_OBSERVATORY_POS_3D.x, CELESTIAL_OBSERVATORY_POS_3D.z)
  const crownY = getTerrainHeight3D(CROWN_OF_CLOUDSPIRE_POS_3D.x, CROWN_OF_CLOUDSPIRE_POS_3D.z)
  const thresholdY = getTerrainHeight3D(FORBIDDEN_THRESHOLD_POS_3D.x, FORBIDDEN_THRESHOLD_POS_3D.z)
  const groveY = getTerrainHeight3D(ETERNAL_GROVE_POS_3D.x, ETERNAL_GROVE_POS_3D.z)
  const labyrinthY = getTerrainHeight3D(HOLLOW_LABYRINTH_POS_3D.x, HOLLOW_LABYRINTH_POS_3D.z)
  const blackwaterY = getTerrainHeight3D(BLACKWATER_BASIN_POS_3D.x, BLACKWATER_BASIN_POS_3D.z)
  const monolithY = getTerrainHeight3D(MONOLITH_ECHOES_POS_3D.x, MONOLITH_ECHOES_POS_3D.z)
  const catacombsY = getTerrainHeight3D(FORGOTTEN_CATACOMBS_POS_3D.x, FORGOTTEN_CATACOMBS_POS_3D.z)
  const sanctuaryY = getTerrainHeight3D(LAST_SANCTUARY_POS_3D.x, LAST_SANCTUARY_POS_3D.z)

  // River crossing footbridge coordinates (near camp 2D x=500, y=420 → 3D (-98, -109.2))
  // Sample terrain height just beside the river bank (offset +6m in Z to avoid stream carve),
  // then place the bridge deck 0.08m above that bank surface so it sits flush with the ground.
  const fordPos = { x: -98, z: -109.2 }
  const fordBankY = getTerrainHeight3D(fordPos.x, fordPos.z + 6)
  const fordY = fordBankY + 0.08

  return (
    <>
      {/* Fixed 4-slot PointLight pool so NUM_POINT_LIGHTS stays constant (zero shader recompiles) */}
      <group name="ruins-light-pool">
        {[0, 1, 2, 3].map((slot) => (
          <pointLight
            key={`pool_light_${slot}`}
            ref={(el) => {
              poolLightsRef.current[slot] = el
            }}
            intensity={0}
            distance={14}
            decay={2}
          />
        ))}
      </group>
      <group ref={rootRef} name="ancient-ruins-and-camp">
      {/* ================================================================= */}
      {/* 1. ABANDONED / EXPLORER BASE CAMP                                 */}
      {/* ================================================================= */}
      <group position={[CAMP_POS_3D.x, campY, CAMP_POS_3D.z]} name="explorer-base-camp">
        {/* Explorer Canvas Tent (scaled 0.24 from raw bounds => 3.5m wide x 2.5m tall x 6m long) */}
        <RigidBody type="fixed" colliders={false} position={[-3.8, tentYOffset, -2.5]} rotation={[0, 0.55, 0]}>
          <CuboidCollider args={[1.6, 1.3, 2.7]} position={[0, 1.3, 0]} />
          <primitive object={cloned.tent} scale={0.24} />
        </RigidBody>

        {/* Stone Fire Pit (Poly Haven photogrammetry) + Wooden Bonfire Logs + Dynamic Flame */}
        <group position={[2.2, fireYOffset + 0.04, 1.8]}>
          <RigidBody type="fixed" colliders={false}>
            <CylinderCollider args={[0.3, 0.75]} position={[0, 0.25, 0]} />
            <primitive object={cloned.firePit} scale={1.1} />
            <primitive object={cloned.bonfireLogs} scale={0.55} position={[0, 0.08, 0]} />
          </RigidBody>

          {/* Animated Glowing Campfire Core, Flame & Soft Radial Smoke */}
          <mesh ref={flameMeshRef} position={[0, 0.35, 0]}>
            <coneGeometry args={[0.26, 0.62, 7]} />
            <meshBasicMaterial color="#fb923c" transparent opacity={0.85} />
          </mesh>
          <points ref={smokePointsRef}>
            <bufferGeometry>
              <bufferAttribute attach="attributes-position" args={[smokeData.pos, 3]} />
            </bufferGeometry>
            <pointsMaterial
              map={smokeSprite}
              color="#dbe5ed"
              size={0.56}
              transparent
              opacity={0.34}
              alphaTest={0.01}
              depthWrite={false}
            />
          </points>
        </group>

        {/* Sitting Logs Around Campfire (well outside stone firepit ring & grounded to terrain) */}
        <RigidBody
          type="fixed"
          colliders={false}
          position={[-0.1, log1YOffset, 3.3]}
          rotation={[log1Tilt.rotX * 0.6, 0.45, log1Tilt.rotZ * 0.6]}
        >
          <CuboidCollider args={[0.75, 0.22, 0.24]} position={[0, 0.21, 0]} />
          <primitive object={cloned.log1} scale={0.38} />
        </RigidBody>
        <RigidBody
          type="fixed"
          colliders={false}
          position={[4.3, log2YOffset, 2.8]}
          rotation={[log2Tilt.rotX * 0.6, 1.55, log2Tilt.rotZ * 0.6]}
        >
          <CuboidCollider args={[0.75, 0.22, 0.24]} position={[0, 0.21, 0]} />
          <primitive object={cloned.log2} scale={0.38} />
        </RigidBody>

        {/* Camp Lantern on Stake/Post */}
        <group position={[-1.4, lanternYOffset, -1.0]}>
          <mesh position={[0, 0.8, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.08, 1.6, 6]} />
            <meshStandardMaterial color="#3b2616" roughness={0.9} />
          </mesh>
          <primitive object={cloned.lantern} position={[0, 1.5, 0]} scale={1.1} />
        </group>

        {/* River Crossing Wooden Footbridge / Stepping Stones near Camp */}
        <group position={[fordPos.x - CAMP_POS_3D.x, fordY - campY, fordPos.z - CAMP_POS_3D.z]} rotation={[0, 0.72, 0]}>
          <RigidBody type="fixed" colliders={false}>
            <CuboidCollider args={[2.2, 0.25, 1.3]} position={[0, 0.15, 0]} />
            <primitive object={cloned.bridgeCenter} scale={[1.35, 0.8, 1.9]} />
          </RigidBody>
        </group>
      </group>

      {/* ================================================================= */}
      {/* 2. THE SUNKEN WATER GATE (Overgrown Megalithic Arch & Basin)      */}
      {/* ================================================================= */}
      <group position={[SUNKEN_GATE_POS_3D.x, gateY, SUNKEN_GATE_POS_3D.z]} name="ruin-sunken-gate">
        {/* Stone Foundation Deck */}
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[0.45, 7.6]} position={[0, 0.22, 0]} />
          <mesh position={[0, 0.22, 0]} receiveShadow material={mossyStoneMat}>
            <cylinderGeometry args={[7.4, 7.8, 0.5, 12]} />
          </mesh>
        </RigidBody>

        {/* Overgrown Montaigle Stone Ruins Flanking Gate */}
        {cloned.montaigle2 && (
          <RigidBody type="fixed" colliders={false} position={[-6.8, -0.3, -4.2]} rotation={[0, 0.45, 0]}>
            <CuboidCollider args={[3.5, 4.5, 2.2]} position={[0, 4.5, 0]} />
            <primitive object={cloned.montaigle2} scale={0.75} />
          </RigidBody>
        )}

        {/* Monumental Stone Gate Archway with Hanging Moss Vines */}
        <RigidBody type="fixed" colliders={false} position={[0, 0.45, -4.6]}>
          <CuboidCollider args={[1.1, 3.2, 0.9]} position={[-2.2, 3.2, 0]} />
          <CuboidCollider args={[1.1, 3.2, 0.9]} position={[2.2, 3.2, 0]} />
          <CuboidCollider args={[3.2, 1.0, 0.9]} position={[0, 5.8, 0]} />
          <primitive object={cloned.gateArch} scale={1.65} />
          <mesh geometry={archVineGeo} material={archVineMat} position={[-1.4, 5.1, 0.65]} rotation={[0, 0.2, 0]} />
          <mesh geometry={archVineGeo} material={archVineMat} position={[1.2, 5.3, 0.6]} rotation={[0, -0.4, 0]} scale={[1, 0.85, 1]} />
          <mesh geometry={archVineGeo} material={archVineMat} position={[0.2, 5.6, -0.55]} rotation={[0, 1.1, 0]} scale={[1, 1.1, 1]} />
        </RigidBody>

        {/* Subterranean Temple Entrance Staircase Descending into Earth */}
        <RigidBody type="fixed" colliders={false} position={[0, -0.45, -7.0]}>
          <CuboidCollider args={[1.6, 0.7, 1.4]} position={[0, 0.45, 0]} />
          <primitive object={cloned.templeStairsDown} scale={[2.6, 1.3, 1.6]} rotation={[0, Math.PI, 0]} />
        </RigidBody>

        {/* Flanking Moss-Covered Stone Retaining Walls */}
        <RigidBody type="fixed" colliders={false} position={[-2.5, 0.6, -7.0]} rotation={[0, Math.PI / 2, 0]}>
          <CuboidCollider args={[1.5, 1.6, 0.4]} position={[0, 1.2, 0]} />
          <primitive object={cloned.templeEntranceWallL} scale={[1.1, 1.3, 1.0]} />
        </RigidBody>
        <RigidBody type="fixed" colliders={false} position={[2.5, 0.6, -7.0]} rotation={[0, Math.PI / 2, 0]}>
          <CuboidCollider args={[1.5, 1.6, 0.4]} position={[0, 1.2, 0]} />
          <primitive object={cloned.templeEntranceWallR} scale={[1.1, 1.3, 1.0]} />
        </RigidBody>

        {/* Entrance Portal Lanterns & Warm Amber Sconces */}
        <group position={[-1.9, 0.4, -5.2]}>
          <primitive object={cloned.templeEntranceLanternL} scale={1.0} />
        </group>
        <group position={[1.9, 0.4, -5.2]}>
          <primitive object={cloned.templeEntranceLanternR} scale={1.0} />
        </group>

        {/* Ancient Inscribed Tidebound Stela at Entrance Portal */}
        <group position={[-3.2, 0.45, -4.2]} rotation={[0, 0.38, 0]}>
          <mesh castShadow receiveShadow material={weatheredWallMat}>
            <boxGeometry args={[0.9, 1.8, 0.28]} />
          </mesh>
          <mesh position={[0, 0, 0.15]}>
            <planeGeometry args={[0.7, 1.4]} />
            <meshStandardMaterial
              color="#042f2e"
              emissive={gateRestored ? '#10b981' : '#06b6d4'}
              emissiveIntensity={gateRestored ? 1.4 : 0.8}
              roughness={0.3}
            />
          </mesh>
        </group>

        {/* Subterranean Portal Void Threshold */}
        <mesh position={[0, 0.1, -8.4]}>
          <planeGeometry args={[3.0, 3.2]} />
          <meshBasicMaterial color="#050811" />
        </mesh>

        {/* Submerged Stepped Stairs Descending to Sluice */}
        <RigidBody type="fixed" colliders={false} position={[0, 0.05, 5.6]}>
          <CuboidCollider args={[1.8, 0.55, 1.4]} position={[0, 0.5, 0]} />
          <primitive object={cloned.gateStairs} scale={[2.6, 1.2, 1.4]} />
        </RigidBody>

        {/* 4 Carved Corner Stone Columns */}
        {[
          [-4.8, -4.2],
          [4.8, -4.2],
          [-4.8, 3.8],
          [4.8, 3.8],
        ].map(([cx, cz], i) => (
          <RigidBody key={i} type="fixed" colliders={false} position={[cx, 0.45, cz]}>
            <CylinderCollider args={[2.6, 0.85]} position={[0, 2.6, 0]} />
            <primitive object={cloned.gateCols[i]} scale={1.1} />
          </RigidBody>
        ))}

        {/* Sacred Hydraulic Altar & Subtle Glowing Crystal Relic */}
        <primitive object={cloned.gateBasin} position={[0, 0.45, 0]} scale={1.5} />
        <group ref={gateRelicRef} position={[0, 2.6, 0]}>
          <primitive object={cloned.gateRelic} scale={1.5} />
          <mesh>
            <octahedronGeometry args={[0.55, 0]} />
            <meshStandardMaterial
              color={gateRestored ? '#34d399' : '#22d3ee'}
              emissive={gateRestored ? '#10b981' : '#0891b2'}
              emissiveIntensity={gateRestored ? 1.8 : 1.0}
              roughness={0.2}
              metalness={0.5}
            />
          </mesh>
        </group>
      </group>

      {/* ================================================================= */}
      {/* 3. THE WHISPERING AQUEDUCT (Monumental 5-Arch Ravine Span)        */}
      {/* ================================================================= */}
      <group position={[AQUEDUCT_POS_3D.x, aqY, AQUEDUCT_POS_3D.z]} name="ruin-whispering-aqueduct">
        {/* Massive Overgrown Montaigle Tower Ruin */}
        {cloned.montaigle1 && (
          <RigidBody type="fixed" colliders={false} position={[7.5, -0.5, -5.0]} rotation={[0, -0.5, 0]}>
            <CuboidCollider args={[3.8, 5.5, 3.2]} position={[0, 5.5, 0]} />
            <primitive object={cloned.montaigle1} scale={0.7} />
          </RigidBody>
        )}

        {/* Sequential 5-Arch Stone Aqueduct Span Crossing the Ravine */}
        {[-12, -6, 0, 6, 12].map((offsetZ, idx) => (
          <RigidBody key={idx} type="fixed" colliders={false} position={[0, 0, offsetZ]} rotation={[0, Math.PI / 2, 0]}>
            <CuboidCollider args={[1.0, 2.6, 0.9]} position={[-2.2, 2.6, 0]} />
            <CuboidCollider args={[1.0, 2.6, 0.9]} position={[2.2, 2.6, 0]} />
            <primitive object={cloned.aqArches[idx]} scale={[1.45, 1.35, 1.4]} />
          </RigidBody>
        ))}

        {/* Moss-Covered Supporting Pillars flanking the Aqueduct */}
        {[
          [-3.4, -9],
          [3.4, -9],
          [-3.4, 9],
          [3.4, 9],
        ].map(([px, pz], idx) => (
          <primitive
            key={idx}
            object={cloned.aqColumns[idx]}
            position={[px, 0, pz]}
            scale={1.35}
          />
        ))}

        {/* Elevated Aqueduct Flume Trough Deck & Side Parapets */}
        <mesh position={[0, 3.65, 0]} castShadow receiveShadow material={weatheredWallMat}>
          <boxGeometry args={[3.4, 0.5, 29.0]} />
        </mesh>
        <mesh position={[-1.45, 4.1, 0]} castShadow receiveShadow material={mossyStoneMat}>
          <boxGeometry args={[0.45, 0.55, 29.0]} />
        </mesh>
        <mesh position={[1.45, 4.1, 0]} castShadow receiveShadow material={mossyStoneMat}>
          <boxGeometry args={[0.45, 0.55, 29.0]} />
        </mesh>

        {/* Collapsed Northern Section Debris */}
        <group position={[0.4, -0.45, -15.8]} rotation={[0.18, 0.42, -0.14]}>
          <mesh castShadow receiveShadow material={mossyStoneMat}>
            <boxGeometry args={[2.8, 0.85, 2.6]} />
          </mesh>
        </group>

        {/* Walkable Stone Stairs Approaching Aqueduct Maintenance Terrace */}
        <RigidBody type="fixed" colliders={false} position={[-3.2, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
          <CuboidCollider args={[1.6, 0.65, 1.2]} position={[0, 0.6, 0]} />
          <primitive object={cloned.aqStairs} scale={1.45} />
        </RigidBody>

        {/* Hidden Maintenance Passage Alcove & Lanterns */}
        <group position={[4.2, 0.1, 2.4]} rotation={[0, -0.35, 0]} name="aqueduct-maintenance-passage">
          <primitive object={cloned.aqLanterns[0]} position={[-1.1, 0.2, 1.2]} scale={1.1} />
          <primitive object={cloned.aqLanterns[1]} position={[1.1, 0.2, -1.2]} scale={1.1} />
        </group>

        {/* Sealed Future Hydraulic Chamber Entrance (Preserved Locked Until Chapter 2) */}
        <RigidBody
          type="fixed"
          colliders={false}
          position={[5.6, 0, -4.6]}
          rotation={[0, -Math.PI / 4, 0]}
          name="future-hydraulic-chamber-portal"
        >
          <CuboidCollider args={[2.2, 1.9, 0.6]} position={[0, 1.9, 0]} />
          <primitive object={cloned.aqChamberDoor} scale={[1.6, 1.5, 1.3]} />
          <mesh position={[0, 1.5, 0.45]}>
            <planeGeometry args={[1.5, 2.2]} />
            <meshStandardMaterial color="#0b1f22" emissive="#0284c7" emissiveIntensity={0.45} roughness={0.85} />
          </mesh>
        </RigidBody>

        {/* Two Archaeological Inscription Stelae */}
        {[
          { pos: [-4.8, 1.1, 4.2] as [number, number, number], rotY: 0.45 },
          { pos: [2.8, 1.1, 8.6] as [number, number, number], rotY: -0.55 },
        ].map((stela, idx) => (
          <group key={idx} position={stela.pos} rotation={[0, stela.rotY, 0]}>
            <mesh castShadow receiveShadow material={weatheredWallMat}>
              <boxGeometry args={[0.85, 1.75, 0.26]} />
            </mesh>
            <mesh position={[0, 0.05, 0.14]}>
              <planeGeometry args={[0.62, 1.28]} />
              <meshStandardMaterial color="#042f2e" emissive="#22d3ee" emissiveIntensity={0.95} />
            </mesh>
          </group>
        ))}

        {/* Aqueduct Control Relic */}
        <group ref={aqRelicRef} position={[0, 2.9, 1.2]}>
          <mesh>
            <octahedronGeometry args={[0.55, 0]} />
            <meshStandardMaterial
              color={aqueductRestored ? '#34d399' : '#38bdf8'}
              emissive={aqueductRestored ? '#10b981' : '#0284c7'}
              emissiveIntensity={aqueductRestored ? 1.9 : 1.0}
            />
          </mesh>
        </group>
      </group>

      {/* ================================================================= */}
      {/* 4. THE SILENT RESERVOIR (Subterranean Vault & Colonade)           */}
      {/* ================================================================= */}
      <group position={[RESERVOIR_POS_3D.x, resY, RESERVOIR_POS_3D.z]} name="ruin-silent-reservoir">
        {cloned.montaigle3 && (
          <RigidBody type="fixed" colliders={false} position={[-7.5, -0.5, 5.5]} rotation={[0, 0.85, 0]}>
            <CuboidCollider args={[3.6, 4.5, 2.5]} position={[0, 4.5, 0]} />
            <primitive object={cloned.montaigle3} scale={0.72} />
          </RigidBody>
        )}

        {/* Concentric Stone Retaining Cistern Ring */}
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[0.6, 9.2]} position={[0, 0.1, 0]} />
          <mesh position={[0, 0.45, 0]} receiveShadow castShadow material={weatheredWallMat}>
            <torusGeometry args={[8.8, 0.65, 10, 32]} />
          </mesh>
        </RigidBody>

        {/* Ring of 6 Ancient Stone Pillars Surrounding the Vault */}
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const ang = (i / 6) * Math.PI * 2
          const px = Math.cos(ang) * 7.8
          const pz = Math.sin(ang) * 7.8
          return (
            <RigidBody key={i} type="fixed" colliders={false} position={[px, 0.35, pz]}>
              <CylinderCollider args={[2.5, 0.75]} position={[0, 2.5, 0]} />
              <primitive object={cloned.resCols[i]} scale={1.05} />
            </RigidBody>
          )
        })}

        {/* Central Reservoir Pressure Pedestal */}
        <primitive object={cloned.resBasin} position={[0, 0.35, 0]} scale={1.65} />

        {/* Stage 4B Monumental Silent Reservoir Entrance Portal, Grand Staircase & Dormant Vault Door */}
        <RigidBody type="fixed" colliders={false} position={[0, 0, -10.5]}>
          <CuboidCollider args={[1.0, 2.6, 0.9]} position={[-2.2, 2.6, 0]} />
          <CuboidCollider args={[1.0, 2.6, 0.9]} position={[2.2, 2.6, 0]} />
          <primitive object={cloned.resPortalArch} scale={[1.6, 1.5, 1.5]} />
        </RigidBody>
        <RigidBody type="fixed" colliders={false} position={[0, -0.1, -13.2]}>
          <CuboidCollider args={[1.8, 0.55, 1.3]} position={[0, 0.5, 0]} />
          <primitive object={cloned.resStairs} scale={[1.6, 1.3, 1.4]} />
        </RigidBody>
        <RigidBody
          type="fixed"
          colliders={false}
          position={[0, 0, 10.6]}
          name="silent-reservoir-chamber-door"
        >
          <CuboidCollider args={[2.3, 2.0, 0.6]} position={[0, 2.0, 0]} />
          <primitive object={cloned.resChamberDoor} scale={[1.7, 1.6, 1.3]} />
          <mesh position={[0, 1.6, -0.45]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[1.55, 2.3]} />
            <meshStandardMaterial color="#07191c" emissive="#0284c7" emissiveIntensity={0.48} roughness={0.85} />
          </mesh>
        </RigidBody>
        {[
          { pos: [-5.4, 1.1, -9.2] as [number, number, number], rotY: 0.35 },
          { pos: [5.4, 1.1, -9.2] as [number, number, number], rotY: -0.35 },
        ].map((stela, idx) => (
          <group key={idx} position={stela.pos} rotation={[0, stela.rotY, 0]}>
            <mesh castShadow receiveShadow material={weatheredWallMat}>
              <boxGeometry args={[0.85, 1.75, 0.26]} />
            </mesh>
            <mesh position={[0, 0.05, 0.14]}>
              <planeGeometry args={[0.62, 1.28]} />
              <meshStandardMaterial color="#042f2e" emissive="#38bdf8" emissiveIntensity={0.95} />
            </mesh>
          </group>
        ))}

        <group ref={resRelicRef} position={[0, 2.7, 0]}>
          <mesh>
            <icosahedronGeometry args={[0.65, 0]} />
            <meshStandardMaterial
              color={reservoirRestored ? '#34d399' : '#00f2fe'}
              emissive={reservoirRestored ? '#10b981' : '#0284c7'}
              emissiveIntensity={reservoirRestored ? 2.0 : 1.1}
            />
          </mesh>
        </group>
      </group>

      {/* ================================================================= */}
      {/* 5. HIDDEN CAVE & UNDERGROUND ENTRANCE (Atmospheric Cliffside)     */}
      {/* ================================================================= */}
      <group position={[HIDDEN_CAVE_POS_3D.x, caveY, HIDDEN_CAVE_POS_3D.z]} rotation={[0, 0.85, 0]} name="hidden-cave">
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.9, 2.2, 1.4]} position={[-1.8, 2.0, 0]} />
          <CuboidCollider args={[0.9, 2.2, 1.4]} position={[1.8, 2.0, 0]} />
          <primitive object={cloned.caveEntrance} scale={[1.8, 1.25, 1.6]} />
        </RigidBody>
        {/* Dark underground portal interior */}
        <mesh position={[0, 1.8, -0.8]}>
          <boxGeometry args={[2.8, 3.4, 1.6]} />
          <meshStandardMaterial color="#030607" roughness={1} />
        </mesh>
        {/* Mystical cave entrance crystal glow */}
        <primitive object={cloned.caveRelic} position={[1.4, 0.6, 1.2]} scale={1.1} />
      </group>

      {/* ================================================================= */}
      {/* 6. DROWNED VALLEY OVERLOOK (Stage 2 Panoramic Ruin & Viewpoint)   */}
      {/* ================================================================= */}
      <group
        position={[DROWNED_OVERLOOK_POS_3D.x, overlookY, DROWNED_OVERLOOK_POS_3D.z]}
        rotation={[0, -0.35, 0]}
        name="drowned-valley-overlook"
      >
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[0.35, 6.8]} position={[0, 0.15, 0]} />
          <mesh position={[0, 0.15, 0]} receiveShadow material={mossyStoneMat}>
            <cylinderGeometry args={[6.6, 7.0, 0.45, 12]} />
          </mesh>
        </RigidBody>
        {/* Weathered Aqualith Lookout Arch framing the Waterfall */}
        <RigidBody type="fixed" colliders={false} position={[3.2, 0.3, 0]} rotation={[0, Math.PI / 2, 0]}>
          <CuboidCollider args={[0.8, 2.8, 0.7]} position={[-1.8, 2.8, 0]} />
          <CuboidCollider args={[0.8, 2.8, 0.7]} position={[1.8, 2.8, 0]} />
          <primitive object={cloned.aqArches[2]} scale={1.35} />
        </RigidBody>
        {/* Surveyor Lantern Post & Glowing Viewpoint Stela */}
        <group position={[-1.8, 0.35, -2.8]}>
          <mesh position={[0, 0.9, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.09, 1.8, 6]} />
            <meshStandardMaterial color="#3b2616" roughness={0.9} />
          </mesh>
        </group>
        <group position={[1.2, 1.15, -3.4]} rotation={[0, -0.4, 0]}>
          <mesh castShadow receiveShadow material={weatheredWallMat}>
            <boxGeometry args={[0.9, 1.8, 0.28]} />
          </mesh>
          <mesh position={[0, 0, 0.15]}>
            <planeGeometry args={[0.68, 1.35]} />
            <meshStandardMaterial
              color="#042f2e"
              emissive="#22d3ee"
              emissiveIntensity={1.1}
              roughness={0.3}
            />
          </mesh>
        </group>
      </group>

      {/* ================================================================= */}
      {/* 7. HIDDEN WATERFALL CAVE (Accessible Grotto & Relic Fragment)     */}
      {/* ================================================================= */}
      <group
        position={[WATERFALL_CAVE_POS_3D.x, wfCaveY, WATERFALL_CAVE_POS_3D.z]}
        rotation={[0, -0.95, 0]}
        name="drowned-waterfall-cave"
      >
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.9, 2.3, 1.5]} position={[-2.0, 2.1, 0]} />
          <CuboidCollider args={[0.9, 2.3, 1.5]} position={[2.0, 2.1, 0]} />
          <CuboidCollider args={[2.8, 0.6, 1.5]} position={[0, 4.0, 0]} />
          <primitive object={cloned.caveEntrance} scale={[1.9, 1.35, 1.7]} />
        </RigidBody>
        {/* Natural Rock Grotto Mound & Walkable Recessed Cave Chamber */}
        <mesh position={[-1.4, 1.8, -2.5]} scale={[1.8, 2.2, 2.4]} castShadow receiveShadow material={mossyStoneMat}>
          <dodecahedronGeometry args={[1.45, 1]} />
        </mesh>
        <mesh position={[1.4, 1.8, -2.5]} scale={[1.8, 2.2, 2.4]} castShadow receiveShadow material={mossyStoneMat}>
          <dodecahedronGeometry args={[1.45, 1]} />
        </mesh>
        <mesh position={[0, 3.4, -2.6]} scale={[2.6, 1.3, 2.5]} castShadow receiveShadow material={mossyStoneMat}>
          <dodecahedronGeometry args={[1.4, 1]} />
        </mesh>
        <mesh position={[0, 2.0, -2.2]}>
          <boxGeometry args={[3.4, 3.8, 4.4]} />
          <meshStandardMaterial color="#070d12" roughness={1} side={THREE.BackSide} />
        </mesh>
        <primitive object={cloned.caveRelic} position={[0.4, 0.7, -2.2]} scale={1.15} />
      </group>

      {/* ================================================================= */}
      {/* 8. DROWNED VALLEY STONE BRIDGE (Walkable Outlet Crossing)         */}
      {/* ================================================================= */}
      <group
        position={[DROWNED_BRIDGE_POS_3D.x, bridgeY - 0.15, DROWNED_BRIDGE_POS_3D.z]}
        rotation={[0, 0.72, 0]}
        name="drowned-valley-bridge"
      >
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[3.2, 0.25, 1.6]} position={[0, 0.12, 0]} />
          <primitive object={cloned.bridgeCenter} scale={[1.85, 0.9, 2.3]} />
        </RigidBody>
      </group>

      {/* ================================================================= */}
      {/* 9. FLOODED AQUALITH SETTLEMENT (Submerged Plazas & Arches)        */}
      {/* ================================================================= */}
      <group
        position={[FLOODED_SETTLEMENT_POS_3D.x, floodedY, FLOODED_SETTLEMENT_POS_3D.z]}
        name="drowned-flooded-settlement"
      >
        {/* Partially Submerged Central Stone Plaza */}
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[0.35, 7.2]} position={[0, 0.25, 0]} />
          <mesh position={[0, 0.25, 0]} receiveShadow material={mossyStoneMat}>
            <cylinderGeometry args={[7.0, 7.4, 0.5, 12]} />
          </mesh>
        </RigidBody>
        {/* Weathered Archway & Broken Settlement Walls */}
        <RigidBody type="fixed" colliders={false} position={[0, 0.45, -4.5]}>
          <CuboidCollider args={[1.0, 3.0, 0.8]} position={[-2.0, 3.0, 0]} />
          <CuboidCollider args={[1.0, 3.0, 0.8]} position={[2.0, 3.0, 0]} />
          <primitive object={cloned.aqArches[0]} scale={1.5} />
        </RigidBody>
        <RigidBody type="fixed" colliders={false} position={[-6.2, 0.2, 2.5]} rotation={[0, 0.55, 0]}>
          <CuboidCollider args={[2.2, 1.6, 0.45]} position={[0, 1.4, 0]} />
          <primitive object={cloned.templeEntranceWallL} scale={[1.5, 1.5, 1.2]} />
        </RigidBody>
        <RigidBody type="fixed" colliders={false} position={[6.4, 0.2, -1.5]} rotation={[0, -0.45, 0]}>
          <CuboidCollider args={[2.2, 1.6, 0.45]} position={[0, 1.4, 0]} />
          <primitive object={cloned.templeEntranceWallR} scale={[1.5, 1.5, 1.2]} />
        </RigidBody>
        {/* Abandoned Hydraulic Basin & Archaeological Stela */}
        <primitive object={cloned.gateBasin} position={[0, 0.5, 0]} scale={1.45} />
        <group position={[3.6, 1.2, 3.2]} rotation={[0, -0.6, 0]}>
          <mesh castShadow receiveShadow material={weatheredWallMat}>
            <boxGeometry args={[0.9, 1.8, 0.28]} />
          </mesh>
          <mesh position={[0, 0, 0.15]}>
            <planeGeometry args={[0.68, 1.35]} />
            <meshStandardMaterial color="#042f2e" emissive="#10b981" emissiveIntensity={1.0} />
          </mesh>
        </group>
      </group>

      {/* ================================================================= */}
      {/* 10. DROWNED VALLEY PANORAMA CLIFF (Eastern Ridge Viewpoint)       */}
      {/* ================================================================= */}
      <group
        position={[DROWNED_PANORAMA_POS_3D.x, panoramaY, DROWNED_PANORAMA_POS_3D.z]}
        rotation={[0, -1.8, 0]}
        name="drowned-valley-panorama"
      >
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[0.35, 5.8]} position={[0, 0.15, 0]} />
          <mesh position={[0, 0.15, 0]} receiveShadow material={mossyStoneMat}>
            <cylinderGeometry args={[5.6, 6.0, 0.45, 10]} />
          </mesh>
        </RigidBody>
        <primitive object={cloned.gateCols[1]} position={[-3.2, 0.35, -2.5]} scale={1.1} />
      </group>

      {/* ================================================================= */}
      {/* 11. GIANT ROOT TUNNEL (Shadow Thicket Natural Archway)            */}
      {/* ================================================================= */}
      <group
        position={[GIANT_ROOT_TUNNEL_POS_3D.x, rootTunnelY, GIANT_ROOT_TUNNEL_POS_3D.z]}
        rotation={[0, 1.25, 0]}
        name="shadow-giant-root-tunnel"
      >
        {/* Overarching Fallen Ancient Trunks & Tangled Root Pillars (aligned along trail) */}
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.7, 2.2, 5.0]} position={[-4.8, 2.0, 0]} />
          <CuboidCollider args={[0.7, 2.2, 5.0]} position={[4.8, 2.0, 0]} />
          <primitive object={cloned.rootTunnelLogs[0]} position={[-4.0, 1.8, -1.6]} rotation={[0.1, 0.15, -0.52]} scale={1.15} />
          <primitive object={cloned.rootTunnelLogs[1]} position={[4.0, 1.8, 1.6]} rotation={[-0.1, -0.15, 0.52]} scale={1.15} />
          <primitive object={cloned.rootTunnelLogs[2]} position={[-1.4, 4.1, 0.6]} rotation={[0.08, 0.25, 1.48]} scale={1.25} />
          <primitive object={cloned.rootTunnelLogs[3]} position={[1.4, 4.3, -1.0]} rotation={[-0.08, -0.2, -1.48]} scale={1.2} />
        </RigidBody>
      </group>

      {/* ================================================================= */}
      {/* 12. ANCIENT AQUEDUCT OVERLOOK (Shadow Thicket Vantage Terrace)    */}
      {/* ================================================================= */}
      <group
        position={[AQUEDUCT_OVERLOOK_POS_3D.x, aqOverlookY, AQUEDUCT_OVERLOOK_POS_3D.z]}
        rotation={[0, 2.35, 0]}
        name="shadow-aqueduct-overlook"
      >
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[0.18, 4.8]} position={[0, -0.18, 0]} />
          <mesh position={[0, -0.02, 0]} receiveShadow material={mossyStoneMat}>
            <cylinderGeometry args={[4.6, 5.0, 0.25, 10]} />
          </mesh>
        </RigidBody>
        <primitive object={cloned.aqueductOverlookCol} position={[2.6, 0.35, -1.8]} scale={1.15} />
      </group>

      {/* ================================================================= */}
      {/* 13. HIDDEN FOREST CAVE (Shadow Thicket Spring Grotto)             */}
      {/* ================================================================= */}
      <group
        position={[SHADOW_CAVE_POS_3D.x, shadowCaveY, SHADOW_CAVE_POS_3D.z]}
        rotation={[0, -2.1, 0]}
        name="shadow-hidden-forest-cave"
      >
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.9, 2.3, 1.5]} position={[-2.0, 2.1, 0]} />
          <CuboidCollider args={[0.9, 2.3, 1.5]} position={[2.0, 2.1, 0]} />
          <CuboidCollider args={[2.8, 0.6, 1.5]} position={[0, 4.0, 0]} />
          <primitive object={cloned.shadowCaveArch} scale={[1.9, 1.35, 1.7]} />
        </RigidBody>
        <mesh position={[-1.4, 1.8, -2.5]} scale={[1.8, 2.2, 2.4]} castShadow receiveShadow material={mossyStoneMat}>
          <dodecahedronGeometry args={[1.45, 1]} />
        </mesh>
        <mesh position={[1.4, 1.8, -2.5]} scale={[1.8, 2.2, 2.4]} castShadow receiveShadow material={mossyStoneMat}>
          <dodecahedronGeometry args={[1.45, 1]} />
        </mesh>
        <mesh position={[0, 3.4, -2.6]} scale={[2.6, 1.3, 2.5]} castShadow receiveShadow material={mossyStoneMat}>
          <dodecahedronGeometry args={[1.4, 1]} />
        </mesh>
        <mesh position={[0, 2.0, -2.2]}>
          <boxGeometry args={[3.4, 3.8, 4.4]} />
          <meshStandardMaterial color="#070d12" roughness={1} side={THREE.BackSide} />
        </mesh>
        <primitive object={cloned.shadowCaveLantern} position={[-2.5, 0.2, 1.4]} scale={1.15} />
        <primitive object={cloned.shadowCaveBasin} position={[0, 0.35, -1.8]} scale={1.1} />
      </group>

      {/* ================================================================= */}
      {/* 14. STAGE 4B — GATEWAY OF ANCIENTS (Northern City Entrance)       */}
      {/* ================================================================= */}
      <group
        position={[GATEWAY_ANCIENTS_POS_3D.x, gatewayY, GATEWAY_ANCIENTS_POS_3D.z]}
        name="forgotten-gateway-of-ancients"
      >
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[1.0, 2.8, 1.0]} position={[-2.6, 2.8, 0]} />
          <CuboidCollider args={[1.0, 2.8, 1.0]} position={[2.6, 2.8, 0]} />
          <primitive object={cloned.gatewayArches[0]} position={[0, 0, -1.2]} scale={[1.8, 1.65, 1.55]} />
          <primitive object={cloned.gatewayArches[1]} position={[0, 0, 2.2]} scale={[1.65, 1.5, 1.45]} />
        </RigidBody>
        {/* Flanking Carved Guardian Pillars & Weathered Statues */}
        {[
          [-5.2, -1.5],
          [5.2, -1.5],
          [-5.6, 2.8],
          [5.6, 2.8],
        ].map(([gx, gz], idx) => (
          <RigidBody key={idx} type="fixed" colliders={false} position={[gx, 0, gz]}>
            <CylinderCollider args={[2.6, 0.85]} position={[0, 2.6, 0]} />
            <primitive object={cloned.gatewayCols[idx]} scale={1.25} />
          </RigidBody>
        ))}
        <RigidBody type="fixed" colliders={false} position={[0, -0.05, -4.6]}>
          <CuboidCollider args={[2.2, 0.4, 1.4]} position={[0, 0.35, 0]} />
          <primitive object={cloned.gatewayStairs} scale={[1.8, 1.15, 1.4]} />
        </RigidBody>
        <primitive object={cloned.gatewayLanterns[0]} position={[-3.4, 0.2, -3.2]} scale={1.2} />
        <primitive object={cloned.gatewayLanterns[1]} position={[3.4, 0.2, -3.2]} scale={1.2} />
      </group>

      {/* ================================================================= */}
      {/* 15. STAGE 4B — FORGOTTEN STREETS (Avenue, Houses & Courtyards)    */}
      {/* ================================================================= */}
      <group
        position={[FORGOTTEN_STREETS_POS_3D.x, streetsY, FORGOTTEN_STREETS_POS_3D.z]}
        name="forgotten-streets-avenue"
      >
        {/* Paved Stone Avenue */}
        <mesh position={[0, 0.04, 0]} receiveShadow material={mossyStoneMat}>
          <boxGeometry args={[6.8, 0.14, 18.0]} />
        </mesh>
        {/* Flanking Abandoned Stone Houses & Explorable Courtyard Walls */}
        <RigidBody type="fixed" colliders={false} position={[-6.8, 0, -3.5]} rotation={[0, Math.PI / 2, 0]}>
          <CuboidCollider args={[2.4, 1.8, 0.55]} position={[0, 1.8, 0]} />
          <primitive object={cloned.streetWalls[0]} scale={[1.65, 1.6, 1.3]} />
        </RigidBody>
        <RigidBody type="fixed" colliders={false} position={[-9.5, 0, -6.2]}>
          <CuboidCollider args={[2.4, 1.8, 0.55]} position={[0, 1.8, 0]} />
          <primitive object={cloned.streetWalls[1]} scale={[1.65, 1.6, 1.3]} />
        </RigidBody>
        <RigidBody type="fixed" colliders={false} position={[6.8, 0, -2.8]} rotation={[0, Math.PI / 2, 0]}>
          <CuboidCollider args={[2.4, 1.8, 0.55]} position={[0, 1.8, 0]} />
          <primitive object={cloned.streetWalls[2]} scale={[1.65, 1.6, 1.3]} />
        </RigidBody>
        <RigidBody type="fixed" colliders={false} position={[9.5, 0, 0.8]}>
          <CuboidCollider args={[2.4, 1.8, 0.55]} position={[0, 1.8, 0]} />
          <primitive object={cloned.streetWalls[3]} scale={[1.65, 1.6, 1.3]} />
        </RigidBody>
        <RigidBody type="fixed" colliders={false} position={[-7.2, 0, 4.5]} rotation={[0, 0.35, 0]}>
          <CuboidCollider args={[2.2, 1.6, 0.5]} position={[0, 1.6, 0]} />
          <primitive object={cloned.streetWalls[4]} scale={[1.45, 1.4, 1.2]} />
        </RigidBody>
        <RigidBody type="fixed" colliders={false} position={[7.2, 0, 5.2]} rotation={[0, -0.35, 0]}>
          <CuboidCollider args={[2.2, 1.6, 0.5]} position={[0, 1.6, 0]} />
          <primitive object={cloned.streetWalls[5]} scale={[1.45, 1.4, 1.2]} />
        </RigidBody>
        {[
          [-4.2, -5.5],
          [4.2, -5.5],
          [-4.2, 3.8],
          [4.2, 3.8],
        ].map(([cx, cz], idx) => (
          <primitive key={idx} object={cloned.streetCols[idx]} position={[cx, 0, cz]} scale={1.15} />
        ))}
        <primitive object={cloned.streetStairs} position={[-5.2, 0, 1.2]} rotation={[0, Math.PI / 2, 0]} scale={1.25} />
        {/* Historical Street Inscription Stela */}
        <group position={[4.6, 1.0, 0]} rotation={[0, -0.7, 0]}>
          <mesh castShadow receiveShadow material={weatheredWallMat}>
            <boxGeometry args={[0.8, 1.65, 0.24]} />
          </mesh>
          <mesh position={[0, 0.05, 0.13]}>
            <planeGeometry args={[0.58, 1.2]} />
            <meshStandardMaterial color="#042f2e" emissive="#fbbf24" emissiveIntensity={0.85} />
          </mesh>
        </group>
      </group>

      {/* ================================================================= */}
      {/* 16. STAGE 4B — HALL OF ANCIENT GUARDIANS (Ceremonial Courtyard)   */}
      {/* ================================================================= */}
      <group
        position={[GUARDIANS_HALL_POS_3D.x, guardiansY, GUARDIANS_HALL_POS_3D.z]}
        name="forgotten-hall-of-guardians"
      >
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[0.22, 10.2]} position={[0, -0.06, 0]} />
          <mesh position={[0, 0.04, 0]} receiveShadow material={mossyStoneMat}>
            <cylinderGeometry args={[9.8, 10.4, 0.3, 16]} />
          </mesh>
        </RigidBody>
        {/* 4 Monumental Guardian Monoliths + 2 Fallen Pillars */}
        {[
          [-6.2, -6.2],
          [6.2, -6.2],
          [-6.2, 6.2],
          [6.2, 6.2],
        ].map(([gx, gz], idx) => (
          <RigidBody key={idx} type="fixed" colliders={false} position={[gx, 0.15, gz]}>
            <CylinderCollider args={[3.2, 1.1]} position={[0, 3.2, 0]} />
            <primitive object={cloned.guardianCols[idx]} scale={1.65} />
          </RigidBody>
        ))}
        <primitive object={cloned.guardianCols[4]} position={[-3.2, 0.55, 1.8]} rotation={[1.38, 0.4, 0.2]} scale={1.2} />
        <primitive object={cloned.guardianCols[5]} position={[3.6, 0.55, -2.2]} rotation={[-1.35, -0.3, 0.1]} scale={1.2} />
        {/* Ceremonial Guardian Record Stela */}
        <group position={[0, 1.2, -3.5]}>
          <mesh castShadow receiveShadow material={weatheredWallMat}>
            <boxGeometry args={[1.1, 2.1, 0.34]} />
          </mesh>
          <mesh position={[0, 0.1, 0.18]}>
            <planeGeometry args={[0.8, 1.55]} />
            <meshStandardMaterial color="#042f2e" emissive="#10b981" emissiveIntensity={1.0} />
          </mesh>
        </group>
      </group>

      {/* ================================================================= */}
      {/* 17. STAGE 4B — TEMPLE OF CURRENTS (Hydraulic Courtyard & Bridge)  */}
      {/* ================================================================= */}
      <group
        position={[TEMPLE_CURRENTS_POS_3D.x, currentsY, TEMPLE_CURRENTS_POS_3D.z]}
        name="forgotten-temple-of-currents"
      >
        <RigidBody type="fixed" colliders={false} position={[0, 0, -6.5]}>
          <CuboidCollider args={[1.0, 2.5, 0.9]} position={[-2.1, 2.5, 0]} />
          <CuboidCollider args={[1.0, 2.5, 0.9]} position={[2.1, 2.5, 0]} />
          <primitive object={cloned.currentsArch} scale={[1.5, 1.4, 1.4]} />
        </RigidBody>
        {/* Walkable Stone Bridge Crossing the Temple Water Channel */}
        <RigidBody type="fixed" colliders={false} position={[0, -0.1, 0]} rotation={[0, Math.PI / 2, 0]}>
          <CuboidCollider args={[3.2, 0.25, 1.6]} position={[0, 0.12, 0]} />
          <primitive object={cloned.currentsBridge} scale={[1.8, 0.9, 2.2]} />
        </RigidBody>
        <primitive object={cloned.currentsBasin} position={[-4.5, 0.2, 2.8]} scale={1.35} />
        <primitive object={cloned.currentsCols[0]} position={[-5.2, 0, -3.5]} scale={1.15} />
        <primitive object={cloned.currentsCols[1]} position={[5.2, 0, -3.5]} scale={1.15} />
      </group>

      {/* ================================================================= */}
      {/* 18. STAGE 4B — LOST CITY OVERLOOK (Southern Ridge Vantage Point)  */}
      {/* ================================================================= */}
      <group
        position={[LOST_CITY_OVERLOOK_POS_3D.x, cityOverlookY, LOST_CITY_OVERLOOK_POS_3D.z]}
        name="forgotten-lost-city-overlook"
      >
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[0.25, 5.4]} position={[0, -0.08, 0]} />
          <mesh position={[0, 0.04, 0]} receiveShadow material={mossyStoneMat}>
            <cylinderGeometry args={[5.2, 5.6, 0.35, 12]} />
          </mesh>
        </RigidBody>
        <primitive object={cloned.overlookCols[0]} position={[-3.6, 0.15, 2.2]} scale={1.15} />
        <primitive object={cloned.overlookCols[1]} position={[3.6, 0.15, 2.2]} scale={1.1} />
      </group>

      {/* ================================================================= */}
      {/* 19. STAGE 4C — THE ASCENDING WILDS (Mountain Trailhead Cairn)     */}
      {/* ================================================================= */}
      <group
        position={[ASCENDING_WILDS_POS_3D.x, ascendingY, ASCENDING_WILDS_POS_3D.z]}
        name="cloudspire-ascending-wilds"
      >
        <primitive object={cloned.ascendingCol} position={[-3.8, 0, -2.2]} scale={1.1} />
        <primitive object={cloned.ascendingLantern} position={[-2.4, 0.1, -1.6]} scale={1.15} />
      </group>

      {/* ================================================================= */}
      {/* 20. STAGE 4C — BRIDGE OF WINDS (Stable Suspension Span)           */}
      {/* ================================================================= */}
      <group
        position={[BRIDGE_OF_WINDS_POS_3D.x, bridgeWindsBankY - 0.14, BRIDGE_OF_WINDS_POS_3D.z]}
        name="cloudspire-bridge-of-winds"
      >
        {/* Stable Walkable Bridge Collider (flush with bank) & Span-Only Safety Railings */}
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[10.5, 0.25, 2.8]} position={[0, -0.16, 0]} />
          <CuboidCollider args={[10.2, 1.8, 0.15]} position={[0, 1.6, -2.85]} />
          <CuboidCollider args={[10.2, 1.8, 0.15]} position={[0, 1.6, 2.85]} />
          <primitive object={cloned.bridgeWinds[0]} position={[-5.2, -0.42, 0]} rotation={[0, Math.PI / 2, 0]} scale={[2.0, 0.9, 2.0]} />
          <primitive object={cloned.bridgeWinds[1]} position={[0, -0.42, 0]} rotation={[0, Math.PI / 2, 0]} scale={[2.0, 0.9, 2.0]} />
          <primitive object={cloned.bridgeWinds[2]} position={[5.2, -0.42, 0]} rotation={[0, Math.PI / 2, 0]} scale={[2.0, 0.9, 2.0]} />
        </RigidBody>
        {/* Upright Stone Anchor Piers & Suspension Rope Posts */}
        {[
          [-8.6, -2.45],
          [-8.6, 2.45],
          [8.6, -2.45],
          [8.6, 2.45],
        ].map(([bx, bz], idx) => (
          <primitive key={idx} object={cloned.bridgeWindsPosts[idx]} position={[bx, -0.35, bz]} scale={0.62} />
        ))}
        {/* Suspension Rope Cables */}
        {[-2.1, 2.1].map((rz, idx) => (
          <mesh key={idx} position={[0, 1.15, rz]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.045, 0.045, 17.4, 6]} />
            <meshStandardMaterial color="#785a3c" roughness={0.92} />
          </mesh>
        ))}
      </group>

      {/* ================================================================= */}
      {/* 21. STAGE 4C — THE HOLLOW PEAK (Explorable Mountain Cave)         */}
      {/* ================================================================= */}
      <group
        position={[HOLLOW_PEAK_POS_3D.x, hollowPeakY, HOLLOW_PEAK_POS_3D.z]}
        rotation={[0, -0.35, 0]}
        name="cloudspire-hollow-peak"
      >
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.9, 2.3, 1.5]} position={[-2.0, 2.1, 0]} />
          <CuboidCollider args={[0.9, 2.3, 1.5]} position={[2.0, 2.1, 0]} />
          <CuboidCollider args={[2.8, 0.6, 1.5]} position={[0, 4.0, 0]} />
          <primitive object={cloned.hollowCaveArch} rotation={[0, Math.PI / 2, 0]} scale={[1.75, 1.4, 1.95]} />
        </RigidBody>
        <mesh position={[-3.2, 1.8, -2.5]} scale={[1.8, 2.2, 2.4]} castShadow receiveShadow material={mossyStoneMat}>
          <dodecahedronGeometry args={[1.45, 1]} />
        </mesh>
        <mesh position={[3.2, 1.8, -2.5]} scale={[1.8, 2.2, 2.4]} castShadow receiveShadow material={mossyStoneMat}>
          <dodecahedronGeometry args={[1.45, 1]} />
        </mesh>
        <mesh position={[0, 3.4, -2.6]} scale={[2.6, 1.3, 2.5]} castShadow receiveShadow material={mossyStoneMat}>
          <dodecahedronGeometry args={[1.4, 1]} />
        </mesh>
        <mesh position={[0, 2.0, -2.2]}>
          <boxGeometry args={[3.4, 3.8, 4.4]} />
          <meshStandardMaterial color="#070d12" roughness={1} side={THREE.BackSide} />
        </mesh>
        {/* Cave Inscription Stela & Lantern */}
        <group position={[0.2, 1.0, -2.6]} rotation={[0, 0.15, 0]}>
          <mesh castShadow receiveShadow material={weatheredWallMat}>
            <boxGeometry args={[0.8, 1.65, 0.24]} />
          </mesh>
          <mesh position={[0, 0.05, 0.13]}>
            <planeGeometry args={[0.58, 1.2]} />
            <meshStandardMaterial color="#042f2e" emissive="#38bdf8" emissiveIntensity={1.0} />
          </mesh>
        </group>
        <primitive object={cloned.hollowCaveLantern} position={[-2.4, 0.2, 1.5]} scale={1.15} />
      </group>

      {/* ================================================================= */}
      {/* 22. STAGE 4C — CELESTIAL OBSERVATORY (Summit Astronomical Ring)   */}
      {/* ================================================================= */}
      <group
        position={[CELESTIAL_OBSERVATORY_POS_3D.x, observatoryY, CELESTIAL_OBSERVATORY_POS_3D.z]}
        name="cloudspire-celestial-observatory"
      >
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[0.2, 9.6]} position={[0, -0.08, 0]} />
          <mesh position={[0, 0.04, 0]} receiveShadow material={mossyStoneMat}>
            <cylinderGeometry args={[9.4, 9.8, 0.3, 18]} />
          </mesh>
        </RigidBody>
        {[0, 1, 2, 3, 4, 5].map((i) => {
          const ang = (i / 6) * Math.PI * 2 + 0.25
          return (
            <RigidBody
              key={i}
              type="fixed"
              colliders={false}
              position={[Math.cos(ang) * 7.8, 0.15, Math.sin(ang) * 7.8]}
            >
              <CylinderCollider args={[2.5, 0.75]} position={[0, 2.5, 0]} />
              <primitive object={cloned.obsCols[i]} scale={1.15} />
            </RigidBody>
          )
        })}
        {/* Central Celestial Alignment Mechanism */}
        <primitive object={cloned.obsBasin} position={[0, 0.2, 0]} scale={1.5} />
        <mesh position={[0, 2.5, 0]} rotation={[0.45, 0.3, 0]}>
          <torusGeometry args={[1.45, 0.1, 8, 28]} />
          <meshStandardMaterial color="#d4a373" metalness={0.65} roughness={0.35} />
        </mesh>
        <mesh position={[0, 2.5, 0]} rotation={[-0.55, 0.8, 0.2]}>
          <torusGeometry args={[1.05, 0.08, 8, 24]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={0.85} />
        </mesh>
        <SurveyCabinet
          alignment={surveyAlignment}
          beam={surveyBeam}
          eligible={surveyEligible}
          chartVisible={surveyChartVisible}
          reducedMotion={reducedMotion}
          stoneMaterial={mossyStoneMat}
          playerPosRef={playerPosRef}
        />
      </group>

      {/* ================================================================= */}
      {/* 23. STAGE 4C — THE CROWN OF CLOUDSPIRE (Highest Summit Viewpoint) */}
      {/* ================================================================= */}
      <group
        position={[CROWN_OF_CLOUDSPIRE_POS_3D.x, crownY, CROWN_OF_CLOUDSPIRE_POS_3D.z]}
        name="cloudspire-crown-summit"
      >
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[0.2, 5.6]} position={[0, -0.08, 0]} />
          <mesh position={[0, 0.04, 0]} receiveShadow material={mossyStoneMat}>
            <cylinderGeometry args={[5.4, 5.8, 0.3, 12]} />
          </mesh>
        </RigidBody>
        <primitive object={cloned.crownCols[0]} position={[-3.8, 0.15, -1.8]} scale={1.2} />
        <primitive object={cloned.crownCols[1]} position={[3.8, 0.15, -1.8]} scale={1.15} />
        <primitive object={cloned.crownLantern} position={[0, 0.2, -3.2]} scale={1.25} />
      </group>

      {/* ================================================================= */}
      {/* 24. STAGE 4D — THE FORBIDDEN THRESHOLD (Abyssal Wilds Entrance)   */}
      {/* ================================================================= */}
      <group
        position={[FORBIDDEN_THRESHOLD_POS_3D.x, thresholdY, FORBIDDEN_THRESHOLD_POS_3D.z]}
        name="abyssal-forbidden-threshold"
      >
        <primitive object={cloned.thresholdArch} position={[0, 0, 0]} scale={[1.6, 1.55, 1.5]} />
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.9, 2.8, 0.9]} position={[-4.2, 2.6, 0]} />
          <CuboidCollider args={[0.9, 2.8, 0.9]} position={[4.2, 2.6, 0]} />
        </RigidBody>
        <primitive object={cloned.thresholdCols[0]} position={[-4.2, 0, 0]} scale={1.35} />
        <primitive object={cloned.thresholdCols[1]} position={[4.2, 0, 0]} scale={1.35} />
        <primitive object={cloned.thresholdLanterns[0]} position={[-3.2, 0.1, -2.8]} scale={1.1} />
        <primitive object={cloned.thresholdLanterns[1]} position={[3.2, 0.1, -2.8]} scale={1.1} />
      </group>

      {/* ================================================================= */}
      {/* 25. STAGE 4D — THE ETERNAL GROVE (Primeval Shrine Clearing)       */}
      {/* ================================================================= */}
      <group
        position={[ETERNAL_GROVE_POS_3D.x, groveY, ETERNAL_GROVE_POS_3D.z]}
        name="abyssal-eternal-grove"
      >
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[0.22, 4.4]} position={[0, -0.05, 0]} />
          <mesh position={[0, 0.06, 0]} receiveShadow material={mossyStoneMat}>
            <cylinderGeometry args={[4.2, 4.5, 0.28, 12]} />
          </mesh>
        </RigidBody>
        <primitive object={cloned.groveCols[0]} position={[-5.2, 0, -4.0]} scale={1.2} />
        <primitive object={cloned.groveCols[1]} position={[5.2, 0, -4.0]} scale={1.15} />
        <primitive object={cloned.groveCols[2]} position={[-5.0, 0, 4.4]} scale={1.1} />
        <primitive object={cloned.groveCols[3]} position={[5.0, 0, 4.4]} scale={1.2} />
        <primitive object={cloned.groveLanterns[0]} position={[-2.6, 0.15, -2.2]} scale={1.15} />
        <primitive object={cloned.groveLanterns[1]} position={[2.6, 0.15, -2.2]} scale={1.15} />
        <mesh position={[0, 1.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.1, 0.07, 8, 24]} />
          <meshStandardMaterial color="#10b981" emissive="#059669" emissiveIntensity={0.85} />
        </mesh>
      </group>

      {/* ================================================================= */}
      {/* 26. STAGE 4D — THE HOLLOW LABYRINTH (Concentric Stone Maze)       */}
      {/* ================================================================= */}
      <group
        position={[HOLLOW_LABYRINTH_POS_3D.x, labyrinthY, HOLLOW_LABYRINTH_POS_3D.z]}
        name="abyssal-hollow-labyrinth"
      >
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[0.2, 3.6]} position={[0, -0.06, 0]} />
          <CuboidCollider args={[3.2, 1.4, 0.65]} position={[-5.2, 1.2, -5.8]} />
          <CuboidCollider args={[3.2, 1.4, 0.65]} position={[5.2, 1.2, 5.8]} />
          <CuboidCollider args={[0.65, 1.4, 3.2]} position={[-6.8, 1.2, 4.2]} />
          <CuboidCollider args={[0.65, 1.4, 3.2]} position={[6.8, 1.2, -4.2]} />
        </RigidBody>
        <mesh position={[0, 0.05, 0]} receiveShadow material={mossyStoneMat}>
          <cylinderGeometry args={[3.4, 3.8, 0.25, 12]} />
        </mesh>
        <primitive object={cloned.labyrinthWalls[0]} position={[-5.2, 0, -5.8]} scale={[1.4, 1.2, 1.1]} />
        <primitive object={cloned.labyrinthWalls[1]} position={[5.2, 0, 5.8]} scale={[1.4, 1.2, 1.1]} />
        <primitive object={cloned.labyrinthWalls[2]} position={[-6.8, 0, 4.2]} rotation={[0, Math.PI / 2, 0]} scale={[1.4, 1.2, 1.1]} />
        <primitive object={cloned.labyrinthWalls[3]} position={[6.8, 0, -4.2]} rotation={[0, Math.PI / 2, 0]} scale={[1.4, 1.2, 1.1]} />
        <primitive object={cloned.labyrinthCols[0]} position={[-2.8, 0, -2.6]} scale={1.15} />
        <primitive object={cloned.labyrinthCols[1]} position={[2.8, 0, 2.6]} scale={1.15} />
      </group>

      {/* ================================================================= */}
      {/* 27. STAGE 4D — THE BLACKWATER BASIN (Sunken Lagoon Causeway)      */}
      {/* ================================================================= */}
      <group
        position={[BLACKWATER_BASIN_POS_3D.x, blackwaterY, BLACKWATER_BASIN_POS_3D.z]}
        name="abyssal-blackwater-basin"
      >
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[5.8, 0.25, 1.7]} position={[0, 0.65, 0]} />
          <mesh position={[0, 0.55, 0]} receiveShadow material={mossyStoneMat}>
            <boxGeometry args={[11.6, 0.45, 3.4]} />
          </mesh>
        </RigidBody>
        <primitive object={cloned.blackwaterBridge} position={[0, 0.72, 0]} scale={[1.2, 1.0, 1.2]} />
        <primitive object={cloned.blackwaterCols[0]} position={[-7.5, 0.2, -6.5]} scale={1.25} />
        <primitive object={cloned.blackwaterCols[1]} position={[7.5, 0.2, -6.5]} scale={1.15} />
        <primitive object={cloned.blackwaterCols[2]} position={[-6.8, 0.2, 6.8]} scale={1.2} />
        <primitive object={cloned.blackwaterCols[3]} position={[6.8, 0.2, 6.8]} scale={1.3} />
      </group>

      {/* ================================================================= */}
      {/* 28. STAGE 4D — THE MONOLITH OF ECHOES (Basalt Resonance Spire)    */}
      {/* ================================================================= */}
      <group
        position={[MONOLITH_ECHOES_POS_3D.x, monolithY, MONOLITH_ECHOES_POS_3D.z]}
        name="abyssal-monolith-echoes"
      >
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[0.25, 5.2]} position={[0, -0.05, 0]} />
          <CuboidCollider args={[1.35, 5.5, 1.35]} position={[0, 5.5, 0]} />
          <mesh position={[0, 0.08, 0]} receiveShadow material={mossyStoneMat}>
            <cylinderGeometry args={[5.0, 5.4, 0.35, 10]} />
          </mesh>
          <mesh position={[0, 5.4, 0]} castShadow receiveShadow material={mossyStoneMat}>
            <boxGeometry args={[2.5, 10.6, 2.5]} />
          </mesh>
        </RigidBody>
        <mesh position={[0, 5.6, 0]}>
          <torusGeometry args={[1.95, 0.1, 8, 28]} />
          <meshStandardMaterial color="#22d3ee" emissive="#06b6d4" emissiveIntensity={1.1} />
        </mesh>
        <mesh position={[0, 8.2, 0]}>
          <torusGeometry args={[1.45, 0.08, 8, 24]} />
          <meshStandardMaterial color="#38bdf8" emissive="#0284c7" emissiveIntensity={1.0} />
        </mesh>
        <primitive object={cloned.monolithCols[0]} position={[-4.2, 0.15, -3.2]} scale={1.1} />
        <primitive object={cloned.monolithCols[1]} position={[4.2, 0.15, -3.2]} scale={1.1} />
        <primitive object={cloned.monolithCols[2]} position={[-4.2, 0.15, 3.2]} scale={1.1} />
        <primitive object={cloned.monolithCols[3]} position={[4.2, 0.15, 3.2]} scale={1.1} />
      </group>

      {/* ================================================================= */}
      {/* 29. STAGE 4D — THE FORGOTTEN CATACOMBS (Southeastern Vault)      */}
      {/* ================================================================= */}
      <group
        position={[FORGOTTEN_CATACOMBS_POS_3D.x, catacombsY, FORGOTTEN_CATACOMBS_POS_3D.z]}
        name="abyssal-forgotten-catacombs"
      >
        <primitive
          object={cloned.catacombArch}
          position={[0, 0, 2.5]}
          rotation={[0, Math.PI, 0]}
          scale={[1.45, 1.4, 1.45]}
        />
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[1.1, 2.4, 1.1]} position={[-3.2, 2.2, 1.2]} />
          <CuboidCollider args={[1.1, 2.4, 1.1]} position={[3.2, 2.2, 1.2]} />
        </RigidBody>
        <primitive object={cloned.catacombCols[0]} position={[-3.2, 0, 1.2]} scale={1.25} />
        <primitive object={cloned.catacombCols[1]} position={[3.2, 0, 1.2]} scale={1.25} />
        <primitive object={cloned.catacombLanterns[0]} position={[-2.2, 0.1, -1.6]} scale={1.15} />
        <primitive object={cloned.catacombLanterns[1]} position={[2.2, 0.1, -1.6]} scale={1.15} />
      </group>

      {/* ================================================================= */}
      {/* 30. STAGE 4D — THE LAST SANCTUARY EXTERIOR (Southern Citadel)     */}
      {/* ================================================================= */}
      <group
        position={[LAST_SANCTUARY_POS_3D.x, sanctuaryY, LAST_SANCTUARY_POS_3D.z]}
        name="abyssal-last-sanctuary"
      >
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[0.28, 7.6]} position={[0, -0.05, 0]} />
          <CuboidCollider args={[5.8, 3.6, 1.4]} position={[0, 3.6, 5.2]} />
          <mesh position={[0, 0.1, 0]} receiveShadow material={mossyStoneMat}>
            <cylinderGeometry args={[7.4, 8.0, 0.4, 14]} />
          </mesh>
          <mesh position={[0, 3.6, 5.2]} castShadow receiveShadow material={mossyStoneMat}>
            <boxGeometry args={[11.6, 7.2, 2.6]} />
          </mesh>
        </RigidBody>
        <primitive object={cloned.sanctuaryArch} position={[0, 0.2, 3.6]} scale={[1.95, 1.85, 1.7]} />
        <primitive object={cloned.sanctuaryStairs} position={[0, 0, -4.6]} scale={[1.6, 1.2, 1.4]} />
        <primitive object={cloned.sanctuaryCols[0]} position={[-5.4, 0.2, 2.2]} scale={1.45} />
        <primitive object={cloned.sanctuaryCols[1]} position={[5.4, 0.2, 2.2]} scale={1.45} />
        <primitive object={cloned.sanctuaryCols[2]} position={[-5.8, 0.2, -2.4]} scale={1.35} />
        <primitive object={cloned.sanctuaryCols[3]} position={[5.8, 0.2, -2.4]} scale={1.35} />
        <primitive object={cloned.sanctuaryLanterns[0]} position={[-3.2, 0.2, -3.2]} scale={1.25} />
        <primitive object={cloned.sanctuaryLanterns[1]} position={[3.2, 0.2, -3.2]} scale={1.25} />
        <mesh position={[0, 4.6, 3.8]}>
          <torusGeometry args={[1.65, 0.11, 8, 28]} />
          <meshStandardMaterial color="#fde68a" emissive="#f59e0b" emissiveIntensity={1.0} />
        </mesh>
      </group>
    </group>
    </>
  )
})

export default AncientRuins
