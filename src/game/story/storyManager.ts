import {
  CODEX_ENTRIES,
  INITIAL_CHAPTER_STATES,
  RELIC_MEMORIES,
} from './storyData.ts'
import type {
  ChapterId,
  ChapterState,
  CinematicId,
  StoryEventId,
  StoryProgressState,
} from './storyTypes.ts'
import type { Quest } from '../quests/questTypes.ts'

function appendUnique<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list : [...list, item]
}

export function createInitialStoryState(): StoryProgressState {
  const defaultCodex = CODEX_ENTRIES.filter((e) => e.unlockedByDefault).map((e) => e.id)
  return {
    currentChapterId: 'prologue',
    chapters: { ...INITIAL_CHAPTER_STATES },
    triggeredEvents: [],
    discoveredInscriptions: [],
    unlockedCodexIds: defaultCodex,
    viewedCinematics: [],
    unlockedMemories: [],
    openingCinematicCompleted: false,
  }
}

export function unlockCodexEntry(
  state: StoryProgressState,
  codexId: string
): StoryProgressState {
  if (state.unlockedCodexIds.includes(codexId)) return state
  return {
    ...state,
    unlockedCodexIds: [...state.unlockedCodexIds, codexId],
  }
}

export function markCinematicViewed(
  state: StoryProgressState,
  cinematicId: CinematicId
): StoryProgressState {
  const viewedCinematics = appendUnique(state.viewedCinematics, cinematicId)
  const openingCinematicCompleted =
    state.openingCinematicCompleted || cinematicId === 'opening_prologue'

  if (
    viewedCinematics === state.viewedCinematics &&
    openingCinematicCompleted === state.openingCinematicCompleted
  ) {
    return state
  }

  return {
    ...state,
    viewedCinematics,
    openingCinematicCompleted,
  }
}

/**
 * Applies a narrative event idempotently (one-time events never re-trigger rewards or duplicate entries).
 */
export function triggerStoryEvent(
  state: StoryProgressState,
  eventId: StoryEventId,
  payload?: { inscriptionId?: string; codexId?: string; memoryId?: string }
): { nextState: StoryProgressState; isNewEvent: boolean } {
  const alreadyTriggered = state.triggeredEvents.includes(eventId)

  if (
    (eventId === 'reservoir_entered' || eventId === 'reservoir_restored') &&
    state.chapters.chapter_2 !== 'completed'
  ) {
    return { nextState: state, isNewEvent: false }
  }
  if (eventId === 'reservoir_entered' && (alreadyTriggered || state.chapters.chapter_3 === 'completed')) {
    return { nextState: state, isNewEvent: false }
  }
  if (eventId === 'reservoir_restored' && alreadyTriggered && state.chapters.chapter_3 === 'completed') {
    return { nextState: state, isNewEvent: false }
  }

  let next: StoryProgressState = {
    ...state,
    chapters: { ...state.chapters },
    triggeredEvents: alreadyTriggered
      ? state.triggeredEvents
      : [...state.triggeredEvents, eventId],
    discoveredInscriptions: [...state.discoveredInscriptions],
    unlockedCodexIds: [...state.unlockedCodexIds],
    viewedCinematics: [...state.viewedCinematics],
    unlockedMemories: [...state.unlockedMemories],
  }

  if (payload?.inscriptionId) {
    next.discoveredInscriptions = appendUnique(
      next.discoveredInscriptions,
      payload.inscriptionId
    )
    next.unlockedCodexIds = appendUnique(next.unlockedCodexIds, payload.inscriptionId)
  }

  if (payload?.codexId) {
    next.unlockedCodexIds = appendUnique(next.unlockedCodexIds, payload.codexId)
  }

  if (payload?.memoryId) {
    next.unlockedMemories = appendUnique(next.unlockedMemories, payload.memoryId)
  }

  switch (eventId) {
    case 'intro_cinematic_completed':
      next.openingCinematicCompleted = true
      next.viewedCinematics = appendUnique(next.viewedCinematics, 'opening_prologue')
      next.chapters.prologue = 'completed'
      if (next.chapters.chapter_1 === 'locked' || next.chapters.chapter_1 === 'available') {
        next.chapters.chapter_1 = 'started'
      }
      if (!alreadyTriggered && next.chapters.chapter_1 !== 'completed') {
        next.currentChapterId = 'chapter_1'
      }
      next.unlockedCodexIds = appendUnique(next.unlockedCodexIds, 'codex_camp_crystal')
      break

    case 'first_crystal_activation':
      next.unlockedCodexIds = appendUnique(next.unlockedCodexIds, 'codex_camp_crystal')
      break

    case 'ancient_site_discovered':
      if (payload?.codexId && payload.codexId !== 'codex_sunken_gate_site') {
        return { nextState: unlockCodexEntry(state, payload.codexId), isNewEvent: false }
      }
      if (next.chapters.chapter_1 !== 'completed') {
        next.chapters.chapter_1 = 'in_progress'
        next.currentChapterId = 'chapter_1'
      }
      next.unlockedCodexIds = appendUnique(next.unlockedCodexIds, 'codex_sunken_gate_site')
      break

    case 'archaeological_inscription_read':
      next.unlockedCodexIds = appendUnique(next.unlockedCodexIds, 'history_sacred_water')
      break

    case 'temple_entered':
      if (next.chapters.chapter_1 !== 'completed') {
        next.chapters.chapter_1 = 'in_progress'
      }
      next.viewedCinematics = appendUnique(next.viewedCinematics, 'temple_entrance')
      next.unlockedCodexIds = appendUnique(next.unlockedCodexIds, 'codex_twin_channels')
      break

    case 'hydraulic_mechanism_activated':
      if (next.chapters.chapter_1 !== 'completed') {
        next.chapters.chapter_1 = 'in_progress'
      }
      break

    case 'water_puzzle_solved':
    case 'gate_opened':
      next.viewedCinematics = appendUnique(next.viewedCinematics, 'temple_restoration')
      next.unlockedCodexIds = appendUnique(next.unlockedCodexIds, 'history_great_silence')
      break

    case 'relic_collected':
      next.unlockedCodexIds = appendUnique(
        next.unlockedCodexIds,
        'relic_verdant_sluice_talisman'
      )
      next.unlockedCodexIds = appendUnique(next.unlockedCodexIds, 'stela_sanctum')
      next.unlockedMemories = appendUnique(next.unlockedMemories, RELIC_MEMORIES[0].id)
      next.viewedCinematics = appendUnique(next.viewedCinematics, 'sanctum_relic_memory')
      break

    case 'returned_to_forest':
      if (next.triggeredEvents.includes('relic_collected') || next.triggeredEvents.includes('gate_opened')) {
        next.chapters.chapter_1 = 'completed'
        if (next.chapters.chapter_2 === 'locked') {
          next.chapters.chapter_2 = 'available'
        }
        next.viewedCinematics = appendUnique(next.viewedCinematics, 'forest_return_epilogue')
      }
      break

    case 'aqueduct_entered':
      if (next.chapters.chapter_2 !== 'completed') {
        next.chapters.chapter_2 = 'in_progress'
        next.currentChapterId = 'chapter_2'
      }
      next.viewedCinematics = appendUnique(next.viewedCinematics, 'aqueduct_entrance')
      next.unlockedCodexIds = appendUnique(next.unlockedCodexIds, 'codex_whispering_ravine')
      break

    case 'aqueduct_west_restored':
    case 'aqueduct_east_restored':
      if (next.chapters.chapter_2 !== 'completed') {
        next.chapters.chapter_2 = 'in_progress'
        next.currentChapterId = 'chapter_2'
      }
      next.viewedCinematics = appendUnique(next.viewedCinematics, 'aqueduct_branch_restored')
      break

    case 'aqueduct_master_restored':
      next.viewedCinematics = appendUnique(next.viewedCinematics, 'aqueduct_master_restoration')
      next.unlockedCodexIds = appendUnique(next.unlockedCodexIds, 'history_rivers_beneath')
      break

    case 'aqueduct_relic_collected':
      next.unlockedCodexIds = appendUnique(next.unlockedCodexIds, 'relic_prism_still_waters')
      next.unlockedCodexIds = appendUnique(next.unlockedCodexIds, 'stela_aqueduct_sanctum')
      next.unlockedMemories = appendUnique(next.unlockedMemories, 'memory_rivers_beneath')
      next.viewedCinematics = appendUnique(next.viewedCinematics, 'aqueduct_relic_memory')
      break

    case 'aqueduct_returned_to_forest':
      if (
        next.triggeredEvents.includes('aqueduct_relic_collected') ||
        next.triggeredEvents.includes('aqueduct_master_restored')
      ) {
        next.chapters.chapter_2 = 'completed'
        if (next.chapters.chapter_3 === 'locked') {
          next.chapters.chapter_3 = 'available'
        }
        next.viewedCinematics = appendUnique(next.viewedCinematics, 'aqueduct_return_epilogue')
      }
      break

    case 'reservoir_entered':
      next.chapters.chapter_3 = 'in_progress'
      if (state.currentChapterId === 'prologue' || state.currentChapterId === 'chapter_1' || state.currentChapterId === 'chapter_2') {
        next.currentChapterId = 'chapter_3'
      }
      break

    case 'reservoir_restored':
      next.chapters.chapter_3 = 'completed'
      if (next.chapters.chapter_4 === 'locked') {
        next.chapters.chapter_4 = 'available'
      }
      if (state.currentChapterId === 'prologue' || state.currentChapterId === 'chapter_1' ||
        state.currentChapterId === 'chapter_2' || state.currentChapterId === 'chapter_3') {
        next.currentChapterId = 'chapter_4'
      }
      break
  }

  return {
    nextState: next,
    isNewEvent: !alreadyTriggered,
  }
}

/**
 * Hydrates / migrates story state cleanly from existing Phase 4 save fields (completedSiteIds, relics, quests)
 * without forcing replay or duplicating rewards.
 */
export function reconcileStoryWithPhase4Progress(
  story: StoryProgressState,
  completedSiteIds: string[],
  relics: string[],
  quests: Quest[]
): StoryProgressState {
  let next = { ...story, chapters: { ...story.chapters } }
  // Legacy milestones can reconstruct a missing chapter pointer. Keep established post-Aqueduct progress.
  const hasPostAqueductStory = story.chapters.chapter_2 === 'completed'

  const gateDone =
    completedSiteIds.includes('site_sunken_gate') ||
    completedSiteIds.includes('quest_sunken_gate') ||
    relics.includes('Verdant Sluice Talisman') ||
    quests.some((q) => q.siteId === 'site_sunken_gate' && q.state === 'completed')

  if (gateDone) {
    next.openingCinematicCompleted = true
    next.chapters.prologue = 'completed'
    next.chapters.chapter_1 = 'completed'
    if (next.chapters.chapter_2 === 'locked') {
      next.chapters.chapter_2 = 'available'
    }
    if (!hasPostAqueductStory) next.currentChapterId = 'chapter_1'
    for (const ev of [
      'intro_cinematic_completed',
      'first_crystal_activation',
      'ancient_site_discovered',
      'temple_entered',
      'water_puzzle_solved',
      'gate_opened',
      'relic_collected',
      'returned_to_forest',
    ] as StoryEventId[]) {
      next.triggeredEvents = appendUnique(next.triggeredEvents, ev)
    }
    for (const cid of [
      'codex_camp_crystal',
      'codex_sunken_gate_site',
      'codex_twin_channels',
      'relic_verdant_sluice_talisman',
      'history_sacred_water',
      'history_great_silence',
      'stela_sanctum',
    ]) {
      next.unlockedCodexIds = appendUnique(next.unlockedCodexIds, cid)
    }
    next.unlockedMemories = appendUnique(next.unlockedMemories, 'memory_verdant_sluice')
  }

  const aqueductDone =
    completedSiteIds.includes('site_whispering_aqueduct') ||
    completedSiteIds.includes('quest_whispering_aqueduct') ||
    relics.includes('Prism of Still Waters') ||
    quests.some((q) => q.siteId === 'site_whispering_aqueduct' && q.state === 'completed')

  if (aqueductDone) {
    next.chapters.chapter_2 = 'completed'
    if (next.chapters.chapter_3 === 'locked') {
      next.chapters.chapter_3 = 'available'
    }
    if (!hasPostAqueductStory) next.currentChapterId = 'chapter_2'
    for (const ev of [
      'aqueduct_entered',
      'aqueduct_west_restored',
      'aqueduct_east_restored',
      'aqueduct_master_restored',
      'aqueduct_relic_collected',
      'aqueduct_returned_to_forest',
    ] as StoryEventId[]) {
      next.triggeredEvents = appendUnique(next.triggeredEvents, ev)
    }
    for (const cid of [
      'stela_chasm_sluice',
      'stela_dual_tributaries',
      'stela_west_valves',
      'stela_east_pressure',
      'stela_aqueduct_sanctum',
      'relic_prism_still_waters',
      'history_rivers_beneath',
    ]) {
      next.unlockedCodexIds = appendUnique(next.unlockedCodexIds, cid)
    }
    next.unlockedMemories = appendUnique(next.unlockedMemories, 'memory_rivers_beneath')
  }

  if (next.chapters.chapter_2 === 'completed' && next.chapters.chapter_3 === 'locked') {
    next.chapters.chapter_3 = 'available'
  }
  return next
}

export function getChapterStatusLabel(state: ChapterState): string {
  switch (state) {
    case 'completed':
      return 'COMPLETED'
    case 'in_progress':
      return 'IN PROGRESS'
    case 'started':
      return 'STARTED'
    case 'available':
      return 'AVAILABLE'
    default:
      return 'LOCKED'
  }
}

export function isValidChapterId(id: unknown): id is ChapterId {
  return (
    id === 'prologue' ||
    id === 'chapter_1' ||
    id === 'chapter_2' ||
    id === 'chapter_3' ||
    id === 'chapter_4' ||
    id === 'chapter_5' ||
    id === 'final_chapter'
  )
}
