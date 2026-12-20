import { cancelGameTask, gameNow, gameTimeout } from '../expeditionClock'
import { useGameDialog } from '../../components/useGameDialog'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import SceneCanvas from '../settings/SceneCanvas'
import { GraphicsError } from '../settings/graphicsSupport'
import {
  CuboidCollider,
  CylinderCollider,
  Physics,
  RigidBody,
} from '@react-three/rapier'
import {
  loadGLTFWithDecoders,
  loadPBRTextureBundle,
} from '../engine/AssetManager.ts'
import { applyStoneWeathering } from '../engine/stoneWeathering'
import {
  getAudioPreferences,
  playAnomalyChime,
  playHydraulicActivationSound,
  playInscriptionSound,
  playRelicHarmonicSound,
  playStoneGateGrindSound,
  playWaterSurgeChime,
} from '../audioSynth.ts'
import { CINEMATIC_SEQUENCES } from '../cinematics/cinematicData.ts'
import { CinematicCamera, type CinematicUIState } from '../cinematics/CinematicCamera.tsx'
import {
  CinematicOverlay,
  ContextualDialogueBanner,
} from '../cinematics/CinematicOverlay.tsx'
import type {
  CinematicId,
  ContextualDialogue,
  StoryEventId,
  StoryProgressState,
} from '../story/storyTypes.ts'
import { PlayerController } from '../player/PlayerController.tsx'
import type { CameraControlState, PlayerRuntimeState } from '../player/PlayerController.tsx'
import { ThirdPersonCamera } from '../player/ThirdPersonCamera.tsx'
import { puzzleLevels } from '../puzzleLevels.ts'
import PuzzleBoard from '../../components/puzzle/PuzzleBoard.tsx'
import QuestJournal from '../../components/quest/QuestJournal.tsx'
import SettingsModal from '../../components/world/SettingsModal.tsx'
import {
  GRAPHICS_PRESETS,
  loadGraphicsPreferences,
  saveGraphicsPreferences,
} from '../settings/GraphicsSettings.ts'
import type { UserGraphicsPreferences } from '../settings/GraphicsSettings.ts'
import type { PlayerExplorerState } from '../../types/game.ts'
import type { Quest } from '../quests/questTypes.ts'
import {
  AQUEDUCT_CHECKPOINT_SPAWNS,
  canActivateMasterControl,
  canCollectAqueductRelic,
  deriveAqueductObjective,
  EAST_PRESSURE_TARGET,
  getProgressiveHintText,
  isEastPressureSolved,
  isWestValveSolved,
  WEST_VALVE_TARGET,
  type AqueductCheckpointId,
  type AqueductMissionSaveData,
} from './aqueductTypes.ts'
import {
  AqueductWaterNetwork,
  MovableCounterweightPlatform,
  PressureSluiceColumn,
  RotatingValveWheel,
  SlidingStoneGate,
} from './HydraulicMechanisms.tsx'
import TempleTouchControls from './TempleTouchControls.tsx'
import './SunkenTemple.css'

interface AqueductModels {
  arch: THREE.Group
  column: THREE.Group
  columnBroken: THREE.Group
  stairs: THREE.Group
  wall: THREE.Group
  basin: THREE.Group
  relic: THREE.Group
  lantern: THREE.Group
}

interface InscriptionData {
  id: string
  title: string
  subtitle: string
  era: string
  translation: string[]
  insight: string
}

const INSCRIPTIONS: Record<string, InscriptionData> = {
  stela_chasm_sluice: {
    id: 'stela_chasm_sluice',
    title: 'Chronicle of the Chasm Sluice',
    subtitle: 'Area A // Descent Staircase',
    era: 'High Tide Era — Engineers of Sylva Prima',
    translation: [
      '“From mountain snowmelt into twin vaulted arteries, the Aqualiths divided the high current so no distant terrace might thirst.”',
      '“Descend to the Distribution Hall and unite both western and eastern arms before unsealing the Master Regulator.”',
    ],
    insight:
      'Both hydraulic branches (West & East) can be restored in either order before operating the southern Master Console.',
  },
  stela_dual_tributaries: {
    id: 'stela_dual_tributaries',
    title: 'Diagram of the Twin Branches',
    subtitle: 'Area B // Distribution Hall Manifold',
    era: 'High Tide Era — Hydraulic Schematic',
    translation: [
      '“Neither west nor east may run dry before the Master Regulator yields. Harmonize both arms first, then awaken the southern seal.”',
      '“To the west stand the Triad Valve Wheels; to the east rise the Three Hydrostatic Cisterns.”',
    ],
    insight: 'Look for carved tablets inside both wing chambers detailing exact calibration values.',
  },
  stela_west_valves: {
    id: 'stela_west_valves',
    title: 'Valve Harmonic Tablet',
    subtitle: 'Area C // Western Valve Chamber',
    era: 'High Tide Era — Intake Calibration Record',
    translation: [
      '“Quarter-turn the Triad Wheels to mirror the mountain fall: ONE notch for the Intake Wheel, TWO notches for the Split Weir, ONE notch for the Chasm Seal.”',
      '“Rotate each spoked wheel clockwise until its crystal marker rests in true notch alignment (I · II · I).”',
    ],
    insight: 'Set Intake Wheel 1 → 1, Split Weir Wheel 2 → 2, Chasm Seal Wheel 3 → 1.',
  },
  stela_east_pressure: {
    id: 'stela_east_pressure',
    title: 'Tablet of Hydrostatic Balance',
    subtitle: 'Area D // Eastern Pressure Chamber',
    era: 'High Tide Era — Counterweight Lock',
    translation: [
      '“Three cisterns uphold six measures of living head: Medium (2) stands the Intake, Highest (3) climbs the Central Spire, and Low (1) rests the South Weir.”',
      '“When head reaches 2 · 3 · 1, the limestone counterweight locks flush and floods the eastern arm.”',
    ],
    insight: 'Configure Cistern 1 → 2, Cistern 2 → 3, Cistern 3 → 1.',
  },
  stela_aqueduct_sanctum: {
    id: 'stela_aqueduct_sanctum',
    title: 'Vow of the Distribution Keepers',
    subtitle: 'Area F // Relic Sanctum',
    era: 'Twilight Before the Great Silence',
    translation: [
      '“What enters through the chasm descends further still — down toward the Primeval Cistern where the Silent Reservoir awaits.”',
      '“Take up the Aqualith Current Sigil, keeper, and follow the living arteries south.”',
    ],
    insight:
      'Points directly toward the Silent Reservoir beneath the Forgotten Ruins—though the stewards left the deeper cause of their disappearance unspoken.',
  },
}

const SanctumSigilCrystal = memo(function SanctumSigilCrystal({
  relicModel,
  isCollected,
  stoneMat,
  bronzeMat,
}: {
  relicModel: THREE.Group
  isCollected: boolean
  stoneMat: THREE.Material
  bronzeMat: THREE.Material
}) {
  const crystalRef = useRef<THREE.Group | null>(null)
  const clone = useMemo(() => relicModel.clone(true), [relicModel])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    if (crystalRef.current) {
      crystalRef.current.rotation.y = t * 1.15
      crystalRef.current.position.y = 2.0 + Math.sin(t * 2.1) * 0.14
    }
  })

  return (
    <group position={[0, 0.3, -42.5]} name="aqueduct-sanctum-pedestal">
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[0.75, 1.35]} position={[0, 0.75, 0]} />
        <mesh position={[0, 0.45, 0]} castShadow receiveShadow material={stoneMat}>
          <cylinderGeometry args={[1.15, 1.45, 0.9, 12]} />
        </mesh>
      </RigidBody>
      <mesh position={[0, 0.94, 0]} material={bronzeMat}>
        <cylinderGeometry args={[0.92, 1.05, 0.14, 12]} />
      </mesh>
      {!isCollected && (
        <group ref={crystalRef} position={[0, 2.0, 0]}>
          <primitive object={clone} scale={[1.15, 1.15, 1.15]} />
          <mesh>
            <octahedronGeometry args={[0.42, 0]} />
            <meshStandardMaterial
              color="#38bdf8"
              emissive="#22d3ee"
              emissiveIntensity={1.6}
              roughness={0.18}
              metalness={0.3}
            />
          </mesh>
        </group>
      )}
    </group>
  )
})

interface WhisperingAqueductTemple3DProps {
  playerState: PlayerExplorerState
  quests: Quest[]
  activeQuestId: string | null
  storyState?: StoryProgressState
  initialAqueductSave: AqueductMissionSaveData
  onUpdateAqueductSave: (next: AqueductMissionSaveData) => void
  onTriggerStoryEvent?: (
    eventId: StoryEventId,
    payload?: { inscriptionId?: string; codexId?: string; memoryId?: string }
  ) => void
  onMarkCinematicViewed?: (cinematicId: CinematicId) => void
  onUpdatePlayerState: React.Dispatch<React.SetStateAction<PlayerExplorerState>>
  onCompleteQuest: () => void
  onReturnToForest: () => void
  onSwitchTo2D: () => void
}

const AQUEDUCT_BOUNDS = { halfWidth: 37, minZ: -51, maxZ: 33 }

const WhisperingAqueductTemple3D = memo(function WhisperingAqueductTemple3D({
  playerState,
  quests,
  activeQuestId,
  storyState,
  initialAqueductSave,
  onUpdateAqueductSave,
  onTriggerStoryEvent,
  onMarkCinematicViewed,
  onUpdatePlayerState,
  onCompleteQuest,
  onReturnToForest,
  onSwitchTo2D,
}: WhisperingAqueductTemple3DProps) {
  const [models, setModels] = useState<AqueductModels | null>(null)
  const [assetFailure, setAssetFailure] = useState<{ cause: unknown }>()
  const [aqState, setAqState] = useState<AqueductMissionSaveData>(initialAqueductSave)
  const aqStateRef = useRef(aqState)
  const [fadeOpacity, setFadeOpacity] = useState(1)

  const [graphicsPrefs, setGraphicsPrefs] = useState<UserGraphicsPreferences>(() =>
    loadGraphicsPreferences()
  )
  useEffect(() => {
    const sync = () => setGraphicsPrefs(loadGraphicsPreferences())
    window.addEventListener('atlas-settings', sync)
    return () => window.removeEventListener('atlas-settings', sync)
  }, [])
  const preset = GRAPHICS_PRESETS[graphicsPrefs.quality]
  const audioPrefs = useMemo(() => getAudioPreferences(), [])

  const initialSpawn = useMemo(() => {
    const pt = AQUEDUCT_CHECKPOINT_SPAWNS[initialAqueductSave.checkpointId] ?? [0, 5.4, 28]
    return { x: pt[0], y: pt[1], z: pt[2] }
  }, [initialAqueductSave.checkpointId])

  const virtualKeysRef = useRef<Record<string, boolean>>({})
  const cameraControlRef = useRef<CameraControlState>({
    yaw: 0,
    pitch: 0.24,
    distance: 6.2,
    highAngleView: false,
  })
  const runtimeRef = useRef<PlayerRuntimeState>({
    position3D: new THREE.Vector3(initialSpawn.x, initialSpawn.y, initialSpawn.z),
    facingYaw: 0,
    horizontalSpeed: 0,
    verticalVelocity: 0,
    grounded: true,
    stamina: playerState.stamina ?? 100,
    isSprinting: false,
    isInspecting: false,
    inWater: false,
    bodyHandle: null,
  })

  const [stamina, setStamina] = useState(playerState.stamina ?? 100)
  const [areaName, setAreaName] = useState('Area A // Descent Staircase')
  const [playerCoords, setPlayerCoords] = useState(
    `Aqueduct L-1 · Pos [${initialSpawn.x.toFixed(1)}, ${initialSpawn.z.toFixed(1)}]`
  )
  const [isPuzzleOpen, setIsPuzzleOpen] = useState(false)
  const [isJournalOpen, setIsJournalOpen] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [activeInscription, setActiveInscription] = useState<InscriptionData | null>(null)
  const [relicModalOpen, setRelicModalOpen] = useState(false)
  const replayingRef = useRef(false)
  const [activeDialogue, setActiveDialogue] = useState<ContextualDialogue | null>(null)
  const [statusNotice, setStatusNotice] = useState<string | null>(null)

  const [activeCinematicId, setActiveCinematicId] = useState<CinematicId | null>(() =>
    !initialAqueductSave.entered ? 'aqueduct_entrance' : null
  )
  const [cinematicPaused, setCinematicPaused] = useState(false)
  const [cinematicUIState, setCinematicUIState] = useState<CinematicUIState | null>(null)

  const isCinematicActive = Boolean(activeCinematicId)
  const activeSequence = activeCinematicId ? CINEMATIC_SEQUENCES[activeCinematicId] : null
  const lastInteractAtRef = useRef(0)

  const commitAqState = useCallback(
    (updater: (prev: AqueductMissionSaveData) => AqueductMissionSaveData) => {
      const next = updater(aqStateRef.current)
      if (next === aqStateRef.current) return
      aqStateRef.current = next
      setAqState(next)
      onUpdateAqueductSave(next)
    },
    [onUpdateAqueductSave]
  )

  const cycleHint = useCallback(() => {
    commitAqState((prev) => prev.relicCollected
      ? prev
      : { ...prev, hintLevel: (prev.hintLevel + 1) % 4 })
  }, [commitAqState])

  useEffect(() => {
    const t = gameTimeout(() => setFadeOpacity(0), 120)
    if (!initialAqueductSave.entered) {
      commitAqState((prev) => ({ ...prev, entered: true, stage: 'descent' }))
      onTriggerStoryEvent?.('aqueduct_entered')
    }
    return () => cancelGameTask(t)
  }, [initialAqueductSave.entered, commitAqState, onTriggerStoryEvent])

  useEffect(() => {
    if (!statusNotice) return
    const t = gameTimeout(() => setStatusNotice(null), 4200)
    return () => cancelGameTask(t)
  }, [statusNotice])

  useEffect(() => {
    if (!activeDialogue) return
    const t = gameTimeout(() => setActiveDialogue(null), activeDialogue.durationMs)
    return () => cancelGameTask(t)
  }, [activeDialogue])

  useEffect(() => {
    let active = true
    Promise.all([
      loadGLTFWithDecoders('/assets/models/ruins/arch.glb'),
      loadGLTFWithDecoders('/assets/models/ruins/column.glb'),
      loadGLTFWithDecoders('/assets/models/ruins/column_broken.glb'),
      loadGLTFWithDecoders('/assets/models/ruins/stairs.glb'),
      loadGLTFWithDecoders('/assets/models/ruins/stone_wall.glb'),
      loadGLTFWithDecoders('/assets/models/ruins/stone_basin.glb'),
      loadGLTFWithDecoders('/assets/models/ruins/crystal_relic.glb'),
      loadGLTFWithDecoders('/assets/models/props/wooden_lantern_01/wooden_lantern_01_1k.gltf'),
    ]).then(([arch, column, columnBroken, stairs, wall, basin, relic, lantern]) => {
      if (!active) return
      setModels({ arch, column, columnBroken, stairs, wall, basin, relic, lantern })
    }).catch((cause: unknown) => {
      if (active) setAssetFailure({ cause })
    })
    return () => {
      active = false
    }
  }, [])

  const weathering = graphicsPrefs.quality !== 'low'
  const { floorMat, wallMat, archMat, bronzeMat, rootMat } = useMemo(() => {
    const mossTex = loadPBRTextureBundle('brick_moss_001', 4)
    const wallTex = loadPBRTextureBundle('rustic_stone_wall', 3)
    const barkTex = loadPBRTextureBundle('bark_brown_01', 2)

    // Phase 7: neutral weathered stone instead of slate-blue tints, plus render-only weathering.
    const weathered = (m: THREE.MeshStandardMaterial, color: string, opts: Parameters<typeof applyStoneWeathering>[1]) => {
      m.color.set(color)
      return weathering ? applyStoneWeathering(m, opts) : m
    }

    return {
      floorMat: weathered(new THREE.MeshStandardMaterial({
        map: mossTex.diffuse,
        normalMap: mossTex.normal,
        roughnessMap: mossTex.roughness,
        aoMap: mossTex.ao,
        aoMapIntensity: 0.78,
        color: '#cbd5e1',
        roughness: 0.84,
      }), '#c2bdb1', { moss: 0.3, streaks: 0.2, macro: 0.6 }),
      wallMat: weathered(new THREE.MeshStandardMaterial({
        map: wallTex.diffuse,
        normalMap: wallTex.normal,
        roughnessMap: wallTex.roughness,
        aoMap: wallTex.ao,
        aoMapIntensity: 0.85,
        color: '#94a3b8',
        roughness: 0.88,
      }), '#a29c91', { moss: 0.15, streaks: 0.7, macro: 0.6 }),
      archMat: weathered(new THREE.MeshStandardMaterial({
        map: wallTex.diffuse,
        normalMap: wallTex.normal,
        roughnessMap: wallTex.roughness,
        color: '#64748b',
        roughness: 0.86,
      }), '#7c766c', { moss: 0.1, streaks: 0.6, macro: 0.5 }),
      bronzeMat: new THREE.MeshStandardMaterial({
        color: '#b48a4e',
        roughness: 0.42,
        metalness: 0.72,
      }),
      rootMat: new THREE.MeshStandardMaterial({
        map: barkTex.diffuse,
        normalMap: barkTex.normal,
        color: '#4a3525',
        roughness: 0.94,
      }),
    }
  }, [weathering])

  const cloned = useMemo(() => {
    if (!models) return null
    return {
      entranceArch: models.arch.clone(true),
      sanctumArch: models.arch.clone(true),
      westArch: models.arch.clone(true),
      eastArch: models.arch.clone(true),
      hallCols: [0, 1, 2, 3, 4, 5].map(() => models.column.clone(true)),
      lanterns: [0, 1, 2, 3, 4, 5].map(() => models.lantern.clone(true)),
      westBasin: models.basin.clone(true),
      eastBasin: models.basin.clone(true),
    }
  }, [models])

  const [interactionPrompt, setInteractionPrompt] = useState<{
    id: string
    text: string
    action: () => void
  } | null>(null)

  const operateWestValve = useCallback(
    (idx: 0 | 1 | 2) => {
      const now = gameNow()
      if (now - lastInteractAtRef.current < 180) return
      lastInteractAtRef.current = now

      const cur = aqStateRef.current
      if (cur.westRestored) {
        setStatusNotice('Western Valve Chamber is already harmonized and flowing.')
        return
      }
      playHydraulicActivationSound()
      const nextValves: [number, number, number] = [...cur.westValves] as [number, number, number]
      nextValves[idx] = (nextValves[idx] + 1) % 4
      const solved = isWestValveSolved(nextValves)

      commitAqState((prev) => ({
        ...prev,
        westValves: nextValves,
        westRestored: solved,
        hintLevel: solved ? 0 : prev.hintLevel,
        stage: solved
          ? prev.eastRestored
            ? 'master_console'
            : 'eastern_pressure'
          : 'western_valves',
      }))

      if (solved) {
        playWaterSurgeChime()
        onTriggerStoryEvent?.('aqueduct_west_restored')
        setStatusNotice('✦ Western Valve Branch Restored! Cold snowmelt floods toward the central hub.')
        if (!cur.eastRestored && storyState && !storyState.viewedCinematics.includes('aqueduct_branch_restored')) {
          setActiveCinematicId('aqueduct_branch_restored')
        }
      } else {
        setStatusNotice(
          `Western Valve ${idx + 1} rotated → Notch ${nextValves[idx]}`
        )
      }
    },
    [commitAqState, onTriggerStoryEvent, storyState]
  )

  const operateEastPressure = useCallback(
    (idx: 0 | 1 | 2) => {
      const now = gameNow()
      if (now - lastInteractAtRef.current < 180) return
      lastInteractAtRef.current = now

      const cur = aqStateRef.current
      if (cur.eastRestored) {
        setStatusNotice('Eastern Pressure Chamber is calibrated and locked.')
        return
      }
      playHydraulicActivationSound()
      const nextPressures: [number, number, number] = [...cur.eastPressures] as [
        number,
        number,
        number,
      ]
      nextPressures[idx] = (nextPressures[idx] % 3) + 1
      const solved = isEastPressureSolved(nextPressures)

      commitAqState((prev) => ({
        ...prev,
        eastPressures: nextPressures,
        eastRestored: solved,
        hintLevel: solved ? 0 : prev.hintLevel,
        stage: solved
          ? prev.westRestored
            ? 'master_console'
            : 'western_valves'
          : 'eastern_pressure',
      }))

      if (solved) {
        playWaterSurgeChime()
        playStoneGateGrindSound()
        onTriggerStoryEvent?.('aqueduct_east_restored')
        setStatusNotice(
          '✦ Eastern Pressure Branch Restored! Counterweight bridge locked & east gate unsealed.'
        )
        if (!cur.westRestored && storyState && !storyState.viewedCinematics.includes('aqueduct_branch_restored')) {
          setActiveCinematicId('aqueduct_branch_restored')
        }
      } else {
        setStatusNotice(
          `Eastern Cistern ${idx + 1} set → Measure ${nextPressures[idx]}`
        )
      }
    },
    [commitAqState, onTriggerStoryEvent, storyState]
  )

  const handleResetUnsolvedBranches = useCallback(() => {
    const cur = aqStateRef.current
    if (cur.masterActivated) return
    commitAqState((prev) => ({
      ...prev,
      westValves: prev.westRestored ? prev.westValves : [0, 0, 0],
      eastPressures: prev.eastRestored ? prev.eastPressures : [1, 1, 1],
    }))
    setStatusNotice('Unsolved branch mechanisms reset safely.')
  }, [commitAqState])

  const openInscription = useCallback(
    (key: string) => {
      const data = INSCRIPTIONS[key]
      if (!data) return
      playInscriptionSound()
      onTriggerStoryEvent?.('archaeological_inscription_read', { inscriptionId: key })
      commitAqState((prev) => ({
        ...prev,
        readInscriptions: prev.readInscriptions.includes(key)
          ? prev.readInscriptions
          : [...prev.readInscriptions, key],
      }))
      setActiveInscription(data)
    },
    [commitAqState, onTriggerStoryEvent]
  )

  const finishCinematic = useCallback(() => {
    // A Journal replay is presentation only: it records nothing and shows no recovery card, which
    // belongs to the first collection.
    if (activeCinematicId && !replayingRef.current) {
      onMarkCinematicViewed?.(activeCinematicId)
      if (activeCinematicId === 'aqueduct_relic_memory') setRelicModalOpen(true)
    }
    replayingRef.current = false
    setActiveCinematicId(null)
    setCinematicPaused(false)
  }, [activeCinematicId, onMarkCinematicViewed])

  const handleTelemetryTick = useCallback(
    (data: {
      x3d: number
      y3d: number
      z3d: number
      facingYaw: number
      stamina: number
    }) => {
      setStamina(Math.round(data.stamina))
      const px = data.x3d
      const pz = data.z3d

      let zone = 'Area B // Distribution Hall'
      let cp: AqueductCheckpointId = 'distribution_hall'
      if (pz > 13) {
        zone = 'Area A // Descent Staircase'
        cp = 'staircase_top'
      } else if (px < -11) {
        zone = 'Area C // Western Valve Chamber'
        cp = 'west_chamber'
      } else if (px > 11) {
        zone = 'Area D // Eastern Pressure Chamber'
        cp = 'east_chamber'
      } else if (pz < -29) {
        zone = 'Area F // Relic Sanctum'
        cp = 'relic_sanctum'
      } else if (pz < -13) {
        zone = 'Area E // Master Control Chamber'
        cp = 'master_console'
      }
      setAreaName(zone)
      setPlayerCoords(`Aqueduct L-1 · Pos [${px.toFixed(1)}, ${pz.toFixed(1)}]`)

      const cur = aqStateRef.current
      if (cur.checkpointId !== cp) {
        commitAqState((prev) => ({
          ...prev,
          checkpointId: cp,
          stage:
            prev.stage === 'descent' && cp === 'distribution_hall' ? 'distribution_hall' : prev.stage,
        }))
      }

      // 1. North Exit Staircase Portal (z > 27.5)
      if (pz > 27.5 && Math.abs(px) < 4.5) {
        setInteractionPrompt({
          id: 'exit_staircase',
          text: 'Ascend to Shadow Thicket Surface [E]',
          action: () => {
            setFadeOpacity(1)
            onUpdatePlayerState((prev) => ({ ...prev, stamina: data.stamina }))
            gameTimeout(onReturnToForest, 350)
          },
        })
        return
      }

      // 2. Area A Staircase Inscription (-3.8, 19.0)
      if (Math.hypot(px - -3.8, pz - 19.0) < 3.4) {
        setInteractionPrompt({
          id: 'inscr_chasm_sluice',
          text: 'Read Chronicle of the Chasm Sluice [E]',
          action: () => openInscription('stela_chasm_sluice'),
        })
        return
      }

      // 3. Area B Distribution Diagram (+3.8, 5.5)
      if (Math.hypot(px - 3.8, pz - 5.5) < 3.4) {
        setInteractionPrompt({
          id: 'inscr_dual_tributaries',
          text: 'Inspect Distribution Hall Diagram [E]',
          action: () => openInscription('stela_dual_tributaries'),
        })
        return
      }

      // 4. Area C Western Tablet (-18.0, 5.5)
      if (Math.hypot(px - -18.0, pz - 5.5) < 3.4) {
        setInteractionPrompt({
          id: 'inscr_west_valves',
          text: 'Read Valve Harmonic Tablet [E]',
          action: () => openInscription('stela_west_valves'),
        })
        return
      }

      // 5. Area C Western Valve Wheels
      const westCoords: [number, number][] = [
        [-25.0, -4.0],
        [-29.5, 0.0],
        [-25.0, 4.0],
      ]
      for (let i = 0; i < 3; i++) {
        if (Math.hypot(px - westCoords[i][0], pz - westCoords[i][1]) < 3.4) {
          const val = cur.westValves[i]
          setInteractionPrompt({
            id: `valve_west_${i + 1}`,
            text: cur.westRestored
              ? `Western Valve ${i + 1} (Locked · Flowing)`
              : `Rotate Valve Wheel ${i + 1} [E] (Notch ${val}/3)`,
            action: () => operateWestValve(i as 0 | 1 | 2),
          })
          return
        }
      }

      // 6. Area D Eastern Tablet (+18.0, +5.5)
      if (Math.hypot(px - 18.0, pz - 5.5) < 3.4) {
        setInteractionPrompt({
          id: 'inscr_east_pressure',
          text: 'Read Tablet of Hydrostatic Balance [E]',
          action: () => openInscription('stela_east_pressure'),
        })
        return
      }

      // 7. Area D Eastern Pressure Sluice Columns
      const eastCoords: [number, number][] = [
        [24.5, -4.0],
        [29.5, 0.0],
        [24.5, 4.0],
      ]
      for (let i = 0; i < 3; i++) {
        if (Math.hypot(px - eastCoords[i][0], pz - eastCoords[i][1]) < 3.4) {
          const pVal = cur.eastPressures[i]
          setInteractionPrompt({
            id: `pressure_east_${i + 1}`,
            text: cur.eastRestored
              ? `Eastern Cistern ${i + 1} (Balanced · Active)`
              : `Adjust Cistern ${i + 1} Pressure [E] (Level ${pVal}/3)`,
            action: () => operateEastPressure(i as 0 | 1 | 2),
          })
          return
        }
      }

      // 8. Area E Master Hydraulic Console (0, -22.0)
      if (Math.hypot(px - 0, pz - -22.0) < 3.8) {
        const unlocked = canActivateMasterControl(cur)
        setInteractionPrompt({
          id: 'master_console',
          text: !unlocked
            ? `Master Console Locked (West: ${cur.westRestored ? 'ON' : 'OFF'}, East: ${cur.eastRestored ? 'ON' : 'OFF'}) [E]`
            : cur.masterActivated
              ? 'Re-examine Master Conduit Distributor [E]'
              : 'Activate Master Control Console [E]',
          action: () => {
            if (!canActivateMasterControl(aqStateRef.current)) {
              setStatusNotice(
                `Master Regulator Locked — Restore West (${cur.westRestored ? 'OK' : 'Pending'}) & East (${cur.eastRestored ? 'OK' : 'Pending'}) branches first.`
              )
              return
            }
            playHydraulicActivationSound()
            setIsPuzzleOpen(true)
          },
        })
        return
      }

      // 9. Area F Sanctum Inscription (-4.4, -36.5)
      if (cur.sanctumGateOpen && Math.hypot(px - -4.4, pz - -36.5) < 3.4) {
        setInteractionPrompt({
          id: 'inscr_aqueduct_sanctum',
          text: 'Read Vow of the Distribution Keepers [E]',
          action: () => openInscription('stela_aqueduct_sanctum'),
        })
        return
      }

      // 10. Area F Relic Pedestal (0, -42.5)
      if (cur.sanctumGateOpen && Math.hypot(px - 0, pz - -42.5) < 3.8) {
        setInteractionPrompt({
          id: 'relic_pedestal',
          text: cur.relicCollected
            ? 'Inspect Empty Sigil Pedestal [E]'
            : 'Claim Aqualith Current Sigil [E]',
          action: () => {
            const snapshot = aqStateRef.current
            if (!canCollectAqueductRelic(snapshot)) {
              setStatusNotice('The Relic Sanctum remains sealed until Master Control is restored.')
              return
            }
            if (!snapshot.relicCollected) {
              commitAqState((prev) => ({
                ...prev,
                relicCollected: true,
                stage: 'completed',
                hintLevel: 0,
              }))
              onCompleteQuest()
              onTriggerStoryEvent?.('aqueduct_relic_collected', {
                memoryId: 'memory_rivers_beneath',
                codexId: 'relic_prism_still_waters',
              })
              setActiveCinematicId('aqueduct_relic_memory')
            } else {
              playRelicHarmonicSound()
              playAnomalyChime()
              setRelicModalOpen(true)
            }
          },
        })
        return
      }

      setInteractionPrompt(null)
    },
    [
      commitAqState,
      onCompleteQuest,
      onReturnToForest,
      onTriggerStoryEvent,
      onUpdatePlayerState,
      openInscription,
      operateEastPressure,
      operateWestValve,
    ]
  )

  const puzzleDialogRef = useGameDialog(isPuzzleOpen)
  const inscriptionDialogRef = useGameDialog(Boolean(activeInscription))
  const relicDialogRef = useGameDialog(relicModalOpen)
  const modalOpen = isPuzzleOpen || Boolean(activeInscription) || relicModalOpen || isJournalOpen || isSettingsOpen

  useEffect(() => {
    if (modalOpen || isCinematicActive) virtualKeysRef.current = {}
  }, [isCinematicActive, modalOpen])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || isCinematicActive) return
      if (modalOpen || e.repeat) return
      if (e.code === 'KeyE') interactionPrompt?.action()
      else if (e.code === 'KeyJ') setIsJournalOpen(true)
      else if (e.code === 'KeyG') setIsSettingsOpen(true)
      else if (e.code === 'KeyQ') cycleHint()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [interactionPrompt, modalOpen, isCinematicActive, cycleHint])

  const handleMasterPuzzleComplete = () => {
    setIsPuzzleOpen(false)
    if (aqStateRef.current.masterActivated) return
    playWaterSurgeChime()
    playStoneGateGrindSound()
    commitAqState((prev) => ({
      ...prev,
      masterPuzzleSolved: true,
      masterActivated: true,
      sanctumGateOpen: true,
      stage: 'sanctum_unlocked',
      hintLevel: 0,
    }))
    onTriggerStoryEvent?.('aqueduct_master_restored')
    setActiveCinematicId('aqueduct_master_restoration')
  }

  const masterPuzzleLevel = puzzleLevels[1] // Level 2: The Whispering Aqueduct
  const objectiveText = deriveAqueductObjective(aqState)
  const activeHint = getProgressiveHintText(aqState, aqState.hintLevel)

  if (assetFailure) throw new GraphicsError('initialization', assetFailure)

  return (
    <div className="sunken-temple-stage" tabIndex={0} role="region" aria-label="The Whispering Aqueduct">
      <SceneCanvas
        contentReady={Boolean(models)}
        frameloop={modalOpen ? 'demand' : 'always'}
        shadows={preset.shadowsEnabled}
        dpr={preset.dpr}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: graphicsPrefs.brightness * 1.15,
        }}
        camera={{ position: [0, 7, 32], fov: 50, near: 0.1, far: 180 }}
        className="sunken-temple-canvas"
      >
        <color attach="background" args={['#081016']} />
        <fogExp2 attach="fog" args={['#081016', 0.013]} />

        <ambientLight color="#253545" intensity={1.05} />
        <directionalLight
          position={[8, 22, 10]}
          color="#b8cce0"
          intensity={0.95}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />

        <Physics gravity={[0, -18.0, 0]} timeStep={1 / 60}>
          {cloned && (
            <PlayerController
              initialPos2D={{ x: 1510, y: 745 }}
              initialPos3D={initialSpawn}
              cameraControlRef={cameraControlRef}
              runtimeRef={runtimeRef}
              virtualKeysRef={virtualKeysRef}
              controlsLocked={isCinematicActive || modalOpen}
              isUnderground={true}
              undergroundBounds={AQUEDUCT_BOUNDS}
              footstepType="stone"
              lanternIntensity={2.3}
              onTelemetryTick={handleTelemetryTick}
            />
          )}

          <ThirdPersonCamera
            runtimeRef={runtimeRef}
            cameraControlRef={cameraControlRef}
            controlsLocked={isCinematicActive || modalOpen}
            disabled={isCinematicActive}
            isUnderground={true}
          />

          {isCinematicActive && activeSequence && (
            <CinematicCamera
              sequence={activeSequence}
              paused={cinematicPaused}
              reducedMotion={audioPrefs.reducedMotion}
              onUIStateChange={setCinematicUIState}
              onComplete={finishCinematic}
            />
          )}

          {cloned && (
            <group name="whispering-aqueduct-architecture">
              {/* AREA A — DESCENT STAIRCASE TOP LANDING (y = +4.8, z = 25..31) */}
              <RigidBody type="fixed" colliders={false} position={[0, 4.55, 28]}>
                <CuboidCollider args={[5.5, 0.25, 3.2]} />
                <mesh receiveShadow material={floorMat}>
                  <boxGeometry args={[11, 0.5, 6.4]} />
                </mesh>
              </RigidBody>

              {/* AREA A — SMOOTH WALKABLE DESCENT RAMP — joins the landing and hall */}
              <RigidBody
                type="fixed"
                colliders={false}
                position={[0, 2.14, 18.4]}
                rotation={[-Math.atan2(4.8, 12.8), 0, 0]}
              >
                <CuboidCollider args={[4.6, 0.25, 7]} />
                <mesh receiveShadow material={floorMat}>
                  <boxGeometry args={[9.2, 0.5, 14]} />
                </mesh>
              </RigidBody>

              {/* Visual Stone Stair Treads & Hanging Roots along Descent */}
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
                const z = 25.0 - i * 1.4
                const y = 4.45 - i * 0.45
                return (
                  <mesh key={`step-${i}`} position={[0, y, z]} receiveShadow castShadow material={wallMat}>
                    <boxGeometry args={[8.4, 0.22, 1.3]} />
                  </mesh>
                )
              })}
              {[-3.4, 3.4].map((rx, idx) => (
                <mesh key={`root-hang-${idx}`} position={[rx, 6.2, 18.5]} material={rootMat}>
                  <cylinderGeometry args={[0.16, 0.08, 4.5, 7]} />
                </mesh>
              ))}

              {/* Entrance Monumental Arch & Exit Portal Glow */}
              <primitive object={cloned.entranceArch} position={[0, 4.8, 29.8]} scale={[2.1, 2.0, 2.0]} />

              {/* AREA B & E — CENTRAL DISTRIBUTION HALL & MASTER CHAMBER FLOOR (x: -11..11, z: -30..12) */}
              <RigidBody type="fixed" colliders={false} position={[0, -0.25, -9]}>
                <CuboidCollider args={[11, 0.25, 21]} />
                <mesh receiveShadow material={floorMat}>
                  <boxGeometry args={[22, 0.5, 42]} />
                </mesh>
              </RigidBody>

              {/* AREA C — WESTERN CORRIDOR & VALVE CHAMBER FLOOR (x: -36..-10, z: -10..10) */}
              <RigidBody type="fixed" colliders={false} position={[-23, -0.25, 0]}>
                <CuboidCollider args={[13, 0.25, 10]} />
                <mesh receiveShadow material={floorMat}>
                  <boxGeometry args={[26, 0.5, 20]} />
                </mesh>
              </RigidBody>

              {/* AREA D — EASTERN CORRIDOR & PRESSURE CHAMBER FLOOR (x: +10..+36, z: -10..10) */}
              <RigidBody type="fixed" colliders={false} position={[23, -0.25, 0]}>
                <CuboidCollider args={[13, 0.25, 10]} />
                <mesh receiveShadow material={floorMat}>
                  <boxGeometry args={[26, 0.5, 20]} />
                </mesh>
              </RigidBody>

              {/* Eastern Movable Counterweight Platform */}
              <MovableCounterweightPlatform
                position={[18.5, 0.02, 0]}
                isAligned={aqState.eastRestored}
                stoneMat={wallMat}
                bronzeMat={bronzeMat}
              />

              {/* The opened doorway joins floors whose heights differ by 0.3 m. */}
              <RigidBody
                type="fixed"
                colliders={false}
                position={[0, 0.027, -28.35]}
                rotation={[Math.atan2(0.3, 1.3), 0, 0]}
              >
                <CuboidCollider args={[2.8, 0.12, 0.75]} />
                <mesh receiveShadow material={floorMat}>
                  <boxGeometry args={[5.6, 0.24, 1.5]} />
                </mesh>
              </RigidBody>

              {/* AREA F — RELIC SANCTUM FLOOR (x: -11..11, z: -50..-29, y: +0.3) */}
              <RigidBody type="fixed" colliders={false} position={[0, 0.05, -39.5]}>
                <CuboidCollider args={[11, 0.25, 10.5]} />
                <mesh receiveShadow material={floorMat}>
                  <boxGeometry args={[22, 0.5, 21]} />
                </mesh>
              </RigidBody>

              {/* Master Console Raised Dais */}
              <RigidBody type="fixed" colliders={false} position={[0, 0.17, -22.0]}>
                <CylinderCollider args={[0.18, 2.2]} />
                <mesh receiveShadow material={wallMat}>
                  <cylinderGeometry args={[2.1, 2.4, 0.36, 12]} />
                </mesh>
              </RigidBody>
              <mesh position={[0, 0.85, -22.0]} castShadow material={bronzeMat}>
                <cylinderGeometry args={[0.6, 0.8, 1.0, 10]} />
              </mesh>
              <mesh position={[0, 1.5, -22.0]}>
                <octahedronGeometry args={[0.28, 0]} />
                <meshStandardMaterial
                  color={
                    aqState.masterActivated
                      ? '#34d399'
                      : canActivateMasterControl(aqState)
                        ? '#22d3ee'
                        : '#f59e0b'
                  }
                  emissive={
                    aqState.masterActivated
                      ? '#10b981'
                      : canActivateMasterControl(aqState)
                        ? '#06b6d4'
                        : '#d97706'
                  }
                  emissiveIntensity={1.5}
                />
              </mesh>

              {/* Twin Branch Indicator Pylons beside Master Console */}
              {[
                { x: -4.2, active: aqState.westRestored, label: 'west-indicator' },
                { x: 4.2, active: aqState.eastRestored, label: 'east-indicator' },
              ].map((ind) => (
                <group key={ind.label} position={[ind.x, 0, -20.5]}>
                  <mesh position={[0, 1.3, 0]} castShadow material={wallMat}>
                    <cylinderGeometry args={[0.35, 0.45, 2.6, 10]} />
                  </mesh>
                  <mesh position={[0, 2.8, 0]}>
                    <sphereGeometry args={[0.24, 12, 12]} />
                    <meshStandardMaterial
                      color={ind.active ? '#34d399' : '#f59e0b'}
                      emissive={ind.active ? '#10b981' : '#d97706'}
                      emissiveIntensity={1.4}
                    />
                  </mesh>
                </group>
              ))}

              {/* Carved Recessed Water Channel Curbs */}
              <AqueductWaterNetwork
                westRestored={aqState.westRestored}
                eastRestored={aqState.eastRestored}
                masterActivated={aqState.masterActivated}
              />

              {/* Wing Archways */}
              <primitive
                object={cloned.westArch}
                position={[-10.5, 0, 0]}
                rotation={[0, Math.PI / 2, 0]}
                scale={[1.8, 1.8, 1.8]}
              />
              <primitive
                object={cloned.eastArch}
                position={[10.5, 0, 0]}
                rotation={[0, Math.PI / 2, 0]}
                scale={[1.8, 1.8, 1.8]}
              />
              <primitive object={cloned.sanctumArch} position={[0, 0, -29.5]} scale={[2.1, 2.0, 2.0]} />

              {/* Sanctum Partition Walls + Sliding Stone Gate at z = -29.5 */}
              <RigidBody type="fixed" colliders={false}>
                <CuboidCollider args={[3.9, 3.2, 0.6]} position={[-7.1, 3.2, -29.5]} />
                <CuboidCollider args={[3.9, 3.2, 0.6]} position={[7.1, 3.2, -29.5]} />
                <mesh position={[-7.1, 3.2, -29.5]} castShadow receiveShadow material={archMat}>
                  <boxGeometry args={[7.8, 6.4, 1.2]} />
                </mesh>
                <mesh position={[7.1, 3.2, -29.5]} castShadow receiveShadow material={archMat}>
                  <boxGeometry args={[7.8, 6.4, 1.2]} />
                </mesh>
              </RigidBody>
              <SlidingStoneGate
                position={[0, 0, -29.5]}
                isOpen={aqState.sanctumGateOpen}
                width={6.2}
                height={4.8}
                stoneMat={wallMat}
                bronzeMat={bronzeMat}
                name="sanctum-stone-gate"
              />

              {/* Outer Chamber Boundary Colliders + Walls */}
              <RigidBody type="fixed" colliders={false}>
                <CuboidCollider args={[11, 3.5, 0.5]} position={[0, 3.5, -50.2]} />
                <CuboidCollider args={[0.5, 3.5, 20]} position={[-36.2, 3.5, 0]} />
                <CuboidCollider args={[0.5, 3.5, 20]} position={[36.2, 3.5, 0]} />
                <CuboidCollider args={[0.5, 4.5, 11]} position={[-6.0, 4.5, 21]} />
                <CuboidCollider args={[0.5, 4.5, 11]} position={[6.0, 4.5, 21]} />
                <CuboidCollider args={[6.0, 4.5, 0.5]} position={[0, 4.5, 31.4]} />
              </RigidBody>

              {/* Grand Hall Columns & Basins */}
              {[
                [-6.8, 0, 7.5],
                [6.8, 0, 7.5],
                [-6.8, 0, -7.5],
                [6.8, 0, -7.5],
                [-6.8, 0.3, -36.0],
                [6.8, 0.3, -36.0],
              ].map((pos, idx) => (
                <primitive
                  key={`hall-col-${idx}`}
                  object={cloned.hallCols[idx]}
                  position={pos as [number, number, number]}
                  scale={[1.25, 1.35, 1.25]}
                />
              ))}
              <primitive object={cloned.westBasin} position={[-33.5, 0, 0]} scale={[1.3, 1.2, 1.3]} />
              <primitive object={cloned.eastBasin} position={[33.5, 0, 0]} scale={[1.3, 1.2, 1.3]} />

              {/* AREA C — WESTERN VALVE WHEELS */}
              <RotatingValveWheel
                position={[-25.0, 0, -4.0]}
                value={aqState.westValves[0]}
                targetValue={WEST_VALVE_TARGET[0]}
                isRestored={aqState.westRestored}
                label="valve-west-1"
                stoneMat={wallMat}
                bronzeMat={bronzeMat}
              />
              <RotatingValveWheel
                position={[-29.5, 0, 0.0]}
                value={aqState.westValves[1]}
                targetValue={WEST_VALVE_TARGET[1]}
                isRestored={aqState.westRestored}
                label="valve-west-2"
                stoneMat={wallMat}
                bronzeMat={bronzeMat}
              />
              <RotatingValveWheel
                position={[-25.0, 0, 4.0]}
                value={aqState.westValves[2]}
                targetValue={WEST_VALVE_TARGET[2]}
                isRestored={aqState.westRestored}
                label="valve-west-3"
                stoneMat={wallMat}
                bronzeMat={bronzeMat}
              />

              {/* AREA D — EASTERN PRESSURE COLUMNS + MECHANICAL INNER GATE */}
              <PressureSluiceColumn
                position={[24.5, 0, -4.0]}
                pressure={aqState.eastPressures[0]}
                targetPressure={EAST_PRESSURE_TARGET[0]}
                isRestored={aqState.eastRestored}
                label="pressure-east-1"
                stoneMat={wallMat}
                bronzeMat={bronzeMat}
              />
              <PressureSluiceColumn
                position={[29.5, 0, 0.0]}
                pressure={aqState.eastPressures[1]}
                targetPressure={EAST_PRESSURE_TARGET[1]}
                isRestored={aqState.eastRestored}
                label="pressure-east-2"
                stoneMat={wallMat}
                bronzeMat={bronzeMat}
              />
              <PressureSluiceColumn
                position={[24.5, 0, 4.0]}
                pressure={aqState.eastPressures[2]}
                targetPressure={EAST_PRESSURE_TARGET[2]}
                isRestored={aqState.eastRestored}
                label="pressure-east-3"
                stoneMat={wallMat}
                bronzeMat={bronzeMat}
              />
              <SlidingStoneGate
                position={[32.5, 0, 0]}
                isOpen={aqState.eastRestored}
                width={3.6}
                height={3.6}
                stoneMat={wallMat}
                bronzeMat={bronzeMat}
                name="eastern-sluice-gate"
              />

              {/* AREA F — RELIC SANCTUM PEDESTAL & INSCRIPTION PLINTHS */}
              <SanctumSigilCrystal
                relicModel={models!.relic}
                isCollected={aqState.relicCollected}
                stoneMat={wallMat}
                bronzeMat={bronzeMat}
              />

              {/* Inscription Tablets (5 across chambers) */}
              {[
                { pos: [-3.8, 2.35, 19.0], key: 'inscr-a' },
                { pos: [3.8, 0, 5.5], key: 'inscr-b' },
                { pos: [-18.0, 0, 5.5], key: 'inscr-c' },
                { pos: [18.0, 0, 5.5], key: 'inscr-d' },
                { pos: [-4.4, 0.3, -36.5], key: 'inscr-f' },
              ].map((st) => (
                <group key={st.key} position={st.pos as [number, number, number]}>
                  <mesh position={[0, 0.85, 0]} castShadow receiveShadow material={wallMat}>
                    <boxGeometry args={[1.1, 1.7, 0.42]} />
                  </mesh>
                  <mesh position={[0, 1.35, 0.24]}>
                    <boxGeometry args={[0.7, 0.35, 0.04]} />
                    <meshStandardMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={0.9} />
                  </mesh>
                </group>
              ))}

              {/* Warm Pooled Lanterns & Chamber Lighting */}
              {[
                { pos: [-3.5, 4.8, 25.5] as [number, number, number], col: '#fbbf24', int: 5.5 },
                { pos: [3.5, 0, 6.0] as [number, number, number], col: '#fbbf24', int: 6.5 },
                { pos: [-26.0, 0, 0] as [number, number, number], col: aqState.westRestored ? '#22d3ee' : '#f59e0b', int: 7.0 },
                { pos: [26.0, 0, 0] as [number, number, number], col: aqState.eastRestored ? '#22d3ee' : '#f59e0b', int: 7.0 },
                { pos: [0, 0.3, -21.0] as [number, number, number], col: aqState.masterActivated ? '#34d399' : '#fbbf24', int: 7.5 },
                { pos: [0, 0.3, -41.5] as [number, number, number], col: '#22d3ee', int: 8.5 },
              ].map((lt, idx) => (
                <group key={`aq-light-${idx}`} position={lt.pos}>
                  <primitive object={cloned.lanterns[idx]} scale={[1.1, 1.1, 1.1]} />
                  <pointLight position={[0, 2.2, 0]} color={lt.col} intensity={lt.int} distance={22} decay={1.7} />
                </group>
              ))}
            </group>
          )}
        </Physics>
      </SceneCanvas>

      {/* HUD OVERLAY */}
      <header className="temple-top-hud">
        <div className="temple-title-block">
          <span className="temple-eyebrow">CHAPTER 2 // WHISPERS ACROSS THE CHASM</span>
          <h1 className="temple-title">The Whispering Aqueduct</h1>
          <p className="temple-coords">{playerCoords} · {areaName}</p>
        </div>

        <div className="temple-status-block">
          <div className="temple-objective-badge">
            <span className="objective-icon" aria-hidden="true">◆</span>
            <div>
              <strong>{objectiveText}</strong>
              <p className="aqueduct-branch-badges">
                West Valve: {aqState.westRestored ? 'RESTORED' : aqState.westValves.join(' · ')} ·
                East Pressure: {aqState.eastRestored ? 'RESTORED' : aqState.eastPressures.join(' · ')} ·
                Sanctum: {aqState.sanctumGateOpen ? 'OPEN' : 'SEALED'}
              </p>
            </div>
          </div>

          <div className="temple-hud-actions">
            <button
              type="button"
              className="temple-hud-btn temple-hint-btn"
              onClick={cycleHint}
              disabled={aqState.relicCollected}
              title="Toggle Optional Progressive Hint [Q]"
            >
              Hint {aqState.hintLevel > 0 ? `(${aqState.hintLevel}/3)` : '[Q]'}
            </button>
            {!aqState.masterActivated && (
              <button
                type="button"
                className="temple-hud-btn"
                onClick={handleResetUnsolvedBranches}
                title="Reset Unsolved Mechanisms"
              >
                ↺ Reset
              </button>
            )}
            <button
              type="button"
              className="temple-hud-btn"
              onClick={() => setIsJournalOpen(true)}
              title="Open Quest Journal [J]"
            >
              Journal [J]
            </button>
            <button
              type="button"
              className="temple-hud-btn"
              onClick={() => setIsSettingsOpen(true)}
              title="Graphics & Settings [G]"
            >
              Settings [G]
            </button>
            <button
              type="button"
              className="temple-hud-btn temple-return-btn"
              onClick={() => {
                setFadeOpacity(1)
                onUpdatePlayerState((prev) => ({ ...prev, stamina }))
                gameTimeout(onReturnToForest, 350)
              }}
              title="Return to Shadow Thicket"
            >
              Surface [Exit]
            </button>
          </div>
        </div>
      </header>

      {/* OPTIONAL PROGRESSIVE HINT PILL */}
      {activeHint && (
        <aside className="aqueduct-hint-banner" role="note">
          <strong>{activeHint}</strong>
        </aside>
      )}

      {/* STATUS NOTICE TOAST */}
      {statusNotice && (
        <aside className="aqueduct-status-notice" role="status" aria-live="polite">
          {statusNotice}
        </aside>
      )}

      {/* FLOATING INTERACTION PROMPT */}
      {interactionPrompt && !modalOpen && !isCinematicActive && (
        <aside
          className="temple-interaction-prompt"
          data-mechanism-id={interactionPrompt.id}
          role="status"
          aria-live="polite"
          onClick={interactionPrompt.action}
        >
          <span className="prompt-key">E</span>
          <span className="prompt-text">{interactionPrompt.text}</span>
        </aside>
      )}

      {!isCinematicActive && !modalOpen && (
        <TempleTouchControls keysRef={virtualKeysRef} />
      )}

      {/* BOTTOM CONTROLS BAR */}
      <footer className="temple-bottom-bar">
        <div className="vital-track-inline">
          <span>STA:</span>
          <div className="vital-bar">
            <div className="vital-fill" style={{ width: `${stamina}%` }} />
          </div>
        </div>
        <div className="key-hints-inline">
          <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Move · <kbd>SHIFT</kbd> Sprint ·{' '}
          <kbd>E</kbd> Interact · <kbd>Q</kbd> Hint · <kbd>H</kbd> Unstuck
        </div>
      </footer>

      {/* INSCRIPTION MODAL */}
      {activeInscription && (
        <dialog
          ref={inscriptionDialogRef}
          className="temple-modal-overlay game-modal-overlay"
          aria-label={activeInscription.title}
          onCancel={(event) => {
            event.preventDefault()
            setActiveInscription(null)
          }}
          onClick={(event) => { if (event.target === event.currentTarget) setActiveInscription(null) }}
        >
          <article className="temple-lore-card">
            <div className="lore-header">
              <span className="lore-era">{activeInscription.era}</span>
              <h2>{activeInscription.title}</h2>
              <p className="lore-sub">{activeInscription.subtitle}</p>
            </div>
            <div className="lore-body">
              {activeInscription.translation.map((p, idx) => (
                <p key={idx} className="translation-paragraph">{p}</p>
              ))}
              <div className="lore-insight">
                <strong>ARCHAEOLOGICAL INSIGHT:</strong> {activeInscription.insight}
              </div>
            </div>
            <button type="button" className="lore-close-btn" onClick={() => setActiveInscription(null)}>
              Continue Exploring [ESC]
            </button>
          </article>
        </dialog>
      )}

      {/* MASTER CONDUIT PUZZLE OVERLAY */}
      {isPuzzleOpen && (
        <dialog
          ref={puzzleDialogRef}
          className="temple-puzzle-overlay game-modal-overlay"
          aria-label="Master Hydraulic Console"
          onCancel={(event) => { event.preventDefault(); setIsPuzzleOpen(false) }}
        >
          <div className="temple-puzzle-frame">
            <div className="puzzle-frame-head">
              <div>
                <span className="eyebrow">MASTER REGULATOR // DISTRIBUTION CONSOLE</span>
                <h3>Realign the Aqualith Chasm Channels</h3>
              </div>
              <button
                type="button"
                className="puzzle-close-x"
                onClick={() => setIsPuzzleOpen(false)}
              >
                ✕ Return
              </button>
            </div>
            <div className="puzzle-board-wrap">
              <PuzzleBoard
                key={masterPuzzleLevel.id}
                level={masterPuzzleLevel}
                initialRotations={aqState.masterPuzzleRotations}
                onRotationsChange={(masterPuzzleRotations) => {
                  if (!aqStateRef.current.masterActivated) {
                    commitAqState((prev) => ({ ...prev, masterPuzzleRotations }))
                  }
                }}
                hasNextSection={false}
                onComplete={handleMasterPuzzleComplete}
                onNextSection={handleMasterPuzzleComplete}
                onReturnToMap={() => setIsPuzzleOpen(false)}
              />
            </div>
          </div>
        </dialog>
      )}

      {/* RELIC ACQUISITION MODAL */}
      {relicModalOpen && (
        <dialog
          ref={relicDialogRef}
          className="temple-modal-overlay game-modal-overlay"
          aria-label="Aqualith Current Sigil"
          onCancel={(event) => {
            event.preventDefault()
            setRelicModalOpen(false)
          }}
          onClick={(event) => { if (event.target === event.currentTarget) setRelicModalOpen(false) }}
        >
          <article className="temple-relic-card">
            <div className="relic-icon-badge" aria-hidden="true">◇</div>
            <span className="lore-era">CHAPTER 2 RELIC RECOVERED</span>
            <h2>Aqualith Current Sigil</h2>
            <p className="lore-sub">Prism of Still Waters · +500 XP</p>
            <p className="translation-paragraph">
              Twin mountain currents now surge south beneath the Shadow Thicket, pointing directly toward the Silent Reservoir beneath the Forgotten Ruins.
            </p>
            <button
              type="button"
              className="lore-close-btn"
              onClick={() => setRelicModalOpen(false)}
            >
              Accept Current Sigil [ESC]
            </button>
          </article>
        </dialog>
      )}

      <SettingsModal
        isOpen={isSettingsOpen}
        preferences={graphicsPrefs}
        recommendedQuality="medium"
        rendererMode="3d"
        metrics={null}
        onChangePreferences={(next) => {
          setGraphicsPrefs(next)
          saveGraphicsPreferences(next)
        }}
        onSwitchRenderer={(mode) => { if (mode === '2d') onSwitchTo2D() }}
        onRecoverPosition={() => {
          window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyH' }))
          setIsSettingsOpen(false)
        }}
        onClose={() => setIsSettingsOpen(false)}
      />

      <QuestJournal
        isOpen={isJournalOpen}
        quests={quests}
        activeQuestId={activeQuestId}
        storyState={storyState}
        onClose={() => setIsJournalOpen(false)}
        onSelectActiveQuest={() => setIsJournalOpen(false)}
        canReplayMemory={(cid) => cid === 'aqueduct_relic_memory'}
        onReplayCinematic={(cid) => {
          setIsJournalOpen(false)
          replayingRef.current = true
          setActiveCinematicId(cid)
        }}
      />

      {!isCinematicActive && (
        <ContextualDialogueBanner
          dialogue={activeDialogue}
          subtitleSize={audioPrefs.subtitleSize}
          onDismiss={() => setActiveDialogue(null)}
        />
      )}

      {isCinematicActive && (
        <CinematicOverlay
          sequence={activeSequence}
          uiState={cinematicUIState}
          paused={cinematicPaused}
          subtitleSize={audioPrefs.subtitleSize}
          reducedMotion={audioPrefs.reducedMotion}
          onTogglePause={() => setCinematicPaused((p) => !p)}
          onSkip={finishCinematic}
        />
      )}

      <div
        className="temple-fade-curtain"
        style={{ opacity: fadeOpacity, pointerEvents: 'none' }}
      />
    </div>
  )
})

export default WhisperingAqueductTemple3D
