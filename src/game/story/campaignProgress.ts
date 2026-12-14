import { FINAL_SITE, FINAL_QUEST, CROSSING_RECORD } from '../ending/ending.ts'
import { galleryCodex } from '../sanctuary/convergence.ts'
import type { PlayerExplorerState } from '../../types/game.ts'
import { completeQuest, createInitialQuests } from '../quests/questManager.ts'
import type { Quest } from '../quests/questTypes.ts'
import type { TidelineSaveData } from '../save/saveManager.ts'
import { createInitialStoryState, reconcileStoryWithPhase4Progress, triggerStoryEvent, unlockCodexEntry } from './storyManager.ts'
import type { StoryEventId, StoryProgressState } from './storyTypes.ts'
import type { TileRotation } from '../puzzleTypes.ts'
import {
  CHAPTER5_LOCATION_ID, EMERGENCY_SPILL_ID, getSentinelLockReason, initialThresholdProgress,
  ROOT_FEED_ID, sanitizeThresholdProgress, sanitizeThresholdRotations, sentinelSolved,
  SOUTHERN_LEAD_ID, THRESHOLD_LOCATION_ID, THRESHOLD_QUEST_ID, THRESHOLD_REWARD,
  THRESHOLD_SITE_ID, TRANSIT_ORDER_ID, type ThresholdProgress,
} from '../threshold/thresholdProgress.ts'

import {
  ALLOCATIONS_ID, CLOSING_ORDER_ID, FINAL_LOCATION_ID, FLOOD_MARKS_ID, RETURN_ID, SANCTUARY_QUEST,
  SANCTUARY_REWARD, SANCTUARY_SITE, sanitizeSanctuaryProgress, sanitizeServiceRotations,
  serviceFeedSolved, type SanctuaryProgress,
} from '../sanctuary/sanctuaryProgress.ts'

export const RESERVOIR_LOCATION_ID = 3
const RESERVOIR_SITE_ID = 'site_silent_reservoir'
const RESERVOIR_QUEST_ID = 'quest_silent_reservoir'
const RESERVOIR_RELIC = 'Core of the Deep Cistern'

export function getCampaignLockReason(locationId: number, story?: StoryProgressState): string | null {
  if (locationId === 2 && story?.chapters.chapter_1 !== 'completed') {
    return 'Complete the Sunken Water Gate before entering the Whispering Aqueduct.'
  }
  if (locationId === RESERVOIR_LOCATION_ID && story?.chapters.chapter_2 !== 'completed') {
    return 'Complete the Whispering Aqueduct before entering the Silent Reservoir.'
  }
  if (locationId === THRESHOLD_LOCATION_ID &&
    (story?.chapters.chapter_2 !== 'completed' || story.chapters.chapter_3 !== 'completed')) {
    return 'Restore the Silent Reservoir before entering the Forbidden Threshold.'
  }
  if (locationId === CHAPTER5_LOCATION_ID && story?.chapters.chapter_4 !== 'completed') {
    return 'Complete the Forbidden Threshold expedition before following the Warden’s Transit Order.'
  }
  if (locationId === FINAL_LOCATION_ID && story?.chapters.chapter_5 !== 'completed') {
    return 'Restore the Sealed Core to open the Convergence Gallery approach.'
  }
  return null
}

function hasReservoirCompletion(
  story: StoryProgressState,
  quests: Quest[],
  completedSiteIds: string[],
  relics: string[],
) {
  return story.chapters.chapter_3 === 'completed' ||
    story.triggeredEvents.includes('reservoir_restored') ||
    completedSiteIds.includes(RESERVOIR_SITE_ID) ||
    completedSiteIds.includes(RESERVOIR_QUEST_ID) ||
    relics.includes(RESERVOIR_RELIC) ||
    quests.some((quest) => quest.id === RESERVOIR_QUEST_ID && quest.state === 'completed')
}

export function reconcileReservoirStory(
  story: StoryProgressState,
  quests: Quest[],
  completedSiteIds: string[],
  relics: string[],
) {
  if (!hasReservoirCompletion(story, quests, completedSiteIds, relics)) return story
  return triggerStoryEvent(story, 'reservoir_restored').nextState
}

export function restoreCampaignProgress(save: TidelineSaveData | null) {
  let quests = createInitialQuests(save?.quests.states)
  let completedSiteIds = save?.quests.completedQuestIds ?? []
  const relics = save?.player.relics ?? []
  const aqueductEvidence = save?.aqueductTemple?.relicCollected
    ? [...completedSiteIds, 'site_whispering_aqueduct']
    : completedSiteIds
  let story = reconcileStoryWithPhase4Progress(
    save?.story ?? createInitialStoryState(), aqueductEvidence, relics, quests,
  )
  const reservoirLocked = Boolean(getCampaignLockReason(RESERVOIR_LOCATION_ID, story))

  if (hasReservoirCompletion(story, quests, completedSiteIds, relics)) {
    quests = completeQuest(quests, RESERVOIR_LOCATION_ID).updatedQuests
    if (!completedSiteIds.includes(RESERVOIR_SITE_ID)) {
      completedSiteIds = [...completedSiteIds, RESERVOIR_SITE_ID]
    }
    // Legacy saves could earn the Core ahead of the campaign. Keep the reward
    // and wait for the prerequisite before completing the chapter.
    story = reconcileReservoirStory(story, quests, completedSiteIds, relics)
  } else {
    quests = quests.map((quest) => {
      if (quest.id !== RESERVOIR_QUEST_ID) return quest
      if (reservoirLocked && (quest.state === 'active' || quest.state === 'available')) {
        return { ...quest, state: save?.discoveredSiteIds.includes(RESERVOIR_SITE_ID) ? 'discovered' : 'locked' }
      }
      if (!reservoirLocked && quest.state === 'locked') return { ...quest, state: 'available' }
      return quest
    })
  }
  story = restoreSouthernLead(story)
  const threshold = getCampaignLockReason(THRESHOLD_LOCATION_ID, story)
    ? initialThresholdProgress() : sanitizeThresholdProgress(save?.threshold)
  story = applyThresholdProgress(story, threshold)
  quests = reconcileThresholdQuest(quests, story, threshold)
  if (threshold.completed && !completedSiteIds.includes(THRESHOLD_SITE_ID)) {
    completedSiteIds = [...completedSiteIds, THRESHOLD_SITE_ID]
  }
  const sanctuary = sanitizeSanctuaryProgress(threshold.completed ? save?.sanctuary : undefined)
  story = applySanctuaryProgress(story, sanctuary)
  quests = reconcileSanctuaryQuest(quests, story, sanctuary)
  if (sanctuary.completed && !completedSiteIds.includes(SANCTUARY_SITE)) {
    completedSiteIds = [...completedSiteIds, SANCTUARY_SITE]
  }
  if (sanctuary.ending && !completedSiteIds.includes(FINAL_SITE)) completedSiteIds = [...completedSiteIds, FINAL_SITE]
  return { story, quests, completedSiteIds, threshold, sanctuary }
}

export function completeReservoir(
  story: StoryProgressState,
  quests: Quest[],
  player: PlayerExplorerState,
) {
  if (getCampaignLockReason(RESERVOIR_LOCATION_ID, story)) return null

  const result = completeQuest(quests, RESERVOIR_LOCATION_ID)
  if (!result.completedQuest) return null
  const alreadyRewarded = hasReservoirCompletion(story, quests, player.completedSiteIds, player.relics)
  const reward = alreadyRewarded ? null : result.completedQuest.rewards
  const completedSiteIds = player.completedSiteIds.includes(RESERVOIR_SITE_ID)
    ? player.completedSiteIds
    : [...player.completedSiteIds, RESERVOIR_SITE_ID]
  const xp = player.xp + (reward?.xp ?? 0)
  return {
    story: restoreSouthernLead(triggerStoryEvent(story, 'reservoir_restored').nextState),
    quests: result.updatedQuests,
    player: {
      ...player,
      completedSiteIds,
      xp,
      level: reward ? Math.floor(xp / 300) + 1 : player.level,
      relics: reward ? [...player.relics, reward.relicName] : player.relics,
    },
    questId: result.completedQuest.id,
    questTitle: result.completedQuest.title,
    reward,
  }
}

function restoreSouthernLead(story: StoryProgressState) {
  return getCampaignLockReason(THRESHOLD_LOCATION_ID, story) ? story : unlockCodexEntry(story, SOUTHERN_LEAD_ID)
}

export function applyThresholdProgress(story: StoryProgressState, progress: ThresholdProgress) {
  if (getCampaignLockReason(THRESHOLD_LOCATION_ID, story) || !progress.entered) return story
  let next = story
  if (progress.rootFeed) next = unlockCodexEntry(next, ROOT_FEED_ID)
  if (progress.emergencySpill) next = unlockCodexEntry(next, EMERGENCY_SPILL_ID)
  if (progress.completed) {
    next = unlockCodexEntry(next, TRANSIT_ORDER_ID)
    const events: StoryEventId[] = ['threshold_entered', 'sentinel_bypass_restored']
    return {
      ...next,
      currentChapterId: next.currentChapterId === 'final_chapter' ? 'final_chapter' as const : 'chapter_5' as const,
      chapters: {
        ...next.chapters, chapter_4: 'completed' as const,
        chapter_5: next.chapters.chapter_5 === 'locked' ? 'available' as const : next.chapters.chapter_5,
      },
      triggeredEvents: [...new Set([...next.triggeredEvents, ...events])],
    }
  }
  return {
    ...next,
    currentChapterId: 'chapter_4' as const,
    chapters: { ...next.chapters, chapter_4: 'in_progress' as const },
    triggeredEvents: [...new Set<StoryEventId>([...next.triggeredEvents, 'threshold_entered'])],
  }
}

export function reconcileThresholdQuest(quests: Quest[], story: StoryProgressState, progress: ThresholdProgress): Quest[] {
  const eligible = !getCampaignLockReason(THRESHOLD_LOCATION_ID, story)
  return quests.map((quest) => {
    if (quest.id !== THRESHOLD_QUEST_ID) return quest
    const state = !eligible ? 'locked' : progress.completed ? 'completed' : progress.entered ? 'active' : 'available'
    const evidence = [progress.entered, progress.rootFeed, progress.emergencySpill, progress.completed]
    return { ...quest, state, objectives: quest.objectives.map((objective, i) => ({
      ...objective, isCompleted: eligible && evidence[i],
    })) }
  })
}

export function completeThreshold(
  story: StoryProgressState,
  quests: Quest[],
  player: PlayerExplorerState,
  progress: ThresholdProgress,
  rotations: Record<string, TileRotation>,
) {
  if (getCampaignLockReason(THRESHOLD_LOCATION_ID, story) || getSentinelLockReason(progress)) return null
  const validated = sanitizeThresholdRotations(rotations)
  if (!sentinelSolved(validated) || progress.completed) return null

  const completed: ThresholdProgress = {
    ...progress, inRoute: true, checkpoint: 'monolith', completed: true, rotations: validated,
  }
  const nextStory = applyThresholdProgress(story, completed)
  const xp = player.xp + THRESHOLD_REWARD.xp
  return {
    progress: completed,
    story: nextStory,
    quests: reconcileSanctuaryQuest(reconcileThresholdQuest(quests, nextStory, completed), nextStory, sanitizeSanctuaryProgress()),
    player: {
      ...player, xp, level: Math.floor(xp / 300) + 1,
      completedSiteIds: [...new Set([...player.completedSiteIds, THRESHOLD_SITE_ID])],
      relics: [...new Set([...player.relics, THRESHOLD_REWARD.relicName])],
    },
  }
}

// New completion claims are checked under the save lock. An old location-4
// unlock or a pointer alone is not a claim of a completed expedition.
export function hasInvalidThresholdCompletion(save: TidelineSaveData): boolean {
  const story = save.story
  const progress = sanitizeThresholdProgress(save.threshold)
  const claimed = save.threshold?.completed === true ||
    story?.chapters.chapter_4 === 'completed' ||
    (story !== undefined && story.chapters.chapter_5 !== 'locked') ||
    story?.triggeredEvents.includes('sentinel_bypass_restored') ||
    save.quests.states[THRESHOLD_QUEST_ID] === 'completed' ||
    save.quests.completedQuestIds.includes(THRESHOLD_SITE_ID)
  if (!claimed) return false

  return !progress.completed ||
    story?.chapters.chapter_2 !== 'completed' || story.chapters.chapter_3 !== 'completed' ||
    !sentinelSolved(progress.rotations) ||
    !save.player.relics.includes(THRESHOLD_REWARD.relicName)
}


export function applySanctuaryProgress(story: StoryProgressState, progress: SanctuaryProgress): StoryProgressState {
  if (getCampaignLockReason(CHAPTER5_LOCATION_ID, story) || !progress.entered) return story
  let next = story
  if (progress.allocations) next = unlockCodexEntry(next, ALLOCATIONS_ID)
  if (progress.crossingReturn) next = unlockCodexEntry(next, RETURN_ID)
  if (progress.floodMarks) next = unlockCodexEntry(next, FLOOD_MARKS_ID)
  if (progress.completed) {
    next = unlockCodexEntry(next, CLOSING_ORDER_ID)
    if (progress.ending) next = unlockCodexEntry(next, CROSSING_RECORD)
    for (const id of progress.records ?? []) next = unlockCodexEntry(next, galleryCodex(id))
    return {
      ...next,
      currentChapterId: 'final_chapter',
      chapters: {
        ...next.chapters, chapter_5: 'completed',
        final_chapter: progress.ending ? 'completed' : (progress.room === 'convergence' || progress.records?.length) && next.chapters.final_chapter !== 'completed'
          ? 'in_progress' : next.chapters.final_chapter === 'locked' ? 'available' : next.chapters.final_chapter,
      },
      triggeredEvents: [...new Set<StoryEventId>([...next.triggeredEvents, 'last_sanctuary_entered', 'sealed_core_restored'])],
    }
  }
  return {
    ...next,
    currentChapterId: 'chapter_5',
    chapters: { ...next.chapters, chapter_5: 'in_progress' },
    triggeredEvents: [...new Set<StoryEventId>([...next.triggeredEvents, 'last_sanctuary_entered'])],
  }
}

export function reconcileSanctuaryQuest(quests: Quest[], story: StoryProgressState, progress: SanctuaryProgress): Quest[] {
  const eligible = !getCampaignLockReason(CHAPTER5_LOCATION_ID, story)
  return quests.map((quest) => {
    if (quest.id === FINAL_QUEST) {
      const state = !eligible || !progress.completed ? 'locked' : progress.ending ? 'completed'
        : story.chapters.final_chapter === 'in_progress' ? 'active' : 'available'
      return { ...quest, state, objectives: quest.objectives.map(obj => ({ ...obj,
        isCompleted: obj.id === 'one_waterline' ? Boolean(progress.records?.includes('basin')) : Boolean(progress.ending),
      })) }
    }
    if (quest.id !== SANCTUARY_QUEST) return quest
    const state = !eligible ? 'locked' : progress.completed ? 'completed' : progress.entered ? 'active' : 'available'
    const evidence = [progress.allocations, progress.crossingReturn, progress.completed]
    return { ...quest, state, objectives: quest.objectives.map((objective, i) => ({
      ...objective, isCompleted: eligible && evidence[i],
    })) }
  })
}

export function completeSanctuary(
  story: StoryProgressState, quests: Quest[], player: PlayerExplorerState, progress: SanctuaryProgress,
  rotations: Record<string, TileRotation>,
) {
  if (getCampaignLockReason(CHAPTER5_LOCATION_ID, story) || progress.room !== 'sanctuary' ||
    !progress.allocations || !progress.crossingReturn || progress.completed || progress.checkpoint !== 'console') return null
  const validated = sanitizeServiceRotations(rotations)
  if (!serviceFeedSolved(validated)) return null
  const completed: SanctuaryProgress = { ...progress, completed: true, checkpoint: 'gate', rotations: validated }
  const nextStory = applySanctuaryProgress(story, completed)
  const xp = player.xp + SANCTUARY_REWARD.xp
  return {
    progress: completed, story: nextStory, quests: reconcileSanctuaryQuest(quests, nextStory, completed),
    player: {
      ...player, xp, level: Math.floor(xp / 300) + 1,
      relics: [...new Set([...player.relics, SANCTUARY_REWARD.relicName])],
      completedSiteIds: [...new Set([...player.completedSiteIds, SANCTUARY_SITE])],
    },
  }
}

export function hasInvalidSanctuaryCompletion(save: TidelineSaveData): boolean {
  const story = save.story
  const progress = sanitizeSanctuaryProgress(save.sanctuary)
  const terminal = save.sanctuary?.ending !== undefined || story?.chapters.final_chapter === 'completed' ||
    story?.unlockedCodexIds.includes(CROSSING_RECORD) || save.quests.states[FINAL_QUEST] === 'completed' ||
    save.quests.completedQuestIds.includes(FINAL_SITE)
  if (terminal && !progress.ending) return true
  // Block writing over a claimed win with missing evidence or an invalid board.
  if (save.sanctuary?.basin?.solved === true && !progress.basin?.solved) return true
  const claimed = save.sanctuary?.completed === true || story?.chapters.chapter_5 === 'completed' ||
    (story && story.chapters.final_chapter !== 'locked') ||
    story?.triggeredEvents.includes('sealed_core_restored') ||
    save.quests.states[SANCTUARY_QUEST] === 'completed' || save.quests.completedQuestIds.includes(SANCTUARY_SITE)
  if (!claimed) return false
  return !progress.completed || !sanitizeThresholdProgress(save.threshold).completed ||
    !serviceFeedSolved(progress.rotations) || !save.player.relics.includes(SANCTUARY_REWARD.relicName)
}
