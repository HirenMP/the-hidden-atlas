import { useCallback, useEffect, useRef, useState } from 'react'
import './App.css'

import HomeScreen from './components/HomeScreen'
import AdventureMap from './components/AdventureMap'
import LocationPreview from './components/LocationPreview'
import MissionBriefing from './components/MissionBriefing'
import GameHeader from './components/GameHeader'
import PuzzleBoard from './components/puzzle/PuzzleBoard'
import TopDownForestWorld from './components/world/TopDownForestWorld'
import ForestWorld3D from './game/world/ForestWorld3D'
import SunkenWaterGateTemple3D from './game/temple/SunkenWaterGateTemple3D'
import WhisperingAqueductTemple3D from './game/temple/WhisperingAqueductTemple3D'
import {
  createInitialAqueductSaveData,
  type AqueductMissionSaveData,
} from './game/temple/aqueductTypes'

import { locations as initialLocations } from './data/locations'
import { puzzleLevels } from './game/puzzleLevels'
import { loadGame, saveGame, type WorldExpansionSaveData } from './game/save/saveManager'
import {
  acceptQuest,
  completeQuest,
  createInitialQuests,
  discoverQuest,
} from './game/quests/questManager'
import {
  createInitialStoryState,
  markCinematicViewed,
  reconcileStoryWithPhase4Progress,
  triggerStoryEvent,
} from './game/story/storyManager'
import type {
  CinematicId,
  StoryEventId,
  StoryProgressState,
} from './game/story/storyTypes'
import type { Quest, QuestState } from './game/quests/questTypes'
import type { ForestSite, Location, PlayerExplorerState, Screen } from './types/game'

function App() {
  const initialSave = loadGame()

  const [screen, setScreen] = useState<Screen>(() => {
    if (
      initialSave?.activeScreen === 'aqueduct_temple' &&
      initialSave.aqueductTemple?.entered &&
      !initialSave.aqueductTemple.relicCollected
    ) {
      return 'aqueduct_temple'
    }
    return 'world'
  })
  const [previousScreen, setPreviousScreen] = useState<Screen>('world')
  const [rendererMode, setRendererMode] = useState<'3d' | '2d'>(() => {
    try {
      return window.localStorage.getItem('tideline_renderer_mode') === '2d' ? '2d' : '3d'
    } catch {
      return '3d'
    }
  })

  const switchRendererMode = useCallback((mode: '3d' | '2d') => {
    setRendererMode(mode)
    try {
      window.localStorage.setItem('tideline_renderer_mode', mode)
    } catch {
      // Ignore storage failures
    }
  }, [])
  const [locationsList, setLocationsList] = useState<Location[]>(() => {
    if (initialSave?.unlockedLocationIds) {
      return initialLocations.map((loc) => ({
        ...loc,
        unlocked: initialSave.unlockedLocationIds.includes(loc.id) || loc.id === 1,
      }))
    }
    return initialLocations
  })
  const [selectedLocation, setSelectedLocation] =
    useState<Location>(initialLocations[0])

  // Persistent Player state across Forest exploration
  const [playerState, setPlayerState] = useState<PlayerExplorerState>(() => {
    if (initialSave) {
      return {
        x: initialSave.player.x,
        y: initialSave.player.y,
        facing: 'south',
        xp: initialSave.player.xp,
        level: initialSave.player.level,
        relics: initialSave.player.relics,
        completedSiteIds: initialSave.quests.completedQuestIds,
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
  const [quests, setQuests] = useState<Quest[]>(() =>
    createInitialQuests(initialSave?.quests.states)
  )

  const [activeQuestId, setActiveQuestId] = useState<string | null>(() =>
    initialSave?.quests.activeQuestId ?? 'quest_sunken_gate'
  )

  const [discoveredSiteIds, setDiscoveredSiteIds] = useState<string[]>(() =>
    initialSave?.discoveredSiteIds ?? []
  )

  const [storyState, setStoryState] = useState<StoryProgressState>(() => {
    const base = initialSave?.story ?? createInitialStoryState()
    return reconcileStoryWithPhase4Progress(
      base,
      initialSave?.quests.completedQuestIds ?? [],
      initialSave?.player.relics ?? [],
      createInitialQuests(initialSave?.quests.states)
    )
  })

  // Play opening cinematic automatically ONLY for brand-new 3D games
  const [activeForestCinematic, setActiveForestCinematic] = useState<CinematicId | null>(() =>
    !initialSave && rendererMode === '3d' ? 'opening_prologue' : null
  )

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

  // Debounced auto-save to localStorage so exploration & fog updates never stall frames
  const latestSavePayloadRef = useRef<Parameters<typeof saveGame>[0] | null>(null)
  useEffect(() => {
    const states: Record<string, QuestState> = {}
    for (const q of quests) {
      states[q.id] = q.state
    }

    const payload: Parameters<typeof saveGame>[0] = {
      version: 2,
      timestamp: Date.now(),
      player: {
        x: Math.round(playerState.x),
        y: Math.round(playerState.y),
        stamina: playerState.stamina ?? 100,
        xp: playerState.xp,
        level: playerState.level,
        relics: playerState.relics,
      },
      quests: {
        states,
        activeQuestId,
        completedQuestIds: playerState.completedSiteIds,
      },
      discoveredSiteIds,
      unlockedLocationIds: locationsList.filter((l) => l.unlocked).map((l) => l.id),
      activeScreen:
        screen === 'aqueduct_temple' || screen === 'temple' ? screen : 'world',
      story: storyState,
      worldExpansion,
      aqueductTemple,
    }
    latestSavePayloadRef.current = payload
    const timer = setTimeout(() => {
      saveGame(payload)
    }, 300)
    return () => clearTimeout(timer)
  }, [playerState, quests, activeQuestId, discoveredSiteIds, locationsList, storyState, worldExpansion, aqueductTemple, screen])

  useEffect(() => {
    const flushSave = () => {
      if (latestSavePayloadRef.current) {
        saveGame(latestSavePayloadRef.current)
      }
    }
    window.addEventListener('beforeunload', flushSave)
    window.addEventListener('pagehide', flushSave)
    return () => {
      window.removeEventListener('beforeunload', flushSave)
      window.removeEventListener('pagehide', flushSave)
      flushSave()
    }
  }, [])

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

  // Launch mission directly from Forest ruin inspection
  const handleLaunchMissionFromWorld = useCallback(
    (site: ForestSite) => {
      const loc = locationsList.find((l) => l.id === site.locationId)
      if (loc) {
        setSelectedLocation(loc)
        setPreviousScreen('world')
        setQuests((prev) => acceptQuest(prev, site.id))
        setActiveQuestId(site.id)
        if (site.id === 'site_sunken_gate' && rendererMode === '3d') {
          // Transition into the 3D Subterranean Temple!
          setScreen('temple')
        } else if (site.id === 'site_whispering_aqueduct' && rendererMode === '3d') {
          const ch1Done =
            playerState.completedSiteIds.includes('site_sunken_gate') ||
            storyState.chapters.chapter_1 === 'completed'
          if (ch1Done) {
            setScreen('aqueduct_temple')
          }
        } else {
          setScreen('puzzle')
        }
      }
    },
    [locationsList, rendererMode, playerState.completedSiteIds, storyState.chapters.chapter_1]
  )

  // Complete Sunken Gate quest from the underground temple exploration
  const handleCompleteSunkenGateTemple = () => {
    const loc = locationsList.find((l) => l.id === 1) ?? locationsList[0]
    setSelectedLocation(loc)

    if (nextLocation) {
      setLocationsList((prev) =>
        prev.map((l) =>
          l.id === nextLocation.id ? { ...l, unlocked: true } : l
        )
      )
    }

    const { updatedQuests, completedQuest, rewardGiven } = completeQuest(quests, 1)
    setQuests(updatedQuests)

    if (rewardGiven && completedQuest) {
      setPlayerState((prev) => {
        const newXp = prev.xp + completedQuest.rewards.xp
        const newLevel = Math.floor(newXp / 300) + 1
        const newRelics = prev.relics.includes(completedQuest.rewards.relicName)
          ? prev.relics
          : [...prev.relics, completedQuest.rewards.relicName]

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
        xp: completedQuest.rewards.xp,
        relic: completedQuest.rewards.relicName,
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

    setLocationsList((prev) =>
      prev.map((l) => (l.id === 3 ? { ...l, unlocked: true } : l))
    )

    const { updatedQuests, completedQuest, rewardGiven } = completeQuest(quests, 2)
    setQuests(updatedQuests)

    if (rewardGiven && completedQuest) {
      setPlayerState((prev) => {
        const newXp = prev.xp + completedQuest.rewards.xp
        const newLevel = Math.floor(newXp / 300) + 1
        const newRelics = prev.relics.includes(completedQuest.rewards.relicName)
          ? prev.relics
          : [...prev.relics, completedQuest.rewards.relicName]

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
        xp: completedQuest.rewards.xp,
        relic: completedQuest.rewards.relicName,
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
      handleTriggerStoryEvent('aqueduct_returned_to_forest')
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

  // When a puzzle is completed, complete quest (idempotent), unlock next location, and award rewards
  const handleLevelComplete = () => {
    if (nextLocation) {
      setLocationsList((prev) =>
        prev.map((loc) =>
          loc.id === nextLocation.id ? { ...loc, unlocked: true } : loc
        )
      )
    }

    // Complete quest through quest manager (prevents duplicate rewards)
    const { updatedQuests, completedQuest, rewardGiven } = completeQuest(
      quests,
      selectedLocation.id
    )
    setQuests(updatedQuests)

    if (rewardGiven && completedQuest) {
      setPlayerState((prev) => {
        const newXp = prev.xp + completedQuest.rewards.xp
        const newLevel = Math.floor(newXp / 300) + 1
        const newRelics = prev.relics.includes(completedQuest.rewards.relicName)
          ? prev.relics
          : [...prev.relics, completedQuest.rewards.relicName]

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
        xp: completedQuest.rewards.xp,
        relic: completedQuest.rewards.relicName,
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
    setActiveQuestId(questId)
    setQuests((prev) => acceptQuest(prev, questId))
  }, [])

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

  const handleExitForestToMenu = useCallback(() => setScreen('home'), [])
  const handleOpenWorldMap = useCallback(() => setScreen('map'), [])
  const handleSwitchWorldTo2D = useCallback(() => switchRendererMode('2d'), [switchRendererMode])

  // Move to the next section or return to Forest
  const handleNextSection = () => {
    if (previousScreen === 'world') {
      setScreen('world')
      return
    }

    if (nextLocation) {
      const unlockedNext = { ...nextLocation, unlocked: true }
      setLocationsList((prev) =>
        prev.map((loc) =>
          loc.id === unlockedNext.id ? unlockedNext : loc
        )
      )
      setSelectedLocation(unlockedNext)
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

  return (
    <main className="home-screen">
      {/* MISSION COMPLETION NOTIFICATION BANNER (shown outside temple so temple restoration banner stays clean) */}
      {completionToast && screen !== 'temple' && screen !== 'aqueduct_temple' && (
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
      {rendererMode === '3d' && (
        <div
          className={screen === 'world' ? 'world-stage-visible' : 'world-stage-hidden'}
          aria-hidden={screen !== 'world'}
        >
          <ForestWorld3D
            playerState={playerState}
            quests={quests}
            activeQuestId={activeQuestId}
            storyState={storyState}
            worldExpansion={worldExpansion}
            activeCinematicId={activeForestCinematic}
            isActive={screen === 'world'}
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
        </div>
      )}

      {screen === 'world' && rendererMode === '2d' && (
        <>
          <TopDownForestWorld
            playerState={playerState}
            quests={quests}
            activeQuestId={activeQuestId}
            onUpdatePlayerState={setPlayerState}
            onLaunchMission={handleLaunchMissionFromWorld}
            onDiscoverQuest={handleDiscoverQuest}
            onSelectActiveQuest={handleSelectActiveQuest}
            onExitToMenu={() => setScreen('home')}
            onOpenMap={() => setScreen('map')}
          />
          <button
            type="button"
            className="switch-3d-float-btn"
            onClick={() => switchRendererMode('3d')}
          >
            🌲 Switch to 3D Forest
          </button>
        </>
      )}

      {/* 1.5. SUBTERRANEAN ANCIENT TEMPLE: THE SUNKEN WATER GATE */}
      {screen === 'temple' && (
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
        />
      )}

      {/* 1.6. SUBTERRANEAN COMPLEX: THE WHISPERING AQUEDUCT (CHAPTER 2) */}
      {screen === 'aqueduct_temple' && (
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
        />
      )}

      {/* 2. HOME SCREEN */}
      {screen === 'home' && (
        <HomeScreen onNavigate={setScreen} />
      )}

      {/* 3. ADVENTURE MAP */}
      {screen === 'map' && (
        <AdventureMap
          locations={locationsList}
          onNavigate={setScreen}
          onSelectLocation={setSelectedLocation}
        />
      )}

      {/* 4. LOCATION PREVIEW */}
      {screen === 'location' && (
        <LocationPreview
          location={selectedLocation}
          onNavigate={setScreen}
        />
      )}

      {/* 5. MISSION BRIEFING */}
      {screen === 'briefing' && (
        <MissionBriefing
          location={selectedLocation}
          onNavigate={setScreen}
        />
      )}

      {/* 6. INTERACTIVE CONDUIT PUZZLE */}
      {screen === 'puzzle' && (
        <div className="game-screen">
          <GameHeader
            onBack={handleReturnFromPuzzle}
            backLabel={previousScreen === 'world' ? 'Forest Wilderness' : 'Mission Briefing'}
            sectionLabel={`EXPEDITION 00${selectedLocation.id}`}
          />

          <div className="game-content">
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

      {/* FOOTER (Shown on non-world non-temple screens) */}
      {screen !== 'world' && screen !== 'temple' && screen !== 'aqueduct_temple' && (
        <footer className="home-footer">
          <span>© TIDELINE — THE LOST CIVILIZATION</span>
          <span>EXPLORE · RESTORE · AWAKEN</span>
        </footer>
      )}
    </main>
  )
}

export default App
