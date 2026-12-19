import { cancelGameTask, gameInterval, gameTimeout } from '../expeditionClock'
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import SceneCanvas from '../settings/SceneCanvas'
import { Physics } from '@react-three/rapier'
import * as THREE from 'three'
import { type ForestRegion } from '../forestData'
import {
  FOG_CELL_SIZE_3D,
  getFogCellKey3D,
  getRegionAt3D,
  type WorldRegionConfig,
} from './worldRegions.ts'
import { CAMP_SITE, DISCOVERY_SITES_PHASE1 } from '../engine/forestMap'
import { initializeLoaders } from '../engine/AssetManager.ts'
import {
  AQUEDUCT_OVERLOOK_POS_3D,
  ASCENDING_WILDS_POS_3D,
  BLACKWATER_BASIN_POS_3D,
  BRIDGE_OF_WINDS_POS_3D,
  CELESTIAL_OBSERVATORY_POS_3D,
  CROWN_OF_CLOUDSPIRE_POS_3D,
  DROWNED_OVERLOOK_POS_3D,
  DROWNED_PANORAMA_POS_3D,
  ETERNAL_GROVE_POS_3D,
  FLOODED_SETTLEMENT_POS_3D,
  FORBIDDEN_THRESHOLD_POS_3D,
  FORGOTTEN_CATACOMBS_POS_3D,
  FORGOTTEN_STREETS_POS_3D,
  GATEWAY_ANCIENTS_POS_3D,
  GIANT_ROOT_TUNNEL_POS_3D,
  GUARDIANS_HALL_POS_3D,
  HOLLOW_LABYRINTH_POS_3D,
  HOLLOW_PEAK_POS_3D,
  LAST_SANCTUARY_POS_3D,
  LOST_CITY_OVERLOOK_POS_3D,
  MONOLITH_ECHOES_POS_3D,
  RESERVOIR_POS_3D,
  SHADOW_CAVE_POS_3D,
  SHADOW_THICKET_ENTRANCE_POS_3D,
  SKYFALL_CASCADE_POS_3D,
  TEMPLE_CURRENTS_POS_3D,
  WATERFALL_CAVE_POS_3D,
  WHISPERING_RAVINE_POS_3D,
  getTerrainHeight3D,
  to2DCoords,
  to3DCoords,
} from '../engine/WorldCoords.ts'
import {
  getAudioMuted,
  getAudioPreferences,
  playAnomalyChime,
  playForestWindGust,
  playMonsoonThunder,
  playWaterSurgeChime,
  toggleAudioMute,
} from '../audioSynth'
import { CINEMATIC_SEQUENCES } from '../cinematics/cinematicData.ts'
import { CinematicCamera, type CinematicUIState } from '../cinematics/CinematicCamera.tsx'
import {
  CinematicOverlay,
  ContextualDialogueBanner,
} from '../cinematics/CinematicOverlay.tsx'
import { CONTEXTUAL_DIALOGUES } from '../story/storyData.ts'
import type {
  CinematicId,
  ContextualDialogue,
  StoryEventId,
  StoryProgressState,
} from '../story/storyTypes.ts'
import { getActiveQuest, getDistanceToQuest } from '../quests/questManager'
import type { Quest } from '../quests/questTypes'
import type { ForestSite, PlayerExplorerState } from '../../types/game'
import {
  detectRecommendedQuality,
  GRAPHICS_PRESETS,
  loadGraphicsPreferences,
  saveGraphicsPreferences,
  type UserGraphicsPreferences,
} from '../settings/GraphicsSettings.ts'
import {
  PerformanceMonitor,
  type PerformanceMetrics,
} from '../settings/PerformanceSettings.ts'
import { PlayerController, type CameraControlState, type PlayerRuntimeState } from '../player/PlayerController.tsx'
import { ThirdPersonCamera } from '../player/ThirdPersonCamera.tsx'
import ForestTerrain from './ForestTerrain.tsx'
import ForestVegetation from './ForestVegetation.tsx'
import ForestWater from './ForestWater.tsx'
import AncientRuins from './AncientRuins.tsx'
import ForestAtmosphere from './ForestAtmosphere.tsx'
import WorldHUD from '../../components/world/WorldHUD'
import MiniMap from '../../components/world/MiniMap'
import InteractiveWorldMap from '../../components/world/InteractiveWorldMap'
import SettingsModal from '../../components/world/SettingsModal'
import MissionDossierDrawer from '../../components/world/MissionDossierDrawer'
import QuestJournal from '../../components/quest/QuestJournal'
import { SilentMeridianPanel } from '../observatory/SilentMeridianPanel.tsx'
import {
  INITIAL_ALIGNMENT, OBSERVATORY_VIEWPOINT, SURVEY_CHART_ID, inSurveyRange, isSurveyAvailable,
  stepDetent, traceSurveyBeam, type SurveyAlignment,
} from '../observatory/silentMeridian.ts'
import type { WorldExpansionSaveData } from '../save/saveManager'
import ThresholdMarkers from '../threshold/ThresholdMarkers'
import { CHAPTER5_LEAD, SOUTHERN_LEAD, type ThresholdProgress, type ThresholdStation } from '../threshold/thresholdProgress'
import { getThresholdAction, getThresholdStation, getThresholdTargets, THRESHOLD_STATIONS } from '../threshold/thresholdWorld'
import '../../components/world/ForestWorld.css'

const IDLE_MAP_POS_3D = { x: 0, z: 0 }

interface WorldViewpointDef {
  id: string
  cinematicId: CinematicId
  title: string
  prompt: string
  pos: { x: number; z: number }
  radius: number
  codexId?: string
}

const WORLD_VIEWPOINTS: WorldViewpointDef[] = [
  {
    id: 'viewpoint_drowned_overlook',
    cinematicId: 'viewpoint_drowned_overlook',
    title: 'DROWNED VALLEY OVERLOOK',
    prompt: 'Press [E] or click to survey the Emerald Cascade Waterfall',
    pos: DROWNED_OVERLOOK_POS_3D,
    radius: 10.5,
    codexId: 'codex_emerald_cascade',
  },
  {
    id: 'viewpoint_waterfall_cave',
    cinematicId: 'viewpoint_waterfall_cave',
    title: 'HIDDEN WATERFALL CAVE',
    prompt: 'Press [E] or click to inspect the Aqualith Hydro-Shrine',
    pos: WATERFALL_CAVE_POS_3D,
    radius: 9.5,
    codexId: 'codex_waterfall_cave',
  },
  {
    id: 'viewpoint_flooded_settlement',
    cinematicId: 'viewpoint_flooded_settlement',
    title: 'FLOODED AQUALITH SETTLEMENT',
    prompt: 'Press [E] or click to survey the Sunken Causeways',
    pos: FLOODED_SETTLEMENT_POS_3D,
    radius: 14,
    codexId: 'codex_flooded_settlement',
  },
  {
    id: 'viewpoint_drowned_panorama',
    cinematicId: 'viewpoint_drowned_panorama',
    title: 'DROWNED VALLEY PANORAMA',
    prompt: 'Press [E] or click to gaze across the Drowned Valley',
    pos: DROWNED_PANORAMA_POS_3D,
    radius: 11,
    codexId: 'codex_emerald_cascade',
  },
  {
    id: 'viewpoint_shadow_thicket_entrance',
    cinematicId: 'viewpoint_shadow_thicket_entrance',
    title: 'THE SHADOW THICKET',
    prompt: 'Press [E] or click to survey the Shadow Thicket entrance',
    pos: SHADOW_THICKET_ENTRANCE_POS_3D,
    radius: 9.5,
    codexId: 'codex_shadow_thicket',
  },
  {
    id: 'viewpoint_giant_root_tunnel',
    cinematicId: 'viewpoint_giant_root_tunnel',
    title: 'GIANT ROOT TUNNEL',
    prompt: 'Press [E] or click to inspect the Giant Root Tunnel',
    pos: GIANT_ROOT_TUNNEL_POS_3D,
    radius: 9.0,
    codexId: 'codex_giant_root_tunnel',
  },
  {
    id: 'viewpoint_whispering_ravine',
    cinematicId: 'viewpoint_whispering_ravine',
    title: 'WHISPERING RAVINE',
    prompt: 'Press [E] or click to survey the Whispering Ravine',
    pos: WHISPERING_RAVINE_POS_3D,
    radius: 10.0,
    codexId: 'codex_whispering_ravine',
  },
  {
    id: 'viewpoint_aqueduct_overlook',
    cinematicId: 'viewpoint_aqueduct_overlook',
    title: 'ANCIENT AQUEDUCT OVERLOOK',
    prompt: 'Press [E] or click to survey the Whispering Aqueduct',
    pos: AQUEDUCT_OVERLOOK_POS_3D,
    radius: 9.5,
    codexId: 'codex_whispering_ravine',
  },
  {
    id: 'viewpoint_hidden_forest_cave',
    cinematicId: 'viewpoint_hidden_forest_cave',
    title: 'HIDDEN FOREST CAVE',
    prompt: 'Press [E] or click to inspect the Shadow Thicket spring grotto',
    pos: SHADOW_CAVE_POS_3D,
    radius: 9.5,
    codexId: 'codex_shadow_cave',
  },
  {
    id: 'viewpoint_gateway_ancients',
    cinematicId: 'viewpoint_gateway_ancients',
    title: 'GATEWAY OF ANCIENTS',
    prompt: 'Press [E] or click to survey the Forgotten Ruins entrance',
    pos: GATEWAY_ANCIENTS_POS_3D,
    radius: 10.0,
    codexId: 'codex_gateway_ancients',
  },
  {
    id: 'viewpoint_forgotten_streets',
    cinematicId: 'viewpoint_forgotten_streets',
    title: 'THE FORGOTTEN STREETS',
    prompt: 'Press [E] or click to survey the ancient stone avenue',
    pos: FORGOTTEN_STREETS_POS_3D,
    radius: 8.5,
    codexId: 'codex_forgotten_streets',
  },
  {
    id: 'viewpoint_guardians_hall',
    cinematicId: 'viewpoint_guardians_hall',
    title: 'HALL OF ANCIENT GUARDIANS',
    prompt: 'Press [E] or click to survey the Guardian Monoliths',
    pos: GUARDIANS_HALL_POS_3D,
    radius: 12.0,
    codexId: 'codex_guardians_hall',
  },
  {
    id: 'viewpoint_temple_currents',
    cinematicId: 'viewpoint_temple_currents',
    title: 'TEMPLE OF CURRENTS',
    prompt: 'Press [E] or click to inspect the ancient water channels',
    pos: TEMPLE_CURRENTS_POS_3D,
    radius: 11.0,
    codexId: 'codex_temple_currents',
  },
  {
    id: 'viewpoint_silent_reservoir',
    cinematicId: 'viewpoint_silent_reservoir',
    title: 'SILENT RESERVOIR ENTRANCE',
    prompt: 'Press [E] or click to survey the Silent Reservoir portal',
    pos: { x: RESERVOIR_POS_3D.x, z: RESERVOIR_POS_3D.z + 13.8 },
    radius: 7.5,
    codexId: 'codex_silent_reservoir_portal',
  },
  {
    id: 'viewpoint_lost_city_overlook',
    cinematicId: 'viewpoint_lost_city_overlook',
    title: 'LOST CITY OVERLOOK',
    prompt: 'Press [E] or click to survey the Forgotten Ruins panorama',
    pos: LOST_CITY_OVERLOOK_POS_3D,
    radius: 10.5,
    codexId: 'codex_lost_city_overlook',
  },
  {
    id: 'viewpoint_ascending_wilds',
    cinematicId: 'viewpoint_ascending_wilds',
    title: 'THE ASCENDING WILDS',
    prompt: 'Press [E] or click to survey the Cloudspire ascent',
    pos: ASCENDING_WILDS_POS_3D,
    radius: 10.0,
    codexId: 'codex_ascending_wilds',
  },
  {
    id: 'viewpoint_bridge_of_winds',
    cinematicId: 'viewpoint_bridge_of_winds',
    title: 'THE BRIDGE OF WINDS',
    prompt: 'Press [E] or click to survey the mountain ravine suspension bridge',
    pos: BRIDGE_OF_WINDS_POS_3D,
    radius: 10.5,
    codexId: 'codex_bridge_of_winds',
  },
  {
    id: 'viewpoint_skyfall_cascade',
    cinematicId: 'viewpoint_skyfall_cascade',
    title: 'THE SKYFALL CASCADE',
    prompt: 'Press [E] or click to survey the alpine waterfall',
    pos: SKYFALL_CASCADE_POS_3D,
    radius: 11.5,
    codexId: 'codex_skyfall_cascade',
  },
  {
    id: 'viewpoint_hollow_peak',
    cinematicId: 'viewpoint_hollow_peak',
    title: 'THE HOLLOW PEAK',
    prompt: 'Press [E] or click to inspect the mountain grotto',
    pos: HOLLOW_PEAK_POS_3D,
    radius: 9.5,
    codexId: 'codex_hollow_peak',
  },
  {
    id: 'viewpoint_celestial_observatory',
    cinematicId: 'viewpoint_celestial_observatory',
    title: 'THE CELESTIAL OBSERVATORY',
    prompt: 'Press [E] or click to inspect the Aqualith astronomical rings',
    pos: CELESTIAL_OBSERVATORY_POS_3D,
    radius: 12.0,
    codexId: 'codex_celestial_observatory',
  },
  {
    id: 'viewpoint_crown_of_cloudspire',
    cinematicId: 'viewpoint_crown_of_cloudspire',
    title: 'THE CROWN OF CLOUDSPIRE',
    prompt: 'Press [E] or click to survey the entire Forgotten Basin',
    pos: CROWN_OF_CLOUDSPIRE_POS_3D,
    radius: 10.5,
    codexId: 'codex_crown_of_cloudspire',
  },
  {
    id: 'viewpoint_forbidden_threshold',
    cinematicId: 'viewpoint_forbidden_threshold',
    title: 'THE FORBIDDEN THRESHOLD',
    prompt: 'Press [E] or click to inspect the Abyssal Wilds gate',
    pos: FORBIDDEN_THRESHOLD_POS_3D,
    radius: 9.5,
    codexId: 'codex_forbidden_threshold',
  },
  {
    id: 'viewpoint_eternal_grove',
    cinematicId: 'viewpoint_eternal_grove',
    title: 'THE ETERNAL GROVE',
    prompt: 'Press [E] or click to examine the primeval shrine',
    pos: ETERNAL_GROVE_POS_3D,
    radius: 10.0,
    codexId: 'codex_eternal_grove',
  },
  {
    id: 'viewpoint_hollow_labyrinth',
    cinematicId: 'viewpoint_hollow_labyrinth',
    title: 'THE HOLLOW LABYRINTH',
    prompt: 'Press [E] or click to survey the stone maze',
    pos: HOLLOW_LABYRINTH_POS_3D,
    radius: 10.0,
    codexId: 'codex_hollow_labyrinth',
  },
  {
    id: 'viewpoint_blackwater_basin',
    cinematicId: 'viewpoint_blackwater_basin',
    title: 'THE BLACKWATER BASIN',
    prompt: 'Press [E] or click to survey the sunken lagoon',
    pos: BLACKWATER_BASIN_POS_3D,
    radius: 11.5,
    codexId: 'codex_blackwater_basin',
  },
  {
    id: 'viewpoint_monolith_echoes',
    cinematicId: 'viewpoint_monolith_echoes',
    title: 'THE MONOLITH OF ECHOES',
    prompt: 'Press [E] or click to inspect the resonant obelisk',
    pos: MONOLITH_ECHOES_POS_3D,
    radius: 10.0,
    codexId: 'codex_monolith_echoes',
  },
  {
    id: 'viewpoint_forgotten_catacombs',
    cinematicId: 'viewpoint_forgotten_catacombs',
    title: 'THE FORGOTTEN CATACOMBS',
    prompt: 'Press [E] or click to inspect the sealed vault',
    pos: FORGOTTEN_CATACOMBS_POS_3D,
    radius: 9.5,
    codexId: 'codex_forgotten_catacombs',
  },
  {
    id: 'viewpoint_last_sanctuary',
    cinematicId: 'viewpoint_last_sanctuary',
    title: 'THE LAST SANCTUARY',
    prompt: 'Press [E] or click to survey the southern citadel',
    pos: LAST_SANCTUARY_POS_3D,
    radius: 12.0,
    codexId: 'codex_last_sanctuary',
  },
]

export interface ForestWorld3DProps {
  threshold?: ThresholdProgress
  southernTarget?: 'catacombs' | 'sanctuary'
  southernObjective?: string
  thresholdPanelOpen?: boolean
  onThresholdStation?: (station: ThresholdStation) => void
  onReplaySentinel?: () => void
  playerState: PlayerExplorerState
  quests: Quest[]
  activeQuestId: string | null
  storyState?: StoryProgressState
  getMissionLockReason: (locationId: number) => string | null
  surveyAlignment?: SurveyAlignment
  onChangeSurveyAlignment: React.Dispatch<React.SetStateAction<SurveyAlignment | undefined>>
  onUnlockDiscovery: (id: string) => void
  worldExpansion?: WorldExpansionSaveData
  activeCinematicId?: CinematicId | null
  isActive?: boolean
  positionRef: React.RefObject<Pick<PlayerExplorerState, 'x' | 'y' | 'stamina'> | null>
  onUpdatePlayerState: React.Dispatch<React.SetStateAction<PlayerExplorerState>>
  onLaunchMission: (site: ForestSite) => void
  onDiscoverQuest: (siteId: string) => void
  onSelectActiveQuest: (questId: string) => void
  onTriggerStoryEvent?: (
    eventId: StoryEventId,
    payload?: { inscriptionId?: string; codexId?: string; memoryId?: string }
  ) => void
  onExploreFogCells?: (cells: string[]) => void
  onDiscoverRegion?: (regionId: string) => void
  onDiscoverViewpoint?: (viewpointId: string) => void
  onAddWaypoint?: (wp: { id: string; label: string; x3d: number; z3d: number }) => void
  onRemoveWaypoint?: (id: string) => void
  onStartCinematic?: (id: CinematicId) => void
  onCompleteCinematic?: (id: CinematicId) => void
  onExitToMenu: () => void
  onOpenMap: () => void
  onSwitchTo2D?: () => void
}

// The renderer owns this mutable counter object across React renders.
function collectPasses(info: THREE.WebGLRenderer['info']) {
  const previous = info.autoReset
  info.autoReset = false
  return () => {
    info.autoReset = previous
    info.reset()
  }
}

interface SceneTelemetryBridgeProps {
  isActive: boolean
  assetsReadySeq: number
  adaptiveQuality: boolean
  baseDprMax: number
  runtimeRef: React.RefObject<PlayerRuntimeState>
  playerPosVecRef: React.MutableRefObject<THREE.Vector3>
  cameraPosVecRef: React.MutableRefObject<THREE.Vector3>
  perfMonitor: PerformanceMonitor
  emitMetrics: boolean
  onMetricsUpdate: (metrics: PerformanceMetrics) => void
}

const SceneTelemetryBridge = memo(function SceneTelemetryBridge({
  isActive,
  assetsReadySeq,
  adaptiveQuality,
  baseDprMax,
  runtimeRef,
  playerPosVecRef,
  cameraPosVecRef,
  perfMonitor,
  emitMetrics,
  onMetricsUpdate,
}: SceneTelemetryBridgeProps) {
  const { camera, gl, scene } = useThree()
  const compiledSeqRef = useRef(0)
  const adaptiveDprRef = useRef(baseDprMax)
  const adaptiveTickRef = useRef(0)
  const sampling = useRef(false)
  useEffect(() => {
    const restore = collectPasses(gl.info)
    const reset = () => { sampling.current = false }
    reset()
    document.addEventListener('visibilitychange', reset)
    return () => {
      document.removeEventListener('visibilitychange', reset)
      restore()
    }
  }, [gl, isActive, baseDprMax])

  useEffect(() => {
    if (!isActive || assetsReadySeq < 2 || compiledSeqRef.current >= assetsReadySeq) return
    const raf = requestAnimationFrame(() => {
      try {
        gl.compile(scene, camera)
        compiledSeqRef.current = assetsReadySeq
      } catch {
        // Non-fatal if scene is mid-suspend
      }
    })
    return () => cancelAnimationFrame(raf)
  }, [isActive, assetsReadySeq, gl, scene, camera])

  useEffect(() => {
    adaptiveDprRef.current = baseDprMax
    gl.setPixelRatio(baseDprMax)
  }, [baseDprMax, gl])

  useFrame((_, delta) => {
    if (!isActive) return
    playerPosVecRef.current.copy(runtimeRef.current.position3D)
    cameraPosVecRef.current.copy(camera.position)

    // Read the previous complete frame, including composer passes.
    const { calls, triangles } = gl.info.render
    gl.info.reset()
    if (document.hidden) return
    if (!sampling.current) {
      sampling.current = true
      return
    }
    perfMonitor.recordFrame(delta * 1000)

    if (adaptiveQuality) {
      adaptiveTickRef.current = (adaptiveTickRef.current + 1) % 60
      if (adaptiveTickRef.current === 0) {
        const m = perfMonitor.getMetrics()
        const cur = adaptiveDprRef.current
        let next = cur
        if (m.p95FrameTimeMs > 42 && cur > 0.75) {
          next = Math.max(0.75, Number((cur - 0.1).toFixed(2)))
        } else if (m.p95FrameTimeMs < 24 && cur < baseDprMax) {
          next = Math.min(baseDprMax, Number((cur + 0.08).toFixed(2)))
        }
        if (next !== cur) {
          adaptiveDprRef.current = next
          gl.setPixelRatio(next)
        }
      }
    }

    if (emitMetrics && perfMonitor.shouldEmitUpdate(performance.now(), 500)) {
      onMetricsUpdate(
        perfMonitor.getMetrics(calls, triangles)
      )
    }
  })

  return null
})

const ForestWorld3D = memo(function ForestWorld3D({
  threshold,
  southernTarget,
  southernObjective,
  thresholdPanelOpen,
  onThresholdStation,
  onReplaySentinel,
  playerState,
  quests,
  activeQuestId,
  storyState,
  getMissionLockReason,
  surveyAlignment = INITIAL_ALIGNMENT,
  onChangeSurveyAlignment,
  onUnlockDiscovery,
  worldExpansion,
  activeCinematicId = null,
  isActive = true,
  positionRef,
  onUpdatePlayerState,
  onLaunchMission,
  onDiscoverQuest,
  onSelectActiveQuest,
  onTriggerStoryEvent,
  onExploreFogCells,
  onDiscoverRegion,
  onDiscoverViewpoint,
  onAddWaypoint,
  onRemoveWaypoint,
  onStartCinematic,
  onCompleteCinematic,
  onExitToMenu,
  onOpenMap,
  onSwitchTo2D,
}: ForestWorld3DProps) {
  void onOpenMap
  const [cinematicPaused, setCinematicPaused] = useState(false)
  const [cinematicUIState, setCinematicUIState] = useState<CinematicUIState | null>(null)
  const [activeDialogue, setActiveDialogue] = useState<ContextualDialogue | null>(null)
  const [nearThresholdStation, setNearThresholdStation] = useState<ThresholdStation | null>(null)
  const nearThresholdRef = useRef<ThresholdStation | null>(null)
  const [nearViewpointDef, setNearViewpointDef] = useState<WorldViewpointDef | null>(null)
  const nearViewpointRef = useRef<WorldViewpointDef | null>(null)
  const [isWorldMapOpen, setIsWorldMapOpen] = useState(false)
  const exploredCellsRef = useRef<Set<string>>(new Set(worldExpansion?.exploredChunks ?? []))
  const discoveredViewpointsRef = useRef<Set<string>>(
    new Set(worldExpansion?.discoveredViewpoints ?? [])
  )
  const lastRegionIdRef = useRef<string>(worldExpansion?.currentRegionId ?? 'verdant_woods')
  const audioPrefs = getAudioPreferences()
  const activeSequence = activeCinematicId ? CINEMATIC_SEQUENCES[activeCinematicId] : null
  const isCinematicActive = Boolean(isActive && activeSequence)

  const showDialogue = useCallback((dlg: ContextualDialogue | undefined) => {
    if (!dlg) return
    setActiveDialogue(dlg)
  }, [])

  useEffect(() => {
    if (!activeDialogue) return
    const timer = gameTimeout(() => setActiveDialogue(null), activeDialogue.durationMs)
    return () => cancelGameTask(timer)
  }, [activeDialogue])

  const finishCinematic = useCallback(() => {
    if (!activeCinematicId) return
    const finishedId = activeCinematicId
    setCinematicPaused(false)
    setCinematicUIState(null)
    onCompleteCinematic?.(finishedId)
    if (finishedId === 'opening_prologue') {
      showDialogue(CONTEXTUAL_DIALOGUES.campsite_crystal)
    } else if (finishedId === 'forest_return_epilogue') {
      showDialogue(CONTEXTUAL_DIALOGUES.forest_return)
    }
  }, [activeCinematicId, onCompleteCinematic, showDialogue])
  const recommendedQuality = useMemo(() => detectRecommendedQuality(), [])
  const [graphicsPrefs, setGraphicsPrefs] = useState<UserGraphicsPreferences>(() =>
    loadGraphicsPreferences()
  )
  useEffect(() => {
    const sync = () => setGraphicsPrefs(loadGraphicsPreferences())
    window.addEventListener('atlas-settings', sync)
    return () => window.removeEventListener('atlas-settings', sync)
  }, [])
  const preset = GRAPHICS_PRESETS[graphicsPrefs.quality]

  const [rendererReady, setRendererReady] = useState(false)
  const [assetsReadySeq, setAssetsReadySeq] = useState(0)
  const handleSubAssetsReady = useCallback(() => {
    setAssetsReadySeq((n) => n + 1)
  }, [])
  const [isRaining, setIsRaining] = useState(false)
  const [isAudioMuted, setIsAudioMuted] = useState(() => getAudioMuted())
  const [showTouchControls, setShowTouchControls] = useState(false)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isJournalOpen, setIsJournalOpen] = useState(false)
  const [activeDossierSite, setActiveDossierSite] = useState<ForestSite | null>(null)
  const [surveyOpen, setSurveyOpen] = useState(false)
  const [nearSurvey, setNearSurvey] = useState(false)
  const nearSurveyRef = useRef(false)
  const surveyButtonRef = useRef<HTMLButtonElement>(null)
  const surveyEligible = isSurveyAvailable(storyState)
  const surveyRecorded = storyState?.unlockedCodexIds.includes(SURVEY_CHART_ID) ?? false
  const surveyBeam = useMemo(() => traceSurveyBeam(surveyAlignment), [surveyAlignment])
  const modalLocked = !isActive || isSettingsOpen || isJournalOpen || isWorldMapOpen ||
    Boolean(activeDossierSite) || surveyOpen || thresholdPanelOpen
  const [discoveryToast, setDiscoveryToast] = useState<{ name: string; title: string } | null>(
    null
  )

  // Throttled HUD states (never updated inside raw 60 FPS loop except <= 10Hz)
  const [stamina, setStamina] = useState(playerState.stamina ?? 100)
  const [nearbySite, setNearbySite] = useState<ForestSite | null>(null)
  const [canInteract, setCanInteract] = useState(false)
  const [coordinates, setCoordinates] = useState(
    `Grid [${Math.round(playerState.x ?? CAMP_SITE.x)}, ${Math.round(
      playerState.y ?? CAMP_SITE.y
    )}] · 3D Valley`
  )
  const [currentRegion, setCurrentRegion] = useState<ForestRegion | WorldRegionConfig | null>(() => {
    const start3D = to3DCoords(playerState.x ?? CAMP_SITE.x, playerState.y ?? CAMP_SITE.y)
    return getRegionAt3D(start3D.x, start3D.z)
  })
  const [playerPos3D, setPlayerPos3D] = useState<{ x: number; z: number }>(() =>
    to3DCoords(playerState.x ?? CAMP_SITE.x, playerState.y ?? CAMP_SITE.y)
  )
  const [nearestSiteInfo, setNearestSiteInfo] = useState<{
    name: string
    distMeters: number
    directionDeg: number
  } | null>(null)
  const [questDistance, setQuestDistance] = useState<number | null>(null)
  const [miniMapState, setMiniMapState] = useState<{
    pos2D: { x: number; y: number }
    facingYaw: number
  }>({
    pos2D: {
      x: playerState.x ?? CAMP_SITE.x,
      y: playerState.y ?? CAMP_SITE.y,
    },
    facingYaw: -1.15,
  })
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null)

  const perfMonitor = useMemo(() => new PerformanceMonitor(), [])
  const sites = useMemo<ForestSite[]>(
    () =>
      DISCOVERY_SITES_PHASE1.map((site) => ({
        ...site,
        status:
          playerState.completedSiteIds.includes(site.id) ||
          playerState.relics.includes(site.rewards.relicName)
            ? 'restored'
            : 'hidden',
      })),
    [playerState.completedSiteIds, playerState.relics]
  )
  const restoredSiteIds = useMemo(
    () => sites.filter((s) => s.status === 'restored').map((s) => s.id),
    [sites]
  )
  const activeQuest = useMemo(
    () => getActiveQuest(quests, activeQuestId),
    [quests, activeQuestId]
  )

  const runtimeRef = useRef<PlayerRuntimeState>({
    position3D: new THREE.Vector3(),
    facingYaw: -1.15,
    horizontalSpeed: 0,
    verticalVelocity: 0,
    grounded: true,
    stamina: playerState.stamina ?? 100,
    isSprinting: false,
    isInspecting: false,
    inWater: false,
    bodyHandle: null,
  })
  const cameraControlRef = useRef<CameraControlState>({
    yaw: -1.15,
    pitch: 0.19,
    distance: 6.8,
    highAngleView: false,
  })
  const playerPosVecRef = useRef(new THREE.Vector3())
  const cameraPosVecRef = useRef(new THREE.Vector3(0, 12, 12))
  const virtualKeysRef = useRef<Record<string, boolean>>({})
  const joystickVectorRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 })

  const initialSpawnPos2D = useMemo(
    () => ({
      x: playerState.x ?? CAMP_SITE.x,
      y: playerState.y ?? CAMP_SITE.y,
    }),
    // Fixed on initial mount so runtime state syncs do not recreate PlayerController props
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  )
  const lastHudSyncRef = useRef({
    stamina: Math.round(playerState.stamina ?? 100),
    x2d: Math.round(playerState.x ?? CAMP_SITE.x),
    y2d: Math.round(playerState.y ?? CAMP_SITE.y),
    x3d: 0,
    z3d: 0,
    yaw: -1.15,
    mapTickMs: 0,
    nearestName: '',
    nearestDist: -1,
    nearestDeg: 999,
    questDist: -1 as number | null,
  })
  const discoveredIdsRef = useRef<Set<string>>(
    new Set(
      quests.filter((q) => q.state !== 'locked').map((q) => q.siteId)
    )
  )
  const nearbySiteRef = useRef<ForestSite | null>(null)
  const canInteractRef = useRef(false)
  const sitesRef = useRef(sites)
  const activeQuestRef = useRef(activeQuest)
  const onUpdatePlayerStateRef = useRef(onUpdatePlayerState)
  const onDiscoverQuestRef = useRef(onDiscoverQuest)

  useEffect(() => {
    sitesRef.current = sites
    activeQuestRef.current = activeQuest
    onUpdatePlayerStateRef.current = onUpdatePlayerState
    onDiscoverQuestRef.current = onDiscoverQuest
  }, [sites, activeQuest, onUpdatePlayerState, onDiscoverQuest])

  const handleUpdatePrefs = useCallback((next: UserGraphicsPreferences) => {
    setGraphicsPrefs(next)
    saveGraphicsPreferences(next)
  }, [])

  const syncPositionToAppState = useCallback(() => {
    const latest = positionRef.current
    if (latest) onUpdatePlayerStateRef.current((prev) => ({ ...prev, ...latest }))
  }, [positionRef])

  // Auto-dismiss discovery toast
  useEffect(() => {
    if (!discoveryToast) return
    const timer = gameTimeout(() => setDiscoveryToast(null), 4800)
    return () => cancelGameTask(timer)
  }, [discoveryToast])

  // Ambient wind chimes
  useEffect(() => {
    const windTimer = gameInterval(() => {
      if (!isRaining && Math.random() < 0.4) {
        playForestWindGust()
      }
    }, 18000)
    return () => cancelGameTask(windTimer)
  }, [isRaining])

  // Global world hotkeys (UI modals & toggles — only active when world screen is shown)
  useEffect(() => {
    if (!isActive || surveyOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return
      }
      if (e.code === 'KeyG' && !e.repeat && !modalLocked && !isCinematicActive) {
        setIsSettingsOpen(true)
      } else if (e.code === 'F3' && !e.repeat) {
        e.preventDefault()
        setGraphicsPrefs((prev) => {
          const next = {
            ...prev,
            showPerformanceMetrics: !prev.showPerformanceMetrics,
          }
          saveGraphicsPreferences(next)
          return next
        })
      } else if (e.code === 'KeyR' && !e.repeat && !modalLocked && !isCinematicActive) {
        setIsRaining((prev) => {
          const next = !prev
          if (next) playMonsoonThunder()
          return next
        })
      } else if (e.code === 'KeyJ' && !e.repeat && !modalLocked && !isCinematicActive) {
        setIsJournalOpen(true)
      } else if (e.code === 'KeyM' && !e.repeat && !modalLocked && !isCinematicActive) {
        syncPositionToAppState()
        setIsWorldMapOpen(true)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isActive, isCinematicActive, modalLocked, syncPositionToAppState, surveyOpen])

  useEffect(() => {
    if (modalLocked || isCinematicActive) {
      virtualKeysRef.current = {}
      joystickVectorRef.current = { x: 0, y: 0 }
    }
  }, [isCinematicActive, modalLocked])

  const discoverViewpoint = useCallback((vp: WorldViewpointDef) => {
    if (!discoveredViewpointsRef.current.has(vp.id)) {
      discoveredViewpointsRef.current.add(vp.id)
      onDiscoverViewpoint?.(vp.id)
    }
    if (vp.codexId) onUnlockDiscovery(vp.codexId)
  }, [onDiscoverViewpoint, onUnlockDiscovery])

  const handlePanorama = useCallback(() => {
    const vp = nearViewpointRef.current
    if (modalLocked || isCinematicActive || !vp) return
    discoverViewpoint(vp)
    onStartCinematic?.(vp.cinematicId)
  }, [modalLocked, isCinematicActive, discoverViewpoint, onStartCinematic])

  const handleSurveyInspect = useCallback(() => {
    if (modalLocked || isCinematicActive || !surveyEligible ||
      !inSurveyRange(runtimeRef.current.position3D)) return false
    syncPositionToAppState()
    setSurveyOpen(true)
    return true
  }, [modalLocked, isCinematicActive, surveyEligible, syncPositionToAppState])

  const closeSurvey = useCallback(() => {
    setSurveyOpen(false)
    requestAnimationFrame(() => {
      if (document.activeElement === document.body) surveyButtonRef.current?.focus()
    })
  }, [])

  const handleInspect = useCallback(() => {
    if (modalLocked || isCinematicActive || handleSurveyInspect()) return
    const pos = runtimeRef.current.position3D
    const station = threshold ? getThresholdStation(pos.x, pos.z, pos.y) : null
    if (station) {
      syncPositionToAppState()
      onThresholdStation?.(station)
    } else if (nearbySiteRef.current && canInteractRef.current) {
      setActiveDossierSite(nearbySiteRef.current)
    } else {
      handlePanorama()
    }
  }, [modalLocked, isCinematicActive, handleSurveyInspect, handlePanorama, threshold, syncPositionToAppState, onThresholdStation])

  const handleVirtualKeyDown = useCallback((code: string) => {
    if (modalLocked || isCinematicActive) return
    if (code === 'KeyE') handleInspect()
    else virtualKeysRef.current[code] = true
  }, [modalLocked, isCinematicActive, handleInspect])

  const handleVirtualKeyUp = useCallback((code: string) => {
    virtualKeysRef.current[code] = false
  }, [])

  const handleTelemetryTick = useCallback(
    (tick: {
      x3d: number
      y3d: number
      z3d: number
      facingYaw: number
      stamina: number
      speed: number
      grounded: boolean
    }) => {
      const pos2D = to2DCoords(tick.x3d, tick.z3d)
      positionRef.current = { x: Math.round(pos2D.x), y: Math.round(pos2D.y), stamina: Math.round(tick.stamina) }

      const southern = threshold ? getThresholdStation(tick.x3d, tick.z3d, tick.y3d) : null
      if (nearThresholdRef.current !== southern) {
        nearThresholdRef.current = southern
        setNearThresholdStation(southern)
      }

      const surveyInRange = inSurveyRange(runtimeRef.current.position3D)
      if (nearSurveyRef.current !== surveyInRange) {
        nearSurveyRef.current = surveyInRange
        setNearSurvey(surveyInRange)
      }

      const hud = lastHudSyncRef.current
      const roundSta = Math.round(tick.stamina)
      if (roundSta !== hud.stamina) {
        hud.stamina = roundSta
        setStamina(roundSta)
      }
      const rx2d = Math.round(pos2D.x)
      const ry2d = Math.round(pos2D.y)
      if (rx2d !== hud.x2d || ry2d !== hud.y2d) {
        hud.x2d = rx2d
        hud.y2d = ry2d
        setCoordinates(`Grid [${rx2d}, ${ry2d}] · 3D Valley`)
      }

      const nowMs = performance.now()
      const movedDist = Math.hypot(tick.x3d - hud.x3d, tick.z3d - hud.z3d)
      const turnedRad = Math.abs(tick.facingYaw - hud.yaw)
      if ((movedDist >= 0.45 || turnedRad >= 0.05) && nowMs - hud.mapTickMs >= 200) {
        hud.x3d = tick.x3d
        hud.z3d = tick.z3d
        hud.yaw = tick.facingYaw
        hud.mapTickMs = nowMs
        setMiniMapState({ pos2D, facingYaw: tick.facingYaw })
        setPlayerPos3D({ x: tick.x3d, z: tick.z3d })
      }

      // 6-Region open-world banner & discovery tracking
      const region = getRegionAt3D(tick.x3d, tick.z3d)
      setCurrentRegion((prev) => (prev?.id === region.id ? prev : region))
      if (region.id !== lastRegionIdRef.current) {
        lastRegionIdRef.current = region.id
        onDiscoverRegion?.(region.id)
      }

      // Fog-of-War 30m cell reveal within 45m radius
      const newlyExplored: string[] = []
      for (let dx = -FOG_CELL_SIZE_3D; dx <= FOG_CELL_SIZE_3D; dx += FOG_CELL_SIZE_3D) {
        for (let dz = -FOG_CELL_SIZE_3D; dz <= FOG_CELL_SIZE_3D; dz += FOG_CELL_SIZE_3D) {
          const cx = tick.x3d + dx
          const cz = tick.z3d + dz
          const key = getFogCellKey3D(cx, cz)
          if (!exploredCellsRef.current.has(key)) {
            exploredCellsRef.current.add(key)
            newlyExplored.push(key)
          }
        }
      }
      if (newlyExplored.length > 0) {
        onExploreFogCells?.(newlyExplored)
      }

      // Discovery & Ruin interaction checks
      let foundNearby: ForestSite | null = null
      let canAct = false
      for (const site of sitesRef.current) {
        const d2d = Math.hypot(
          pos2D.x - site.worldPosition.x,
          pos2D.y - site.worldPosition.y
        )
        if (d2d <= site.discoveryRadius) {
          foundNearby = site
          if (!discoveredIdsRef.current.has(site.id)) {
            discoveredIdsRef.current.add(site.id)
            playAnomalyChime()
            setDiscoveryToast({ name: site.name, title: site.title })
            onDiscoverQuestRef.current(site.id)
            if (site.id === 'site_sunken_gate') {
              onTriggerStoryEvent?.('ancient_site_discovered', {
                codexId: 'codex_sunken_gate_site',
              })
              showDialogue(CONTEXTUAL_DIALOGUES.temple_entrance)
            }
          }
          if (d2d <= site.interactionRadius) {
            canAct = true
          }
          break
        }
      }

      if (
        (foundNearby?.id ?? null) !== (nearbySiteRef.current?.id ?? null) ||
        canAct !== canInteractRef.current
      ) {
        nearbySiteRef.current = foundNearby
        canInteractRef.current = canAct
        setNearbySite(foundNearby)
        setCanInteract(canAct)
      }

      // Live screen-relative 3D compass toward closest unawakened site
      const camYaw = cameraControlRef.current.yaw
      const cfx = -Math.sin(camYaw)
      const cfz = -Math.cos(camYaw)
      const crx = Math.cos(camYaw)
      const crz = -Math.sin(camYaw)

      let closestSite: ForestSite | null = null
      let closestDist2D = Infinity
      for (const s of sitesRef.current) {
        if (s.status === 'restored') continue
        const d = Math.hypot(s.worldPosition.x - pos2D.x, s.worldPosition.y - pos2D.y)
        if (d < closestDist2D) {
          closestDist2D = d
          closestSite = s
        }
      }

      const target = threshold && tick.z3d > 42
        ? tick.z3d < 141 && !threshold.entered ? 'approach' : getThresholdTargets(threshold, southernTarget)[0]
        : null
      const mark = target ? THRESHOLD_STATIONS[target] : null
      const targetPos = mark?.position ?? (closestSite ? to3DCoords(closestSite.worldPosition.x, closestSite.worldPosition.y) : null)
      const targetName = mark?.name ?? closestSite?.name
      if (targetPos && targetName) {
        const { x: sx3d, z: sz3d } = targetPos
        const dx3 = sx3d - tick.x3d
        const dz3 = sz3d - tick.z3d
        const distMeters = Math.round(Math.hypot(dx3, dz3))
        const fwdComp = dx3 * cfx + dz3 * cfz
        const rgtComp = dx3 * crx + dz3 * crz
        const directionDeg = Math.round((Math.atan2(rgtComp, fwdComp) * 180) / Math.PI / 4) * 4
        if (
          targetName !== hud.nearestName ||
          distMeters !== hud.nearestDist ||
          directionDeg !== hud.nearestDeg
        ) {
          hud.nearestName = targetName
          hud.nearestDist = distMeters
          hud.nearestDeg = directionDeg
          setNearestSiteInfo({
            name: targetName,
            distMeters,
            directionDeg,
          })
        }
      } else if (hud.nearestName !== '') {
        hud.nearestName = ''
        hud.nearestDist = -1
        setNearestSiteInfo(null)
      }

      // Active quest distance tracker
      const aq = activeQuestRef.current
      const nextQDist = aq ? getDistanceToQuest(pos2D.x, pos2D.y, aq, sitesRef.current) : null
      if (nextQDist !== hud.questDist) {
        hud.questDist = nextQDist
        setQuestDistance(nextQDist)
      }

      // Drowned Valley & World Viewpoint proximity check
      let foundVp: WorldViewpointDef | null = null
      for (const vp of WORLD_VIEWPOINTS) {
        if (Math.hypot(tick.x3d - vp.pos.x, tick.z3d - vp.pos.z) < vp.radius) {
          foundVp = vp
          break
        }
      }
      if ((foundVp?.id ?? null) !== (nearViewpointRef.current?.id ?? null)) {
        nearViewpointRef.current = foundVp
        setNearViewpointDef(foundVp)
        if (foundVp) discoverViewpoint(foundVp)
      }
    },
    [showDialogue, onTriggerStoryEvent, onDiscoverRegion, onExploreFogCells, discoverViewpoint, positionRef, threshold, southernTarget]
  )

  const handleRecoverPosition = useCallback(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyH' }))
  }, [])

  const handleOpenMapModal = useCallback(() => {
    syncPositionToAppState()
    setIsWorldMapOpen(true)
  }, [syncPositionToAppState])

  const handleCloseMapModal = useCallback(() => setIsWorldMapOpen(false), [])
  const handleAddCustomWaypoint = useCallback(
    (wp: { id: string; label: string; x3d: number; z3d: number }) => {
      onAddWaypoint?.(wp)
    },
    [onAddWaypoint]
  )
  const handleRemoveCustomWaypoint = useCallback(
    (id: string) => {
      onRemoveWaypoint?.(id)
    },
    [onRemoveWaypoint]
  )
  const handleToggleAudioMuted = useCallback(() => {
    setIsAudioMuted(toggleAudioMute())
  }, [])
  const handleToggleRainWeather = useCallback(() => {
    setIsRaining((prev) => {
      const next = !prev
      if (next) playMonsoonThunder()
      return next
    })
  }, [])
  const handleExitWorld = useCallback(() => {
    syncPositionToAppState()
    onExitToMenu()
  }, [syncPositionToAppState, onExitToMenu])
  const handleOpenJournalModal = useCallback(() => setIsJournalOpen(true), [])
  const handleOpenSettingsModal = useCallback(() => setIsSettingsOpen(true), [])
  const handleToggleTouchPad = useCallback(() => setShowTouchControls((p) => !p), [])
  const handleJoystickMove = useCallback((x: number, y: number) => {
    joystickVectorRef.current = { x, y }
  }, [])

  return (
    <div className="forest-world-container forest-3d-container">
      {/* FULL-SCREEN PERSISTENT HARDWARE-ACCELERATED 3D SCENE */}
      <SceneCanvas
        className="forest-canvas forest-3d-canvas"
        active={isActive}
        contentReady={rendererReady && assetsReadySeq >= 2}
        frameloop={isActive && (!modalLocked || surveyOpen) ? 'always' : 'demand'}
        shadows={preset.shadowsEnabled}
        dpr={preset.dpr}
        camera={{ fov: 50, near: 0.2, far: 340, position: [-95, 16, -92] }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
        }}
        onCreated={({ gl }) => {
          initializeLoaders(gl)
          setRendererReady(true)
        }}
      >
        {rendererReady && (
          <>
            <SceneTelemetryBridge
              isActive={isActive && (!modalLocked || surveyOpen)}
              assetsReadySeq={assetsReadySeq}
              adaptiveQuality={Boolean(graphicsPrefs.adaptiveQuality)}
              baseDprMax={preset.dpr[1]}
              runtimeRef={runtimeRef}
              playerPosVecRef={playerPosVecRef}
              cameraPosVecRef={cameraPosVecRef}
              perfMonitor={perfMonitor}
              emitMetrics={Boolean(graphicsPrefs.showPerformanceMetrics || isSettingsOpen)}
              onMetricsUpdate={setMetrics}
            />

            <ForestAtmosphere
              preset={preset}
              brightness={graphicsPrefs.brightness}
              isRaining={isRaining}
              playerPosRef={playerPosVecRef}
            />

            <Physics timeStep={1 / 60} gravity={[0, -20, 0]} paused={!isActive}>
              <ForestTerrain low={preset.id === 'low'} />
              <ForestVegetation
                preset={preset}
                playerPosRef={playerPosVecRef}
                cameraPosRef={cameraPosVecRef}
                onAssetsReady={handleSubAssetsReady}
              />
              <ForestWater
                preset={preset}
                restoredSiteIds={restoredSiteIds}
                playerPosRef={playerPosVecRef}
              />
              <AncientRuins low={preset.id === 'low'}
                restoredSiteIds={restoredSiteIds}
                isAudioMuted={isAudioMuted}
                playerPosRef={playerPosVecRef}
                drawDistance={preset.drawDistance}
                onAssetsReady={handleSubAssetsReady}
                surveyAlignment={surveyAlignment}
                surveyBeam={surveyBeam}
                surveyEligible={surveyEligible}
                surveyChartVisible={surveyRecorded || (surveyEligible && surveyBeam.solved)}
                reducedMotion={audioPrefs.reducedMotion}
              />

              {threshold && <ThresholdMarkers progress={threshold} southernTarget={southernTarget} />}

              <PlayerController
                initialPos2D={initialSpawnPos2D}
                cameraControlRef={cameraControlRef}
                runtimeRef={runtimeRef}
                virtualKeysRef={virtualKeysRef}
                joystickVectorRef={joystickVectorRef}
                controlsLocked={modalLocked || isCinematicActive}
                isInspecting={canInteract || Boolean(nearThresholdStation) || (nearSurvey && surveyEligible)}
                lanternIntensity={Math.max(0.9, 1.5 * graphicsPrefs.brightness)}
                onInteract={handleInspect}
                onTelemetryTick={handleTelemetryTick}
              />

              <ThirdPersonCamera
                runtimeRef={runtimeRef}
                cameraControlRef={cameraControlRef}
                controlsLocked={modalLocked}
                disabled={isCinematicActive}
                cameraMode={graphicsPrefs.cameraMode ?? 'standard'}
                reducedMotion={audioPrefs.reducedMotion}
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
            </Physics>
          </>
        )}
      </SceneCanvas>

      {/* LIVE PERFORMANCE TELEMETRY PILL [F3] */}
      {!isCinematicActive && graphicsPrefs.showPerformanceMetrics && metrics && (
        <div
          className="perf-telemetry-pill"
          aria-label="Performance Metrics"
          data-triangles={metrics.triangles}
        >
          <span>{metrics.fps} FPS</span>
          <span>{metrics.frameTimeMs}ms</span>
          <span>{preset.label}</span>
          <span>{metrics.drawCalls} dc</span>
        </div>
      )}

      {/* DISCOVERY NOTIFICATION BANNER */}
      {!isCinematicActive && discoveryToast && (
        <aside className="forest-discovery-toast" role="status" aria-live="polite">
          <div className="toast-icon">✦</div>
          <div className="toast-content">
            <span className="toast-label">NEW DISCOVERY</span>
            <strong className="toast-name">{discoveryToast.name}</strong>
            <p className="toast-desc">{discoveryToast.title}</p>
          </div>
        </aside>
      )}

      {/* MINIMALIST EDGE WILDERNESS HUD */}
      {!isCinematicActive && (
      <WorldHUD
        currentRegion={currentRegion}
        coordinates={coordinates}
        xp={playerState.xp}
        level={playerState.level}
        relicsCount={playerState.relics.length}
        totalRelics={DISCOVERY_SITES_PHASE1.length + (threshold ? 1 : 0) + (threshold?.completed ? 1 : 0)}
        expeditionPrompt={nearThresholdStation ? {
          name: THRESHOLD_STATIONS[nearThresholdStation].name,
          action: getThresholdAction(nearThresholdStation, threshold?.inRoute === true),
        } : undefined}
        expeditionObjective={threshold?.completed ? southernObjective ?? CHAPTER5_LEAD : threshold && !threshold.entered ? SOUTHERN_LEAD : undefined}
        nearbySite={nearbySite}
        canInteract={canInteract}
        isRaining={isRaining}
        stamina={stamina}
        health={100}
        nearestSiteInfo={nearestSiteInfo}
        activeQuest={activeQuest}
        questDistance={questDistance}
        isAudioMuted={isAudioMuted}
        minimal3D={true}
        onToggleAudio={handleToggleAudioMuted}
        onToggleWeather={handleToggleRainWeather}
        onInspectSite={handleInspect}
        onExitToMenu={handleExitWorld}
        onOpenMap={handleOpenMapModal}
        onOpenJournal={handleOpenJournalModal}
        onOpenSettings={handleOpenSettingsModal}
        qualityLabel={preset.label}
        showTouchControls={showTouchControls}
        onToggleTouchControls={handleToggleTouchPad}
        onVirtualKeyDown={handleVirtualKeyDown}
        onVirtualKeyUp={handleVirtualKeyUp}
        onJoystickMove={handleJoystickMove}
      />
      )}

      {/* COMPACT LIVE VALLEY MINI-MAP */}
      {!isCinematicActive && (
      <MiniMap
        playerPos2D={miniMapState.pos2D}
        playerPos3D={playerPos3D}
        facingYaw={miniMapState.facingYaw}
        sites={sites}
        activeQuestSiteId={activeQuest?.siteId ?? null}
        exploredCells={worldExpansion?.exploredChunks}
        customWaypoints={worldExpansion?.customWaypoints}
        regionLabel={currentRegion?.name}
        onOpenFullMap={handleOpenMapModal}
      />
      )}

      {/* INTERACTIVE ARCHAEOLOGICAL FIELD CHART & FOG-OF-WAR WORLD MAP [M] */}
      <InteractiveWorldMap
        isOpen={isWorldMapOpen}
        playerPos3D={isWorldMapOpen ? playerPos3D : IDLE_MAP_POS_3D}
        facingYaw={isWorldMapOpen ? miniMapState.facingYaw : 0}
        sites={sites}
        activeQuestSiteId={activeQuest?.siteId ?? null}
        exploredCells={worldExpansion?.exploredChunks ?? []}
        discoveredRegions={worldExpansion?.discoveredRegions ?? ['verdant_woods']}
        discoveredViewpoints={worldExpansion?.discoveredViewpoints ?? []}
        customWaypoints={worldExpansion?.customWaypoints ?? []}
        campaignMarks={threshold ? getThresholdTargets(threshold, southernTarget).map((id) => THRESHOLD_STATIONS[id]) : undefined}
        onAddWaypoint={handleAddCustomWaypoint}
        onRemoveWaypoint={handleRemoveCustomWaypoint}
        onClose={handleCloseMapModal}
      />

      {/* GRAPHICS QUALITY & BRIGHTNESS SETTINGS MODAL [G] */}
      <SettingsModal
        isOpen={isSettingsOpen}
        preferences={graphicsPrefs}
        recommendedQuality={recommendedQuality}
        rendererMode="3d"
        metrics={metrics}
        onChangePreferences={handleUpdatePrefs}
        onSwitchRenderer={(mode) => {
          if (mode === '2d' && onSwitchTo2D) {
            setIsSettingsOpen(false)
            syncPositionToAppState()
            onSwitchTo2D()
          }
        }}
        onRecoverPosition={() => {
          const gy = getTerrainHeight3D(
            playerPosVecRef.current.x,
            playerPosVecRef.current.z
          )
          void gy
          handleRecoverPosition()
        }}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* CONTEXTUAL ANCIENT EXPEDITION MISSION DOSSIER */}
      <MissionDossierDrawer
        site={activeDossierSite}
        isOpen={Boolean(activeDossierSite)}
        lockedReason={activeDossierSite ? getMissionLockReason(activeDossierSite.locationId) : null}
        onClose={() => setActiveDossierSite(null)}
        onAcceptMission={(site) => {
          setActiveDossierSite(null)
          syncPositionToAppState()
          playWaterSurgeChime()
          onLaunchMission(site)
        }}
      />

      {/* EXPLORER'S ANCIENT QUEST JOURNAL MODAL */}
      <QuestJournal
        isOpen={isJournalOpen}
        quests={quests}
        activeQuestId={activeQuestId}
        storyState={storyState}
        onReplaySentinel={onReplaySentinel}
        onClose={() => setIsJournalOpen(false)}
        onSelectActiveQuest={(id) => {
          onSelectActiveQuest(id)
          setIsJournalOpen(false)
        }}
        canReplayMemory={() => false}
        onReplayCinematic={(cid) => {
          if (
            cid === 'opening_prologue' ||
            cid === 'forest_return_epilogue' ||
            cid === 'aqueduct_return_epilogue'
          ) {
            onStartCinematic?.(cid)
          }
        }}
      />

      {/* CONTEXTUAL EXPLORER DIALOGUE & VIEWPOINT PROMPT */}
      {!isCinematicActive && !modalLocked && nearViewpointDef?.id === OBSERVATORY_VIEWPOINT && !canInteract && (
        <aside className="contextual-dialogue-toast silent-meridian-prompt" aria-label="Celestial Observatory actions">
          <span className="dialogue-speaker">PANORAMIC VIEWPOINT // {nearViewpointDef.title}</span>
          {nearSurvey && surveyEligible && (
            <button ref={surveyButtonRef} type="button" onClick={handleSurveyInspect}>
              {surveyRecorded ? 'Read survey chart' : 'Inspect survey instrument'}
            </button>
          )}
          {nearSurvey && !surveyEligible && (
            <p className="dialogue-line"><strong>Survey instrument sealed</strong><br />Return after the Whispering Aqueduct.</p>
          )}
          <button type="button" onClick={handlePanorama}>Survey panorama</button>
        </aside>
      )}
      {!isCinematicActive && !modalLocked && nearViewpointDef && nearViewpointDef.id !== OBSERVATORY_VIEWPOINT && !canInteract && !nearThresholdStation && (
        <aside
          className="contextual-dialogue-toast"
          role="status"
          onClick={handleInspect}
        >
          <span className="dialogue-speaker">PANORAMIC VIEWPOINT // {nearViewpointDef.title}</span>
          <p className="dialogue-line">{nearViewpointDef.prompt}</p>
        </aside>
      )}

      {isActive && surveyOpen && (
        <SilentMeridianPanel
          alignment={surveyAlignment}
          beam={surveyBeam}
          recorded={surveyRecorded}
          onClose={closeSurvey}
          onTurn={(mirror, step) => onChangeSurveyAlignment((prev = INITIAL_ALIGNMENT) => ({
            ...prev, [mirror]: stepDetent(prev[mirror], step),
          }))}
          onReset={() => onChangeSurveyAlignment(INITIAL_ALIGNMENT)}
          onRecord={() => {
            if (surveyEligible && surveyBeam.solved) onUnlockDiscovery(SURVEY_CHART_ID)
          }}
        />
      )}
      {!isCinematicActive && (
        <ContextualDialogueBanner
          dialogue={activeDialogue}
          subtitleSize={audioPrefs.subtitleSize}
          onDismiss={() => setActiveDialogue(null)}
        />
      )}

      {/* CINEMATIC OVERLAY (LETTERBOX, SUBTITLES, TITLE CARDS, SKIP) */}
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
    </div>
  )
})

export default ForestWorld3D
