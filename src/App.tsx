import { PauseButton } from './components/ExpeditionControls'
import DiscoveryNotice from './components/DiscoveryNotice'
import { Expedition } from './game/expeditionContext'
import ExportSave from './components/ExportSave'
import { useGameDialog, topModalDialog } from './components/useGameDialog'
import { suspendGame } from './game/expeditionClock'
import { advanceEnding, FINAL_SITE, FINAL_QUEST, type Presentation } from './game/ending/ending'
import { EndingBook, type Page } from './game/ending/EndingBook'
import { CAMP_SITE } from './game/engine/forestMap'
import { basinReady, basinRotations, readBasin } from './game/sanctuary/basin'
import { galleryStep, type GalleryAction } from './game/sanctuary/convergence'
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import './App.css'

import { playAnomalyChime, playWaterSurgeChime } from './game/audioSynth'
import HomeScreen from './components/HomeScreen'
import AdventureMap from './components/AdventureMap'
import LocationPreview from './components/LocationPreview'
import MissionBriefing from './components/MissionBriefing'
import GameHeader from './components/GameHeader'
import PuzzleBoard from './components/puzzle/PuzzleBoard'
import TopDownForestWorld from './components/world/TopDownForestWorld'
import SanctuaryInterior from './game/sanctuary/SanctuaryInterior'
import SanctuaryPanel, { type SanctuaryPanelState } from './components/world/SanctuaryPanel'
import QuestJournal from './components/quest/QuestJournal'
import {
  FINAL_LEAD, FINAL_LOCATION_ID, SANCTUARY_QUEST, SANCTUARY_REWARD, sanctuaryObjective,
  verifyCrossingReturns, type SanctuaryProgress,
} from './game/sanctuary/sanctuaryProgress'
import { ThresholdDialog, ThresholdFieldPanel, TRANSIT_ORDER } from './components/world/ThresholdPanel'
import {
  CHAPTER5_LEAD, CHAPTER5_LOCATION_ID, getSentinelLockReason, recordThresholdStation,
  SENTINEL_BOARD, SOUTHERN_LEAD, THRESHOLD_LOCATION_ID, THRESHOLD_QUEST_ID, THRESHOLD_REWARD,
  type ThresholdProgress, type ThresholdStation,
} from './game/threshold/thresholdProgress'
import { FOREST_APPROACH_POINT, thresholdSpawn } from './game/threshold/thresholdWorld'
import { to3DCoords, to2DCoords } from './game/engine/WorldCoords'
import type { PuzzleLevel } from './game/puzzleTypes'
// The 3D scenes load on first use, so Home and the 2D game do not download or parse them (Stage 6).
// A failed chunk load throws inside SceneBoundary and takes the same 2D fallback as a graphics failure.
const ForestWorld3D = lazy(() => import('./game/world/ForestWorld3D'))
const SunkenWaterGateTemple3D = lazy(() => import('./game/temple/SunkenWaterGateTemple3D'))
const WhisperingAqueductTemple3D = lazy(() => import('./game/temple/WhisperingAqueductTemple3D'))
const sceneLoading = <p className="scene-chunk-loading" role="status">Preparing the 3D scene…</p>
import { SceneBoundary } from './game/settings/SceneBoundary'
import { GRAPHICS_MESSAGES, supportsWebGL2, type GraphicsIssue } from './game/settings/graphicsSupport'
import SettingsModal from './components/world/SettingsModal'
import {
  detectRecommendedQuality,
  loadGraphicsPreferences,
  saveGraphicsPreferences,
  type UserGraphicsPreferences,
} from './game/settings/GraphicsSettings'
import { STORY_CHAPTERS } from './game/story/storyData'
import { getCompletedLocationIds } from './components/atlas/atlasData'
import {
  createInitialAqueductSaveData,
  type AqueductMissionSaveData,
} from './game/temple/aqueductTypes'

import { locations as initialLocations } from './data/locations'
import { puzzleLevels } from './game/puzzleLevels'
import { SAVE_VERSION, type TidelineSaveData, type WorldExpansionSaveData } from './game/save/saveManager'
import type { SaveSession, SaveSessionIssue } from './game/save/saveSession'
import { createInvestigation, toSaved, type InvestigationState } from './game/investigation/investigation'
import { InvestigationContext, type CommitOutcome, type InvestigationApi, type InvestigationEdit, type InvestigationSaveStatus } from './game/investigation/investigationContext'
import type { SurveyAlignment } from './game/observatory/silentMeridian'
import {
  acceptQuest,
  completeQuest,
  discoverQuest,
} from './game/quests/questManager'
import {
  markCinematicViewed,
  reconcileStoryWithPhase4Progress,
  triggerStoryEvent,
  unlockCodexEntry,
} from './game/story/storyManager'
import {
  applySanctuaryProgress,
  applyThresholdProgress,
  completeSanctuary,
  reconcileSanctuaryQuest,
  completeReservoir,
  completeThreshold,
  reconcileThresholdQuest,
  getCampaignLockReason,
  reconcileReservoirStory,
  RESERVOIR_LOCATION_ID,
  restoreCampaignProgress,
} from './game/story/campaignProgress'
import type {
  CinematicId,
  StoryEventId,
  StoryProgressState,
} from './game/story/storyTypes'
import type { Quest, QuestState } from './game/quests/questTypes'
import type { ForestSite, Location, PlayerExplorerState, Screen } from './types/game'

const NOTES_UNKNOWN = '\u0000unknown'
const notesKey = (notes: InvestigationState | undefined) => JSON.stringify(notes ?? null)

function App({ session, onRecovery, startNow, onReplace }: { startNow: boolean; onReplace: (next: SaveSession) => void; session: SaveSession; onRecovery: (issue: SaveSessionIssue) => void }) {
  const { initialSave, write: sessionWrite, release } = session
  const [screen, setScreen] = useState<Screen>(() => {
    if (
      initialSave?.activeScreen === 'aqueduct_temple' &&
      initialSave.aqueductTemple?.entered
    ) {
      return 'aqueduct_temple'
    }
    return 'world'
  })
  const [previousScreen, setPreviousScreen] = useState<Screen>('world')
  const [renderer, setRenderer] = useState<{ mode: '2d' | '3d'; issue?: GraphicsIssue }>(() => {
    try {
      if (window.localStorage.getItem('tideline_renderer_mode') === '2d') return { mode: '2d' }
    } catch {
      // Use the default when the preference cannot be read.
    }
    return supportsWebGL2() ? { mode: '3d' } : { mode: '2d', issue: 'unsupported' }
  })
  const rendererMode = renderer.mode
  const underground = screen === 'temple' || screen === 'aqueduct_temple'
  // Keep the underground checkpoint selected while displaying its surface fallback.
  const viewScreen = underground && rendererMode === '2d' ? 'world' : screen
  const forestPositionRef = useRef<Pick<PlayerExplorerState, 'x' | 'y' | 'stamina'> | null>(null)

  const switchRendererMode = useCallback((mode: '3d' | '2d') => {
    if (mode === '3d' && !supportsWebGL2()) {
      setRenderer({ mode: '2d', issue: 'unsupported' })
      return
    }

    forestPositionRef.current = null
    setRenderer({ mode })
    try {
      window.localStorage.setItem('tideline_renderer_mode', mode)
    } catch {
      // Ignore storage failures
    }
  }, [])
  const [selectedLocation, setSelectedLocation] =
    useState<Location>(initialLocations[0])
  const [initialCampaign] = useState(() => restoreCampaignProgress(initialSave))
  const [threshold, setThreshold] = useState(initialCampaign.threshold)
  const [sanctuary, setSanctuary] = useState(initialCampaign.sanctuary)
  const [endingPage, setEndingPage] = useState<Page | null>(() =>
    initialCampaign.sanctuary.basin?.solved && initialCampaign.sanctuary.ending?.presentation !== 'seen' ? 'resume' : null)
  const [started, setStarted] = useState(startNow || Boolean(endingPage))
  const [menu, setMenu] = useState<'home' | 'pause' | 'replace' | null>(started ? null : 'home')
  const [browse, setBrowse] = useState<Screen | null>(null)
  const [preview, setPreview] = useState(initialLocations[0])
  const [resetError, setResetError] = useState(false)
  const menuRef = useGameDialog(Boolean(menu))
  // Record a discovery notice asked to inspect. Its Journal is the only modal opened by that click
  // (two modals opened together share one close request in Chromium, so one Escape would close
  // both and leave play frozen). Gameplay is suspended exactly as for Pause while it is open.
  const [inspecting, setInspecting] = useState<string | null>(null)
  const frozen = started && (Boolean(menu) || Boolean(inspecting))
  useLayoutEffect(() => {
    suspendGame(frozen)
    return () => suspendGame(false)
  }, [frozen])
  const [sanctuaryPanel, setSanctuaryPanel] = useState<SanctuaryPanelState | null>(null)
  const [sanctuaryJournal, setSanctuaryJournal] = useState(false)
  // Adventure Home overlays (presentation state only)
  const [atlasLevel, setAtlasLevel] = useState<'global' | 'basin'>('global')
  const [homeJournalOpen, setHomeJournalOpen] = useState(false)
  const [homeSettingsOpen, setHomeSettingsOpen] = useState(false)
  const [homeGraphicsPrefs, setHomeGraphicsPrefs] = useState<UserGraphicsPreferences>(loadGraphicsPreferences)
  const homeRecommendedQuality = useMemo(() => detectRecommendedQuality(), [])
  const sanctuaryWinHandled = useRef(initialCampaign.sanctuary.completed)
  const sanctuaryInterior = sanctuary.room !== 'surface' && viewScreen === 'world'
  const [worldRevision, setWorldRevision] = useState(0)
  const [thresholdPanel, setThresholdPanel] = useState<
    { station: ThresholdStation } | { board: 'mission' | 'replay' } | null
  >(null)
  const [thresholdWriteFailed, setThresholdWriteFailed] = useState(false)
  const thresholdWinHandled = useRef(initialCampaign.threshold.completed)

  // Persistent Player state across Forest exploration
  const [playerState, setPlayerState] = useState<PlayerExplorerState>(() => {
    if (initialSave) {
      return {
        ...(initialCampaign.threshold.inRoute && rendererMode === '3d'
          ? thresholdSpawn(initialCampaign.threshold.checkpoint, '3d')
          : { x: initialSave.player.x, y: initialSave.player.y }),
        facing: 'south',
        xp: initialSave.player.xp,
        level: initialSave.player.level,
        relics: initialSave.player.relics,
        completedSiteIds: initialCampaign.completedSiteIds,
        stamina: initialSave.player.stamina,
      }
    }
    return {
      x: 480,
      y: 480,
      facing: 'south',
      xp: 0,
      level: 1,
      relics: [],
      completedSiteIds: [],
      stamina: 100,
    }
  })

  // Quests state initialized from save
  const [quests, setQuests] = useState<Quest[]>(initialCampaign.quests)

  const [activeQuestId, setActiveQuestId] = useState<string | null>(() => {
    const saved = initialSave?.quests.activeQuestId
    if (saved === null) return null
    const quest = initialCampaign.quests.find((q) => q.id === saved || q.siteId === saved)
    if (quest?.state === 'completed' && initialCampaign.threshold.completed) return null
    if (quest) return getCampaignLockReason(quest.locationId, initialCampaign.story) ? null : quest.id
    return 'quest_sunken_gate'
  })

  const [discoveredSiteIds, setDiscoveredSiteIds] = useState<string[]>(() =>
    initialSave?.discoveredSiteIds ?? []
  )

  const [storyState, setStoryState] = useState<StoryProgressState>(initialCampaign.story)
  const getMissionLockReason = useCallback((locationId: number) =>
    getCampaignLockReason(locationId, storyState), [storyState])
  const thresholdEligible = !getMissionLockReason(THRESHOLD_LOCATION_ID)
  const sanctuaryEligible = threshold.completed && !getMissionLockReason(CHAPTER5_LOCATION_ID)
  const southernTarget = sanctuary.allocations ? 'sanctuary' : undefined
  const southernObjective = sanctuary.ending ? 'Forest Basin Campaign complete · Explore the woods or open the Journal.' : sanctuary.entered ? sanctuaryObjective(sanctuary) : undefined
  const locationsList = useMemo(() => initialLocations.map((loc) => ({
    ...loc,
    unlocked: !getMissionLockReason(loc.id),
  })), [getMissionLockReason])

  // Play opening cinematic automatically ONLY for brand-new 3D games
  const [activeForestCinematic, setActiveForestCinematic] = useState<CinematicId | null>(() =>
    !initialSave && rendererMode === '3d' ? 'opening_prologue' : null
  )

  const handleGraphicsFailure = useCallback((issue: GraphicsIssue) => {
    const position = forestPositionRef.current
    if (screen === 'world' && position) {
      setPlayerState((player) => ({ ...player, ...position }))
    }
    if (position) {
      const point = to3DCoords(position.x, position.y)
      if (thresholdEligible && point.z >= 169 && point.x >= -128 && point.x <= 52 && !threshold.inRoute) {
        setThreshold((progress) => ({ ...progress, inRoute: true }))
      }
    }
    forestPositionRef.current = null
    setActiveForestCinematic(null)
    setRenderer({ mode: '2d', issue })
  }, [screen, thresholdEligible, threshold.inRoute])

  const handleTriggerStoryEvent = useCallback(
    (
      eventId: StoryEventId,
      payload?: { inscriptionId?: string; codexId?: string; memoryId?: string }
    ) => {
      setStoryState((prev) => triggerStoryEvent(prev, eventId, payload).nextState)
    },
    []
  )

  const handleMarkCinematicViewed = useCallback((cinematicId: CinematicId) => {
    setStoryState((prev) => markCinematicViewed(prev, cinematicId))
  }, [])

  const handleUnlockDiscovery = useCallback((id: string) => {
    setStoryState((prev) => unlockCodexEntry(prev, id))
  }, [])

  const [silentMeridian, setSilentMeridian] = useState<SurveyAlignment | undefined>(
    () => initialSave?.silentMeridian
  )

  const [worldExpansion, setWorldExpansion] = useState<WorldExpansionSaveData>(() => ({
    currentRegionId: initialSave?.worldExpansion?.currentRegionId ?? 'verdant_woods',
    discoveredRegions: initialSave?.worldExpansion?.discoveredRegions ?? ['verdant_woods'],
    discoveredViewpoints: initialSave?.worldExpansion?.discoveredViewpoints ?? [],
    customWaypoints: initialSave?.worldExpansion?.customWaypoints ?? [],
    exploredChunks: initialSave?.worldExpansion?.exploredChunks ?? [],
  }))

  const [aqueductTemple, setAqueductTemple] = useState<AqueductMissionSaveData>(() =>
    initialSave?.aqueductTemple ?? createInitialAqueductSaveData()
  )

  const handleExploreFogCells = useCallback((cells: string[]) => {
    if (cells.length === 0) return
    setWorldExpansion((prev) => {
      const existing = new Set(prev.exploredChunks)
      let added = false
      for (const c of cells) {
        if (!existing.has(c)) {
          existing.add(c)
          added = true
        }
      }
      if (!added) return prev
      return { ...prev, exploredChunks: Array.from(existing) }
    })
  }, [])

  const handleDiscoverRegion = useCallback((regionId: string) => {
    setWorldExpansion((prev) => {
      const hasRegion = prev.discoveredRegions.includes(regionId)
      if (prev.currentRegionId === regionId && hasRegion) return prev
      return {
        ...prev,
        currentRegionId: regionId,
        discoveredRegions: hasRegion
          ? prev.discoveredRegions
          : [...prev.discoveredRegions, regionId],
      }
    })
  }, [])

  const handleDiscoverViewpoint = useCallback((viewpointId: string) => {
    setWorldExpansion((prev) => {
      if (prev.discoveredViewpoints.includes(viewpointId)) return prev
      return {
        ...prev,
        discoveredViewpoints: [...prev.discoveredViewpoints, viewpointId],
      }
    })
  }, [])

  const handleAddWaypoint = useCallback(
    (wp: { id: string; label: string; x3d: number; z3d: number }) => {
      setWorldExpansion((prev) => ({
        ...prev,
        customWaypoints: [...prev.customWaypoints, wp],
      }))
    },
    []
  )

  const handleRemoveWaypoint = useCallback((id: string) => {
    setWorldExpansion((prev) => ({
      ...prev,
      customWaypoints: prev.customWaypoints.filter((w) => w.id !== id),
    }))
  }, [])

  const [completionToast, setCompletionToast] = useState<{
    title: string
    xp: number
    relic: string
  } | null>(null)

  // Auto-dismiss mission completion toast
  useEffect(() => {
    if (!completionToast) return
    const timer = setTimeout(() => setCompletionToast(null), 6000)
    return () => clearTimeout(timer)
  }, [completionToast])

  const [autosaveFailed, setAutosaveFailed] = useState(false)
  const latestSavePayloadRef = useRef<TidelineSaveData | null>(null)
  // Player-authored notes. Never touches XP, relics, quests or story state.
  const [investigation, setInvestigation] = useState<InvestigationState>(
    () => initialSave?.investigation ?? createInvestigation())
  // The notes every write carries. Updated synchronously by each edit so a write in the same
  // task as an edit (a flush on pagehide, a second click) never stores an older copy.
  const investigationRef = useRef(investigation)
  // What the slot is known to hold for the notes after this tab's last confirmed write, or
  // NOTES_UNKNOWN once a write found the slot changed underneath. The status shown on the board is
  // derived from this, so it reflects confirmed storage rather than the outcome of the last click.
  const [durableNotes, setDurableNotes] = useState(() => notesKey(toSaved(investigation)))
  const [notesEdited, setNotesEdited] = useState(false)
  const recordWrite = useCallback((saved: boolean, notes: TidelineSaveData['investigation']) => {
    if (saved) setDurableNotes(notesKey(notes))
    else if (session.lastIssue() === 'conflict') setDurableNotes(NOTES_UNKNOWN)
  }, [session])
  // Every gameplay write stores the latest notes and records what was confirmed.
  const write = useCallback((data: TidelineSaveData) => {
    const payload: TidelineSaveData = { ...data, investigation: toSaved(investigationRef.current) }
    if (payload.investigation === undefined) delete payload.investigation
    const saved = sessionWrite(payload)
    recordWrite(saved, payload.investigation)
    return saved
  }, [sessionWrite, recordWrite])
  const investigationStatus: InvestigationSaveStatus =
    notesKey(toSaved(investigation)) !== durableNotes ? 'unsaved' : notesEdited ? 'saved' : 'idle'
  const createSavePayload = useCallback((
    player = playerState,
    currentQuests = quests,
    story = storyState,
    focusedQuestId = activeQuestId,
    southernExpedition = threshold,
    sanctuaryExpedition = sanctuary,
  ): TidelineSaveData => {
    const states: Record<string, QuestState> = {}
    for (const q of currentQuests) {
      // Locked campaign-derived quests are rebuilt from story and expedition progress on load, so they are
      // not written: an unreached chapter leaves the stored quest map exactly as it was.
      if (q.state !== 'locked' || (q.id !== THRESHOLD_QUEST_ID && q.id !== SANCTUARY_QUEST && q.id !== FINAL_QUEST)) states[q.id] = q.state
    }

    return {
      version: SAVE_VERSION,
      timestamp: Date.now(),
      player: {
        x: Math.round(player.x),
        y: Math.round(player.y),
        stamina: player.stamina ?? 100,
        xp: player.xp,
        level: player.level,
        relics: player.relics,
      },
      quests: {
        states,
        activeQuestId: focusedQuestId,
        completedQuestIds: player.completedSiteIds,
      },
      discoveredSiteIds,
      unlockedLocationIds: initialLocations.filter((loc) => !getCampaignLockReason(loc.id, story)).map((loc) => loc.id),
      activeScreen:
        screen === 'aqueduct_temple' || screen === 'temple' ? screen : 'world',
      story,
      worldExpansion,
      aqueductTemple,
      silentMeridian,
      threshold: southernExpedition,
      sanctuary: sanctuaryExpedition,
      investigation: toSaved(investigation),
    }
  }, [playerState, quests, activeQuestId, discoveredSiteIds, storyState, worldExpansion, aqueductTemple, silentMeridian, threshold, sanctuary, screen, investigation])

  // Notes are amended onto the stored checkpoint immediately, so they survive a reload
  // from Home or Pause without rewriting position or puzzle state from this snapshot.
  const writeInvestigation = session.writeInvestigation
  // A fresh slot has no checkpoint to amend until the expedition starts; the board is read-only then.
  const investigationEditable = Boolean(initialSave) || started
  const commitInvestigation = useCallback((edit: InvestigationEdit): CommitOutcome => {
    if (!investigationEditable) return { ok: false, saved: false, reason: 'Read-only here. Start an expedition to keep notes on the board.' }
    const result = edit(investigationRef.current)
    if ('ok' in result && !result.ok) return { ok: false, saved: false, reason: result.reason }
    const next = 'ok' in result ? result.state : result
    investigationRef.current = next
    const notes = toSaved(next)
    const saved = writeInvestigation(notes)
    recordWrite(saved, notes)
    setInvestigation(next)
    setNotesEdited(true)
    return { ok: true, saved }
  }, [investigationEditable, writeInvestigation, recordWrite])
  const investigationApi = useMemo<InvestigationApi>(() => ({
    editable: investigationEditable, state: investigation, status: investigationStatus, commit: commitInvestigation,
  }), [investigationEditable, investigation, investigationStatus, commitInvestigation])

  // Debounce exploration saves. A Reservoir win flushes its entire snapshot immediately.
  useLayoutEffect(() => {
    if (!started || menu === 'home' || menu === 'replace') {
      latestSavePayloadRef.current = null
      return
    }
    latestSavePayloadRef.current = createSavePayload()
    if (frozen) return
    const timer = setTimeout(() => {
      const payload = latestSavePayloadRef.current
      if (payload) setAutosaveFailed(!write(payload))
    }, 300)
    return () => clearTimeout(timer)
  }, [createSavePayload, write, started, frozen, menu])

  useEffect(() => {
    const flushSave = () => {
      const payload = latestSavePayloadRef.current
      if (payload) write(payload)
    }
    const onPageHide = (event: PageTransitionEvent) => {
      flushSave()
      if (event.isTrusted) release()
    }
    window.addEventListener('beforeunload', flushSave)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      window.removeEventListener('beforeunload', flushSave)
      window.removeEventListener('pagehide', onPageHide)
      flushSave()
    }
  }, [write, release])

  const persistThreshold = (
    progress: ThresholdProgress,
    player = playerState,
    story = applyThresholdProgress(storyState, progress),
    currentQuests = reconcileThresholdQuest(quests, story, progress),
    focused = progress.completed ? null : progress.entered ? THRESHOLD_QUEST_ID : activeQuestId,
  ) => {
    const payload = createSavePayload(player, currentQuests, story, focused, progress)
    if (!write(payload)) {
      setThresholdWriteFailed(true)
      return false
    }
    latestSavePayloadRef.current = payload
    setAutosaveFailed(false)
    setThresholdWriteFailed(false)
    setThreshold(progress)
    setPlayerState(player)
    setStoryState(story)
    setQuests(currentQuests)
    setActiveQuestId(focused)
    return true
  }

  const placeOnThresholdRoute = (progress: ThresholdProgress) => {
    if (!thresholdEligible) return false
    const point = progress.inRoute
      ? rendererMode === '3d' ? thresholdSpawn(progress.checkpoint, '3d') : FOREST_APPROACH_POINT
      : to2DCoords(-40, 141)
    const player = { ...playerState, ...point }
    if (!persistThreshold(progress, player)) return false
    forestPositionRef.current = null
    setWorldRevision((revision) => revision + 1)
    setScreen('world')
    setThresholdPanel(null)
    return true
  }

  const handleThresholdStation = useCallback((station: ThresholdStation) => {
    setThresholdWriteFailed(false)
    setThresholdPanel({ station })
  }, [])

  const closeThresholdPanel = () => {
    setThresholdPanel(null)
    setThresholdWriteFailed(false)
  }

  const persistSanctuary = (
    progress: SanctuaryProgress,
    surface = threshold,
    player = playerState,
    story = applySanctuaryProgress(storyState, progress),
    currentQuests = reconcileSanctuaryQuest(quests, story, progress),
  ) => {
    if (progress.ending && !player.completedSiteIds.includes(FINAL_SITE)) {
      player = { ...player, completedSiteIds: [...player.completedSiteIds, FINAL_SITE] }
    }
    const focus = progress.room === 'convergence' && !progress.ending ? FINAL_QUEST
      : progress.completed ? null : SANCTUARY_QUEST
    const payload = createSavePayload(player, currentQuests, story, focus, surface, progress)
    if (!write(payload)) {
      setThresholdWriteFailed(true)
      return false
    }
    latestSavePayloadRef.current = payload
    setThresholdWriteFailed(false)
    setAutosaveFailed(false)
    setSanctuary(progress)
    setThreshold(surface)
    setPlayerState(player)
    setStoryState(story)
    setQuests(currentQuests)
    setActiveQuestId(focus)
    return true
  }

  const enterSanctuary = (room: 'annex' | 'sanctuary', atGate = false) => {
    if (!sanctuaryEligible || (room === 'sanctuary' && !sanctuary.allocations) ||
      (atGate && !sanctuary.completed)) return
    const progress: SanctuaryProgress = {
      ...sanctuary, room, entered: true,
      checkpoint: room === 'annex' && sanctuary.allocations ? 'rack'
        : room === 'sanctuary' && sanctuary.completed ? 'gate'
        : room === 'sanctuary' && sanctuary.crossingReturn ? 'console' : 'entry',
    }
    if (persistSanctuary(progress, { ...threshold, inRoute: true, checkpoint: room === 'annex' ? 'catacombs' : 'sanctuary' })) {
      forestPositionRef.current = null
      setScreen('world')
      setThresholdPanel(null)
    }
  }

  const leaveSanctuary = () => {
    if (!sanctuaryInterior) return
    const surface = { ...threshold, inRoute: true, checkpoint: sanctuary.room === 'annex' ? 'catacombs' as const : 'sanctuary' as const }
    const player = { ...playerState, ...thresholdSpawn(surface.checkpoint, '3d') }
    if (!persistSanctuary({ ...sanctuary, room: 'surface', checkpoint: 'entry' }, surface, player)) return
    forestPositionRef.current = null
    setWorldRevision((previous) => previous + 1)
    setSanctuaryPanel(null)
  }

  const closeSanctuaryPanel = () => {
    setSanctuaryPanel(null)
    setThresholdWriteFailed(false)
  }

  const canUseBasin = sanctuaryEligible && !getMissionLockReason(FINAL_LOCATION_ID) &&
    playerState.relics.includes(SANCTUARY_REWARD.relicName) && basinReady(sanctuary)

  const saveBasin = (board: PuzzleLevel, solved: boolean) => {
    if (!canUseBasin || sanctuaryPanel !== 'convergenceBoard') return false
    const basin = readBasin({ rotations: basinRotations(board), solved })
    if (!basin) return false
    const draft = { ...sanctuary, basin }
    const next = solved ? advanceEnding(draft, 'epilogue_pending') : draft
    return Boolean(next && persistSanctuary(next))
  }

  const savePresentation = (phase: Presentation) => {
    const next = advanceEnding(sanctuary, phase)
    if (!next || !sanctuaryEligible || !playerState.relics.includes(SANCTUARY_REWARD.relicName)) return false
    if (phase !== 'seen') return persistSanctuary(next)
    if (!persistSanctuary({ ...next, room: 'surface', checkpoint: 'entry' },
      { ...threshold, inRoute: false }, { ...playerState, x: CAMP_SITE.x + 65, y: CAMP_SITE.y - 20 })) return false
    forestPositionRef.current = null
    setWorldRevision(value => value + 1)
    return true
  }

  const handleGallery = (action: GalleryAction) => {
    if (!sanctuaryEligible || sanctuaryPanel !== action || getMissionLockReason(FINAL_LOCATION_ID)) return
    const candidate = galleryStep(sanctuary, action)
    if (!candidate || !persistSanctuary(candidate)) return
    if (candidate.room !== sanctuary.room) closeSanctuaryPanel()
    else playAnomalyChime()
  }

  const handleSanctuaryRecord = (record: 'rack' | 'tablet') => {
    if (!sanctuaryEligible || sanctuaryPanel !== record) return
    if (record === 'rack' && sanctuary.room === 'annex' && !sanctuary.allocations) {
      if (persistSanctuary({ ...sanctuary, allocations: true, checkpoint: 'rack' })) playAnomalyChime()
    } else if (record === 'tablet' && sanctuary.room === 'sanctuary' && sanctuary.completed && !sanctuary.floodMarks) {
      if (persistSanctuary({ ...sanctuary, floodMarks: true })) playAnomalyChime()
    }
  }

  const handleSanctuaryMatch = (seals: string[]) => {
    if (!sanctuaryEligible || sanctuaryPanel !== 'gallery' || sanctuary.room !== 'sanctuary' ||
      !sanctuary.allocations || sanctuary.crossingReturn || !verifyCrossingReturns(seals)) return
    if (persistSanctuary({ ...sanctuary, crossingReturn: true, checkpoint: 'gallery' })) playAnomalyChime()
  }

  const openServiceBoard = (replay: boolean) => {
    if (!sanctuaryEligible || sanctuary.room !== 'sanctuary' || !sanctuary.crossingReturn ||
      sanctuaryPanel !== 'console' || replay !== sanctuary.completed) return
    if (!replay && !persistSanctuary({ ...sanctuary, checkpoint: 'console' })) return
    setSanctuaryPanel(replay ? 'replay' : 'board')
  }

  const handleSanctuaryWin = (level: PuzzleLevel) => {
    if (!sanctuaryEligible || sanctuary.room !== 'sanctuary') return false
    if (sanctuaryPanel === 'replay') return sanctuary.completed ? undefined : false
    if (sanctuaryPanel !== 'board') return false
    if (sanctuaryWinHandled.current) return
    const rotations = Object.fromEntries(level.tiles.map(({ tile }) => [tile.id, tile.rotation]))
    const result = completeSanctuary(storyState, quests, playerState, sanctuary, rotations)
    if (!result || !persistSanctuary(result.progress, threshold, result.player, result.story, result.quests)) return false
    sanctuaryWinHandled.current = true
    playWaterSurgeChime()
    setCompletionToast({ title: 'The Sealed Core', xp: SANCTUARY_REWARD.xp, relic: SANCTUARY_REWARD.relicName })
  }

  const handleThresholdAction = (station: ThresholdStation) => {
    if (!thresholdEligible) return
    if (station === 'approach') {
      const next: ThresholdProgress = { ...threshold, inRoute: !threshold.inRoute, checkpoint: 'approach' }
      if (rendererMode === '2d') placeOnThresholdRoute(next)
      else if (persistThreshold(next)) closeThresholdPanel()
      return
    }
    if (station === 'monolith') {
      if (getSentinelLockReason(threshold)) return
      const replay = threshold.completed
      if (!replay && !persistThreshold({ ...threshold, inRoute: true, checkpoint: 'monolith' })) return
      setThresholdPanel({ board: replay ? 'replay' : 'mission' })
      return
    }
    if (station === 'catacombs' || station === 'sanctuary') {
      enterSanctuary(station === 'catacombs' ? 'annex' : 'sanctuary')
      return
    }
    const next = recordThresholdStation(threshold, station)
    if (next && persistThreshold(next)) {
      playAnomalyChime()
    }
  }

  const handleSentinelWin = (level: PuzzleLevel) => {
    if (!thresholdEligible || !thresholdPanel || !('board' in thresholdPanel)) return false
    if (thresholdPanel.board === 'replay') return threshold.completed ? undefined : false
    if (thresholdWinHandled.current) return
    const rotations = Object.fromEntries(level.tiles.map(({ tile }) => [tile.id, tile.rotation]))
    const result = completeThreshold(storyState, quests, playerState, threshold, rotations)
    if (!result || !persistThreshold(result.progress, result.player, result.story, result.quests, null)) return false
    thresholdWinHandled.current = true
    playWaterSurgeChime()
    setCompletionToast({ title: 'Uncharted Tributaries', xp: THRESHOLD_REWARD.xp, relic: THRESHOLD_REWARD.relicName })
  }

  // Select the level matching the selected location
  const currentPuzzle =
    puzzleLevels.find(
      (p) => p.name.toLowerCase() === selectedLocation.name.toLowerCase()
    ) ??
    puzzleLevels[selectedLocation.id - 1] ??
    puzzleLevels[0]

  const nextLocation = locationsList.find(
    (loc) => loc.id === selectedLocation.id + 1
  )
  const hasNextSection = Boolean(nextLocation)
  const reservoirWinHandledRef = useRef(false)
  const blockedMission = (viewScreen === 'location' || viewScreen === 'briefing' || viewScreen === 'puzzle') &&
    Boolean(getMissionLockReason(selectedLocation.id))

  const focusMission = useCallback((locationId: number) => {
    const quest = quests.find((q) => q.locationId === locationId)
    if (!quest || quest.state === 'completed') return
    if (locationId === THRESHOLD_LOCATION_ID || locationId === CHAPTER5_LOCATION_ID) {
      setActiveQuestId(quest.id)
      return
    }
    setQuests((prev) => acceptQuest(prev, quest.id))
    setActiveQuestId(quest.id)
  }, [quests])

  const startPuzzle = useCallback((location: Location, from: 'world' | 'map') => {
    if (getMissionLockReason(location.id) || location.id >= THRESHOLD_LOCATION_ID) return
    if (location.id === RESERVOIR_LOCATION_ID) handleTriggerStoryEvent('reservoir_entered')
    focusMission(location.id)
    setSelectedLocation(location)
    setPreviousScreen(from)
    setScreen('puzzle')
  }, [getMissionLockReason, handleTriggerStoryEvent, focusMission])

  // Launch mission directly from Forest ruin inspection
  const handleLaunchMissionFromWorld = useCallback(
    (site: ForestSite) => {
      const loc = locationsList.find((l) => l.id === site.locationId)
      if (!loc || getMissionLockReason(loc.id)) return
      if (rendererMode === '3d' && (site.id === 'site_sunken_gate' || site.id === 'site_whispering_aqueduct')) {
        forestPositionRef.current = null
        setSelectedLocation(loc)
        setPreviousScreen('world')
        focusMission(loc.id)
        setScreen(site.id === 'site_sunken_gate' ? 'temple' : 'aqueduct_temple')
      } else {
        startPuzzle(loc, 'world')
      }
    },
    [locationsList, rendererMode, getMissionLockReason, focusMission, startPuzzle]
  )

  // Complete Sunken Gate quest from the underground temple exploration
  const handleCompleteSunkenGateTemple = () => {
    const loc = locationsList.find((l) => l.id === 1) ?? locationsList[0]
    setSelectedLocation(loc)

    const { updatedQuests, completedQuest, rewardGiven } = completeQuest(quests, 1)
    setQuests(updatedQuests)

    if (rewardGiven && completedQuest?.rewards) {
      const reward = completedQuest.rewards
      setPlayerState((prev) => {
        const newXp = prev.xp + reward.xp
        const newLevel = Math.floor(newXp / 300) + 1
        const newRelics = prev.relics.includes(reward.relicName)
          ? prev.relics
          : [...prev.relics, reward.relicName]

        return {
          ...prev,
          xp: newXp,
          level: newLevel,
          relics: newRelics,
          completedSiteIds: [...prev.completedSiteIds, completedQuest.siteId],
        }
      })

      setCompletionToast({
        title: completedQuest.title,
        xp: reward.xp,
        relic: reward.relicName,
      })
    }
  }

  // Seamless return from underground temple to the forest surface at Sunken Gate courtyard
  const handleReturnFromTemple = () => {
    const gateCompleted = playerState.completedSiteIds.includes('site_sunken_gate')
    const alreadyPlayedReturn = storyState.viewedCinematics.includes('forest_return_epilogue')
    if (gateCompleted) {
      handleTriggerStoryEvent('returned_to_forest')
      if (!alreadyPlayedReturn) {
        setActiveForestCinematic('forest_return_epilogue')
      }
    }
    setPlayerState((prev) => ({
      ...prev,
      x: 765,
      y: 422,
      facing: 'south',
    }))
    setScreen('world')
  }

  // Complete Whispering Aqueduct (Chapter 2) quest from underground complex
  const handleCompleteWhisperingAqueductTemple = () => {
    const loc = locationsList.find((l) => l.id === 2) ?? locationsList[1]
    if (loc) setSelectedLocation(loc)

    const { updatedQuests, completedQuest, rewardGiven } = completeQuest(quests, 2)
    setQuests(updatedQuests)

    if (rewardGiven && completedQuest?.rewards) {
      const reward = completedQuest.rewards
      setPlayerState((prev) => {
        const newXp = prev.xp + reward.xp
        const newLevel = Math.floor(newXp / 300) + 1
        const newRelics = prev.relics.includes(reward.relicName)
          ? prev.relics
          : [...prev.relics, reward.relicName]

        return {
          ...prev,
          xp: newXp,
          level: newLevel,
          relics: newRelics,
          completedSiteIds: prev.completedSiteIds.includes(completedQuest.siteId)
            ? prev.completedSiteIds
            : [...prev.completedSiteIds, completedQuest.siteId],
        }
      })

      setCompletionToast({
        title: completedQuest.title,
        xp: reward.xp,
        relic: reward.relicName,
      })
    }
  }

  // Seamless return from Whispering Aqueduct to Shadow Thicket exterior
  const handleReturnFromAqueductTemple = () => {
    const aqCompleted =
      playerState.completedSiteIds.includes('site_whispering_aqueduct') ||
      aqueductTemple.relicCollected
    const alreadyPlayedReturn = storyState.viewedCinematics.includes('aqueduct_return_epilogue')
    if (aqCompleted) {
      setStoryState((prev) => reconcileReservoirStory(
        triggerStoryEvent(prev, 'aqueduct_returned_to_forest').nextState,
        quests, playerState.completedSiteIds, playerState.relics,
      ))
      if (!alreadyPlayedReturn) {
        setActiveForestCinematic('aqueduct_return_epilogue')
      }
    }
    setPlayerState((prev) => ({
      ...prev,
      x: 1510,
      y: 745,
      facing: 'south',
    }))
    setScreen('world')
  }

  // The board and mission routes share the campaign prerequisite.
  const handleLevelComplete = () => {
    if (getMissionLockReason(selectedLocation.id)) return
    if (selectedLocation.id === RESERVOIR_LOCATION_ID) {
      if (reservoirWinHandledRef.current) return
      const result = completeReservoir(storyState, quests, playerState)
      if (!result) return false
      const nextQuestId = activeQuestId === result.questId ? null : activeQuestId
      const payload = createSavePayload(result.player, result.quests, result.story, nextQuestId)
      if (!write(payload)) return false
      reservoirWinHandledRef.current = true
      latestSavePayloadRef.current = payload
      setAutosaveFailed(false)

      setPlayerState(result.player)
      setQuests(result.quests)
      setStoryState(result.story)
      setActiveQuestId(nextQuestId)
      if (result.reward) {
        setCompletionToast({ title: result.questTitle, xp: result.reward.xp, relic: result.reward.relicName })
      }
      return
    }

    // Complete quest through quest manager (prevents duplicate rewards)
    const { updatedQuests, completedQuest, rewardGiven } = completeQuest(
      quests,
      selectedLocation.id
    )
    setQuests(updatedQuests)

    if (rewardGiven && completedQuest?.rewards) {
      const reward = completedQuest.rewards
      // The map and 2D fallback use the existing legacy chapter handoff.
      const completed = [...playerState.completedSiteIds, completedQuest.siteId]
      setStoryState((prev) => reconcileReservoirStory(
        reconcileStoryWithPhase4Progress(prev, completed, playerState.relics, updatedQuests),
        updatedQuests, completed, playerState.relics,
      ))
      setPlayerState((prev) => {
        const newXp = prev.xp + reward.xp
        const newLevel = Math.floor(newXp / 300) + 1
        const newRelics = prev.relics.includes(reward.relicName)
          ? prev.relics
          : [...prev.relics, reward.relicName]

        return {
          ...prev,
          xp: newXp,
          level: newLevel,
          relics: newRelics,
          completedSiteIds: [...prev.completedSiteIds, completedQuest.siteId],
        }
      })

      setCompletionToast({
        title: completedQuest.title,
        xp: reward.xp,
        relic: reward.relicName,
      })
    }
  }

  const handleDiscoverQuest = useCallback((siteId: string) => {
    setQuests((prev) => {
      const { updatedQuests } = discoverQuest(prev, siteId)
      return updatedQuests
    })
    setDiscoveredSiteIds((prev) =>
      prev.includes(siteId) ? prev : [...prev, siteId]
    )
  }, [])

  const handleSelectActiveQuest = useCallback((questId: string) => {
    const quest = quests.find((q) => q.id === questId || q.siteId === questId)
    if (quest && !getMissionLockReason(quest.locationId)) focusMission(quest.locationId)
  }, [quests, getMissionLockReason, focusMission])

  const handleCompleteForestCinematic = useCallback(
    (cid: CinematicId) => {
      handleMarkCinematicViewed(cid)
      if (cid === 'opening_prologue') {
        handleTriggerStoryEvent('intro_cinematic_completed')
        handleTriggerStoryEvent('first_crystal_activation')
      }
      setActiveForestCinematic(null)
    },
    [handleMarkCinematicViewed, handleTriggerStoryEvent]
  )

  const pause = useCallback(() => {
    if (!document.querySelector('.cinematic-overlay-root')) {
      setHomeGraphicsPrefs(loadGraphicsPreferences())
      setMenu('pause')
    }
  }, [])
  const resume = () => {
    if (!started && !initialSave) setActiveForestCinematic(rendererMode === '3d' ? 'opening_prologue' : null)
    setBrowse(null)
    setStarted(true)
    setMenu(null)
  }
  const goHome = () => {
    if (thresholdWriteFailed) return
    const pos = forestPositionRef.current
    const snapshot = createSavePayload(pos && screen === 'world' && !threshold.inRoute
      ? { ...playerState, ...pos } : playerState)
    if (!write(snapshot)) { setAutosaveFailed(true); return }
    latestSavePayloadRef.current = snapshot
    setAutosaveFailed(false)
    setMenu('home')
  }
  const playable = ['world','temple','aqueduct_temple','puzzle'].includes(viewScreen)
  useEffect(() => {
    if (endingPage) return
    const key = (event: KeyboardEvent) => {
      const target = event.target
      if (target instanceof HTMLElement && target.closest('input,textarea,select,[contenteditable=true]')) {
        event.stopPropagation()
        return
      }
      if (menu) { event.stopPropagation(); return }
      if (inspecting) {
        // Keep world hotkeys away from the inspection Journal; J closes it like any Journal.
        event.stopPropagation()
        if (event.code === 'KeyJ' && !event.repeat) setInspecting(null)
        return
      }
      if (event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return
      if (!playable || document.querySelector('.cinematic-overlay-root')) return
      // A modal dialog owns Escape even when focus has left it (body, a removed control): the
      // browser then closes that dialog. Only an explicit P inside a puzzle board still pauses.
      const dialog = (target instanceof HTMLElement && target.closest('dialog[open]')) || topModalDialog()
      if (dialog && !(event.code === 'KeyP' && dialog.querySelector('.puzzle-board'))) return
      if (event.key === 'Escape' || event.code === 'KeyP') {
        event.preventDefault()
        event.stopPropagation()
        pause()
      }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [menu, inspecting, playable, endingPage, pause])
  const handleExitForestToMenu = pause
  const handleOpenWorldMap = useCallback(() => setScreen('map'), [])
  const handleSwitchWorldTo2D = useCallback(() => {
    const position = forestPositionRef.current
    if (position && thresholdEligible && !threshold.inRoute) {
      const point = to3DCoords(position.x, position.y)
      if (point.z >= 169 && point.x >= -128 && point.x <= 52) {
        setThreshold((progress) => ({ ...progress, inRoute: true }))
      }
    }
    switchRendererMode('2d')
  }, [switchRendererMode, thresholdEligible, threshold.inRoute])

  const handleSwitchWorldTo3D = () => {
    if (threshold.inRoute) setPlayerState((player) => ({ ...player, ...thresholdSpawn(threshold.checkpoint, '3d') }))
    switchRendererMode('3d')
  }

  const handleReplaySentinel = () => {
    if (thresholdEligible && threshold.completed) setThresholdPanel({ board: 'replay' })
  }

  const handleMapSelection = (location: Location) => {
    if (getMissionLockReason(location.id)) return
    setSelectedLocation(location)
    setScreen('location')
  }

  const handleMissionNavigation = (target: Screen) => {
    if (target === 'map') setScreen('map')
    else if (target === 'puzzle') {
      if (selectedLocation.id === THRESHOLD_LOCATION_ID) placeOnThresholdRoute({ ...threshold, inRoute: true })
      else if (selectedLocation.id === CHAPTER5_LOCATION_ID && sanctuaryEligible) {
        placeOnThresholdRoute({ ...threshold, inRoute: true, checkpoint: southernTarget ?? 'catacombs' })
      } else if (selectedLocation.id === FINAL_LOCATION_ID) enterSanctuary('sanctuary', true)
      else startPuzzle(selectedLocation, 'map')
    }
    else if (!getMissionLockReason(selectedLocation.id)) setScreen(target)
  }

  // Move to the next section or return to Forest
  const handleNextSection = () => {
    if (previousScreen === 'world') {
      setScreen('world')
      return
    }

    if (nextLocation && !getMissionLockReason(nextLocation.id)) {
      setSelectedLocation(nextLocation)
      setScreen('location')
    } else {
      setScreen('map')
    }
  }

  const handleReturnFromPuzzle = () => {
    if (previousScreen === 'world') {
      setScreen('world')
    } else {
      setScreen('map')
    }
  }

  const completedLocationIds = useMemo(() => getCompletedLocationIds(storyState), [storyState])
  const homeChapter = STORY_CHAPTERS.find((chapter) => chapter.id === storyState.currentChapterId)
  const homeProgress = {
    chapterLabel: homeChapter?.numberLabel ?? 'Prologue',
    chapterTitle: homeChapter?.title ?? 'Into the Unknown',
    level: playerState.level,
    xp: playerState.xp,
    relics: playerState.relics,
    sitesRestored: playerState.completedSiteIds.length,
  }

  if (endingPage && sanctuary.basin?.solved) {
    return <EndingBook start={endingPage} presentation={sanctuary.ending?.presentation}
      save={savePresentation} lastIssue={session.lastIssue} onRecovery={onRecovery} onClose={() => setEndingPage(null)} />
  }

  return (
    <Expedition.Provider value={{paused: frozen, pause}}>
    <InvestigationContext.Provider value={investigationApi}>
    <main className="home-screen">
      {started && <>
      {autosaveFailed && (
        <p className="puzzle-feedback puzzle-error" role="alert">
          Autosave failed. Unsaved changes may be lost. {session.lastIssue() === 'quota' ? 'Storage is full.' : 'Check browser storage access.'}
          <button type="button" className="primary-button" onClick={() => {
            if (latestSavePayloadRef.current) setAutosaveFailed(!write(latestSavePayloadRef.current))
          }}>Retry saving</button>
          <button type="button" className="primary-button" onClick={() => onRecovery(session.lastIssue() ?? 'write_failed')}>
            Leave unsaved changes and open recovery
          </button>
        </p>
      )}
      {/* MISSION COMPLETION NOTIFICATION BANNER (shown outside temple so temple restoration banner stays clean) */}
      {completionToast && viewScreen !== 'temple' && viewScreen !== 'aqueduct_temple' && (
        <aside className="forest-completion-toast" role="status" aria-live="polite">
          <div className="toast-icon">✦</div>
          <div className="toast-content">
            <span className="toast-label">MISSION ACCOMPLISHED</span>
            <strong className="toast-name">{completionToast.title}</strong>
            <p className="toast-desc">
              +{completionToast.xp} XP AWARDED · UNLOCKED: {completionToast.relic}
            </p>
          </div>
        </aside>
      )}

      {/* 1. FORGOTTEN FOREST WORLD (Persistent 3D WebGL + Rapier Primary to eliminate puzzle-return shader hitch, 2D Top-Down Fallback) */}
      {rendererMode === '3d' && !underground && sanctuary.room === 'surface' && (
        <div
          key={worldRevision}
          className={viewScreen === 'world' ? 'world-stage-visible' : 'world-stage-hidden'}
          aria-hidden={viewScreen !== 'world'}
          inert={viewScreen !== 'world'}
        >
          <SceneBoundary onFailure={handleGraphicsFailure}>
            <Suspense fallback={sceneLoading}>
              <ForestWorld3D
                playerState={playerState}
                quests={quests}
                activeQuestId={activeQuestId}
                storyState={storyState}
                getMissionLockReason={getMissionLockReason}
                threshold={thresholdEligible ? threshold : undefined}
                southernTarget={southernTarget}
                southernObjective={southernObjective}
                thresholdPanelOpen={Boolean(thresholdPanel)}
                onThresholdStation={handleThresholdStation}
                onReplaySentinel={threshold.completed ? handleReplaySentinel : undefined}
                surveyAlignment={silentMeridian}
                onChangeSurveyAlignment={setSilentMeridian}
                onUnlockDiscovery={handleUnlockDiscovery}
                worldExpansion={worldExpansion}
                activeCinematicId={activeForestCinematic}
                isActive={viewScreen === 'world'}
                positionRef={forestPositionRef}
                onUpdatePlayerState={setPlayerState}
                onLaunchMission={handleLaunchMissionFromWorld}
                onDiscoverQuest={handleDiscoverQuest}
                onSelectActiveQuest={handleSelectActiveQuest}
                onTriggerStoryEvent={handleTriggerStoryEvent}
                onExploreFogCells={handleExploreFogCells}
                onDiscoverRegion={handleDiscoverRegion}
                onDiscoverViewpoint={handleDiscoverViewpoint}
                onAddWaypoint={handleAddWaypoint}
                onRemoveWaypoint={handleRemoveWaypoint}
                onStartCinematic={setActiveForestCinematic}
                onCompleteCinematic={handleCompleteForestCinematic}
                onExitToMenu={handleExitForestToMenu}
                onOpenMap={handleOpenWorldMap}
                onSwitchTo2D={handleSwitchWorldTo2D}
              />
            </Suspense>
          </SceneBoundary>
        </div>
      )}

      {viewScreen === 'world' && rendererMode === '2d' && !sanctuaryInterior && (
        <TopDownForestWorld
          key={worldRevision}
          threshold={thresholdEligible ? threshold : undefined}
          southernTarget={southernTarget}
          southernObjective={southernObjective}
          thresholdPanelOpen={Boolean(thresholdPanel)}
          onThresholdStation={handleThresholdStation}
          onReplaySentinel={threshold.completed ? handleReplaySentinel : undefined}
          playerState={playerState}
          quests={quests}
          activeQuestId={activeQuestId}
          storyState={storyState}
          getMissionLockReason={getMissionLockReason}
          onUpdatePlayerState={setPlayerState}
          onLaunchMission={handleLaunchMissionFromWorld}
          onDiscoverQuest={handleDiscoverQuest}
          onSelectActiveQuest={handleSelectActiveQuest}
          onExitToMenu={pause}
          onOpenMap={() => setScreen('map')}
          onSwitchTo3D={handleSwitchWorldTo3D}
          rendererNotice={renderer.issue
            ? `${GRAPHICS_MESSAGES[renderer.issue]} Playing in 2D.${underground ? ' Retry 3D to resume the underground expedition.' : ''}`
            : underground ? 'The underground expedition requires 3D. Switch to 3D to resume it.' : undefined}
          canRetry3D={renderer.issue !== 'unsupported'}
        />
      )}

      {/* 1.5. SUBTERRANEAN ANCIENT TEMPLE: THE SUNKEN WATER GATE */}
      {viewScreen === 'temple' && (
        <SceneBoundary onFailure={handleGraphicsFailure}>
          <Suspense fallback={sceneLoading}>
            <SunkenWaterGateTemple3D
              playerState={playerState}
              quests={quests}
              activeQuestId={activeQuestId}
              storyState={storyState}
              onTriggerStoryEvent={handleTriggerStoryEvent}
              onMarkCinematicViewed={handleMarkCinematicViewed}
              onUpdatePlayerState={setPlayerState}
              onCompleteQuest={handleCompleteSunkenGateTemple}
              onReturnToForest={handleReturnFromTemple}
              onSwitchTo2D={handleSwitchWorldTo2D}
            />
          </Suspense>
        </SceneBoundary>
      )}

      {/* 1.6. SUBTERRANEAN COMPLEX: THE WHISPERING AQUEDUCT (CHAPTER 2) */}
      {viewScreen === 'aqueduct_temple' && (
        <SceneBoundary onFailure={handleGraphicsFailure}>
          <Suspense fallback={sceneLoading}>
            <WhisperingAqueductTemple3D
              playerState={playerState}
              quests={quests}
              activeQuestId={activeQuestId}
              storyState={storyState}
              initialAqueductSave={aqueductTemple}
              onUpdateAqueductSave={setAqueductTemple}
              onTriggerStoryEvent={handleTriggerStoryEvent}
              onMarkCinematicViewed={handleMarkCinematicViewed}
              onUpdatePlayerState={setPlayerState}
              onCompleteQuest={handleCompleteWhisperingAqueductTemple}
              onReturnToForest={handleReturnFromAqueductTemple}
              onSwitchTo2D={handleSwitchWorldTo2D}
            />
          </Suspense>
        </SceneBoundary>
      )}

      {/* 3. ADVENTURE MAP */}
      {(screen === 'map' || blockedMission) && (
        <AdventureMap initialLevel={atlasLevel} onLevelChange={setAtlasLevel}
          locations={locationsList}
          completedLocationIds={completedLocationIds}
          onNavigate={next => { if (next === 'home') { setScreen('world'); goHome() } else setScreen(next) }}
          onSelectLocation={handleMapSelection}
        />
      )}

      {/* 4. LOCATION PREVIEW */}
      {screen === 'location' && !blockedMission && (
        <LocationPreview
          location={selectedLocation}
          completed={completedLocationIds.includes(selectedLocation.id)}
          onNavigate={handleMissionNavigation}
        />
      )}

      {/* 5. MISSION BRIEFING */}
      {screen === 'briefing' && !blockedMission && (
        <MissionBriefing
          location={selectedLocation}
          onNavigate={handleMissionNavigation}
          expeditionCopy={selectedLocation.id === THRESHOLD_LOCATION_ID ? {
            title: 'Uncharted Tributaries',
            instructions: ['Read the wardens’ plate at the Forbidden Threshold.', 'Survey Eternal Grove and Blackwater Basin in either order.', 'Test the Sentinel Bypass at the Monolith of Echoes.'],
            action: threshold.inRoute ? 'Resume the expedition' : 'Follow the southern overflow',
          } : selectedLocation.id === CHAPTER5_LOCATION_ID ? {
            title: 'Chapter 5 · The Last Sanctuary',
            instructions: [CHAPTER5_LEAD, 'Recover the crossing allocations, then follow the pylon trail to the bronze Sanctuary doors.'],
            action: sanctuary.entered ? 'Resume The Last Sanctuary' : 'Travel to the Forgotten Catacombs',
          } : selectedLocation.id === FINAL_LOCATION_ID ? {
            title: 'The Return of the Tide',
            instructions: [FINAL_LEAD, 'Enter the Gallery and compare the three outlets with the sealed return.'],
            action: 'Visit the Convergence Gallery entrance',
          } : undefined}
          saveFailed={thresholdWriteFailed}
        />
      )}

      {/* 6. INTERACTIVE CONDUIT PUZZLE */}
      {screen === 'puzzle' && !blockedMission && (
        <div className="game-screen">
          <GameHeader
            onBack={handleReturnFromPuzzle}
            backLabel={previousScreen === 'world' ? 'Forest Wilderness' : 'Mission Briefing'}
            sectionLabel={`EXPEDITION 00${selectedLocation.id}`}
          />

          <div className="game-content">
            {selectedLocation.id === RESERVOIR_LOCATION_ID && storyState.chapters.chapter_3 === 'completed' && (
              <p className="threshold-prologue-result" role="status">
                The cistern is holding. The southern channel is answering. {SOUTHERN_LEAD}
              </p>
            )}
            <PuzzleBoard
              key={currentPuzzle.id}
              level={currentPuzzle}
              hasNextSection={hasNextSection}
              onComplete={handleLevelComplete}
              onNextSection={handleNextSection}
              onReturnToMap={handleReturnFromPuzzle}
            />
          </div>
        </div>
      )}

      {viewScreen === 'world' && thresholdPanel && 'station' in thresholdPanel && (
        <ThresholdFieldPanel
          station={thresholdPanel.station}
          eligible={thresholdEligible}
          progress={threshold}
          failed={thresholdWriteFailed}
          archiveRead={sanctuary.allocations}
          onAction={() => handleThresholdAction(thresholdPanel.station)}
          onClose={closeThresholdPanel}
        />
      )}
      {viewScreen === 'world' && thresholdPanel && 'board' in thresholdPanel && (
        <ThresholdDialog title="Sentinel Bypass" board onClose={closeThresholdPanel}>
          <PuzzleBoard
            level={SENTINEL_BOARD}
            initialRotations={thresholdPanel.board === 'mission' ? threshold.rotations : undefined}
            onRotationsChange={thresholdPanel.board === 'mission'
              ? (rotations) => setThreshold((progress) => progress.completed ? progress : { ...progress, rotations })
              : undefined}
            onComplete={handleSentinelWin}
            onNextSection={closeThresholdPanel}
            completionCopy={thresholdPanel.board === 'mission' ? {
              title: 'Sentinel Bypass restored',
              description: `The Monolith returns a clear signal. The expedition awarded 400 XP and the Tributary Warden’s Seal. ${TRANSIT_ORDER} ${CHAPTER5_LEAD} Chapter 5 is now available.`,
              nextLabel: 'Return to the Monolith',
            } : {
              title: 'Sentinel Bypass replayed',
              description: 'The test confirms that the bypass still holds. The restored expedition is recorded in your Journal.',
              nextLabel: 'Return to exploration',
            }}
          />
        </ThresholdDialog>
      )}

      {sanctuaryInterior && sanctuary.room !== 'surface' && (
        <SanctuaryInterior
          key={sanctuary.room}
          room={sanctuary.room} progress={sanctuary} mode={rendererMode}
          locked={Boolean(sanctuaryPanel) || sanctuaryJournal}
          onStation={setSanctuaryPanel}
          onSwitch={() => switchRendererMode(rendererMode === '2d' ? '3d' : '2d')}
          onJournal={() => setSanctuaryJournal(true)}
          onGraphicsFailure={handleGraphicsFailure}
          allow3D={renderer.issue !== 'unsupported'}
          graphicsNotice={renderer.issue && GRAPHICS_MESSAGES[renderer.issue]}
        />
      )}

      {sanctuaryInterior && sanctuaryJournal && (
        <QuestJournal isOpen quests={quests} activeQuestId={activeQuestId} storyState={storyState}
          onClose={() => setSanctuaryJournal(false)}
          onSelectActiveQuest={(id) => { handleSelectActiveQuest(id); setSanctuaryJournal(false) }} />
      )}

      {sanctuaryInterior && sanctuaryPanel && (
        <SanctuaryPanel key={sanctuaryPanel} panel={sanctuaryPanel} progress={sanctuary}
          failed={thresholdWriteFailed} onClose={closeSanctuaryPanel}
          onEnding={() => {
            if (!sanctuary.ending) return
            closeSanctuaryPanel()
            setEndingPage(sanctuary.ending.presentation === 'credits_pending' ? 'credits' : 'record')
          }}
          onOpenBasin={() => {
            if (canUseBasin && sanctuaryPanel === 'basin') setSanctuaryPanel('convergenceBoard')
          }}
          onBasinEdit={board => saveBasin(board, false)}
          onBasinRelease={board => {
            if (!saveBasin(board, true)) return false
            playWaterSurgeChime()
          }}
          onGallery={handleGallery} onRead={handleSanctuaryRecord} onMatch={handleSanctuaryMatch}
          onOpenBoard={openServiceBoard} onLeave={leaveSanctuary} onWin={handleSanctuaryWin}
          onRotate={(rotations) => setSanctuary((previous) => previous.completed ? previous : { ...previous, rotations })} />
      )}

      {/* FOOTER (Shown on non-world non-temple screens) */}
      {viewScreen !== 'world' && viewScreen !== 'temple' && viewScreen !== 'aqueduct_temple' && (
        <footer className="home-footer">
          <span>© THE HIDDEN ATLAS</span>
          <span>EXPLORE · UNDERSTAND · DISCOVER</span>
        </footer>
      )}
      {playable && !activeForestCinematic && screen !== 'puzzle' && <PauseButton />}
      <DiscoveryNotice story={storyState} active={playable && !menu && !inspecting && !endingPage}
        onInspect={(id) => {
          if (!document.querySelector('.cinematic-overlay-root')) setInspecting(id)
        }} />
      {inspecting && (
        <QuestJournal isOpen quests={quests} activeQuestId={activeQuestId} storyState={storyState}
          inspectRecordId={inspecting}
          onClose={() => setInspecting(null)}
          onSelectActiveQuest={(id) => { setInspecting(null); handleSelectActiveQuest(id) }} />
      )}
      </>}
      {menu && <dialog className="expedition-layer" ref={menuRef} aria-label={browse ? 'Adventure Map' : menu === 'pause' ? 'Expedition paused' : 'Adventure Home'}
        onKeyDown={event => {
          event.stopPropagation()
          if (menu === 'replace') return
          if (event.repeat || (event.target instanceof HTMLElement && event.target.closest('input,textarea,select,[contenteditable=true]'))) return
          if (homeJournalOpen || homeSettingsOpen) {
            if (event.code === 'KeyJ') setHomeJournalOpen(false)
            if (event.code === 'KeyG') setHomeSettingsOpen(false)
            return
          }
          if (event.target instanceof HTMLElement && event.target.closest('dialog') !== event.currentTarget) return
          if (event.code === 'KeyM') setBrowse(browse ? null : 'map')
          if (event.code === 'KeyJ') setHomeJournalOpen(true)
          if (event.code === 'KeyG') setHomeSettingsOpen(true)
          if (event.code === 'KeyP' && menu === 'pause' && !browse) resume()
        }}
        onCancel={event => {
          if (event.target !== event.currentTarget) return
          event.preventDefault()
          if (browse) setBrowse(browse === 'briefing' ? 'location' : browse === 'location' ? 'map' : null)
          else if (menu === 'pause') resume()
          else if (menu === 'replace') setMenu('home')
        }}>
        {browse === 'map' ? <AdventureMap initialLevel={atlasLevel} onLevelChange={setAtlasLevel}
          locations={locationsList} completedLocationIds={completedLocationIds}
          onNavigate={next => next === 'world' ? resume() : setBrowse(null)}
          onSelectLocation={location => { setPreview(location); setBrowse('location') }} />
        : browse === 'location' ? <LocationPreview location={preview} completed={completedLocationIds.includes(preview.id)} onNavigate={setBrowse} />
        : browse === 'briefing' ? <MissionBriefing location={preview}
          expeditionCopy={{title: preview.name, instructions: [preview.objective, 'Return to your expedition to travel from the current checkpoint.'], action: started || initialSave ? 'Continue Adventure' : 'Start Expedition'}}
          onNavigate={next => next === 'puzzle' ? resume() : setBrowse(next)} />
        : menu === 'home' ? <HomeScreen progress={homeProgress} existing={Boolean(initialSave || started)}
          resumeNote={started ? 'Resume this session · reload uses the saved checkpoint' :
            initialSave?.activeScreen === 'temple' ? 'Resume at the forest entrance · temple interior unavailable' :
            underground && rendererMode === '2d' ? 'Surface fallback · switch to 3D for the Aqueduct' : undefined}
          onNavigate={next => next === 'world' ? resume() : setBrowse('map')}
          onNew={() => { setResetError(false); setMenu('replace') }}
          onOpenJournal={() => setHomeJournalOpen(true)} onOpenSettings={() => setHomeSettingsOpen(true)} />
        : menu === 'replace' ? <section className="expedition-card">
          <h2>Replace this expedition?</h2>
          <p>{homeProgress.chapterTitle} · {playerState.xp} XP · {playerState.relics.length} relics</p>
          <p>This replaces your only campaign save, including missions, discoveries, puzzle progress and ending. Export the stored checkpoint first to keep a copy. Audio and graphics preferences stay.</p>
          <button autoFocus onClick={() => setMenu('home')}>Cancel</button>
          <ExportSave />
          <button onClick={() => {
            const next = session.replaceExpedition()
            if (next) onReplace(next)
            else setResetError(true)
          }}>Replace save and start new expedition</button>
          {resetError && <p role="alert">Replacement failed. Reload to check storage and ownership. No save was deleted.</p>}
        </section> : <section className="expedition-card">
          <h2>Expedition paused</h2>
          <button autoFocus onClick={resume}>Resume</button>
          <button onClick={() => setHomeJournalOpen(true)}>Explorer Journal</button>
          <button onClick={() => setBrowse('map')}>Adventure Map</button>
          <button onClick={() => setHomeSettingsOpen(true)}>Settings</button>
          <button disabled={thresholdWriteFailed} onClick={goHome}>Return to Home</button>
          <p role="status">{thresholdWriteFailed ? 'Resume and resolve the failed checkpoint first.' : autosaveFailed ? 'Save failed. Resume to recover or retry Return to Home.' : 'Home writes the supported checkpoint. Temporary positions and puzzle edits may only survive in this tab.'}</p>
        </section>}
        {browse && <button className="atlas-pause" onClick={() => setBrowse(null)}>Close map</button>}
        <QuestJournal isOpen={homeJournalOpen} quests={quests} activeQuestId={activeQuestId} storyState={storyState}
          onClose={() => setHomeJournalOpen(false)}
          onSelectActiveQuest={id => { setHomeJournalOpen(false); handleSelectActiveQuest(id) }} />
        <SettingsModal isOpen={homeSettingsOpen} preferences={homeGraphicsPrefs}
          recommendedQuality={homeRecommendedQuality} rendererMode={rendererMode} metrics={null}
          onChangePreferences={next => {
            setHomeGraphicsPrefs(next)
            saveGraphicsPreferences(next)
            window.dispatchEvent(new Event('atlas-settings'))
          }}
          onSwitchRenderer={started ? undefined : switchRendererMode} onClose={() => setHomeSettingsOpen(false)} />
      </dialog>}
    </main>
    </InvestigationContext.Provider>
    </Expedition.Provider>
  )
}

export default App
