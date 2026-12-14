import type { ForestSite } from '../../types/game.ts'
import { INITIAL_QUESTS } from './questData.ts'
import type { Quest, QuestState } from './questTypes.ts'

/**
 * Creates initial quest state, hydrating with any saved states
 */
export function createInitialQuests(savedStates?: Record<string, QuestState>): Quest[] {
  return INITIAL_QUESTS.map((quest) => {
    const savedState = savedStates?.[quest.id]
    if (savedState) {
      const isCompleted = savedState === 'completed'
      return {
        ...quest,
        state: savedState,
        objectives: quest.objectives.map((obj) => ({
          ...obj,
          isCompleted: isCompleted || obj.isCompleted,
        })),
      }
    }
    return {
      ...quest,
      objectives: quest.objectives.map((obj) => ({ ...obj })),
    }
  })
}

/**
 * Triggers quest discovery when player approaches an ancient site
 */
export function discoverQuest(
  quests: Quest[],
  siteId: string
): { updatedQuests: Quest[]; newlyDiscoveredQuest: Quest | null } {
  let newlyDiscoveredQuest: Quest | null = null

  const updatedQuests = quests.map((quest) => {
    if (quest.siteId === siteId) {
      // Mark discovery objective as complete
      const updatedObjectives = quest.objectives.map((obj, idx) =>
        idx === 0 ? { ...obj, isCompleted: true } : obj
      )

      if (quest.state === 'locked') {
        const discovered = {
          ...quest,
          state: 'discovered' as QuestState,
          objectives: updatedObjectives,
        }
        newlyDiscoveredQuest = discovered
        return discovered
      }

      return {
        ...quest,
        objectives: updatedObjectives,
      }
    }
    return quest
  })

  return { updatedQuests, newlyDiscoveredQuest }
}

/**
 * Activates a quest when accepted from the mission dossier
 */
export function acceptQuest(quests: Quest[], questIdOrSiteId: string): Quest[] {
  return quests.map((quest) => {
    if (quest.id === questIdOrSiteId || quest.siteId === questIdOrSiteId) {
      if (quest.state !== 'completed') {
        return {
          ...quest,
          state: 'active' as QuestState,
          objectives: quest.objectives.map((obj, idx) =>
            idx === 0 ? { ...obj, isCompleted: true } : obj
          ),
        }
      }
    }
    return quest
  })
}

/**
 * Completes a quest when its associated puzzle is solved.
 * CRUCIAL: Ensures duplicate reward collection is strictly prevented!
 */
export function completeQuest(
  quests: Quest[],
  locationIdOrSiteId: number | string
): {
  updatedQuests: Quest[]
  completedQuest: Quest | null
  rewardGiven: boolean
} {
  let completedQuest: Quest | null = null
  let rewardGiven = false

  const updatedQuests = quests.map((quest) => {
    const matches =
      typeof locationIdOrSiteId === 'number'
        ? quest.locationId === locationIdOrSiteId
        : quest.siteId === locationIdOrSiteId || quest.id === locationIdOrSiteId

    if (matches) {
      // If already completed, DO NOT grant rewards again!
      if (quest.state === 'completed') {
        completedQuest = quest
        rewardGiven = false
        return quest
      }

      // The Basin can only be committed by the validated campaign writer.
      if (!quest.rewards) return quest
      // First time completing: grant rewards and update state
      rewardGiven = true
      const finishedQuest: Quest = {
        ...quest,
        state: 'completed' as QuestState,
        objectives: quest.objectives.map((obj) => ({ ...obj, isCompleted: true })),
      }
      completedQuest = finishedQuest
      return finishedQuest
    }

    return quest
  })

  // Also unlock next quest if one exists
  if (completedQuest && rewardGiven) {
    const nextLocationId = (completedQuest as Quest).locationId + 1
    for (let i = 0; i < updatedQuests.length; i++) {
      if (updatedQuests[i].locationId === nextLocationId && updatedQuests[i].state === 'locked') {
        updatedQuests[i] = {
          ...updatedQuests[i],
          state: 'available',
        }
      }
    }
  }

  return { updatedQuests, completedQuest, rewardGiven }
}

/**
 * Retrieves the currently active quest, or the first available/discovered quest
 */
export function getActiveQuest(quests: Quest[], preferredQuestId?: string | null): Quest | null {
  if (preferredQuestId) {
    const found = quests.find((q) => q.id === preferredQuestId && q.state !== 'completed')
    if (found) return found
  }

  // Prioritize active quests
  const active = quests.find((q) => q.state === 'active')
  if (active) return active

  // Fall back to first available or discovered quest
  const available = quests.find((q) => q.state === 'available' || q.state === 'discovered')
  if (available) return available

  // If all done or none active, return the last completed for journal reference
  return quests[0] ?? null
}

/**
 * Calculates straight-line distance in meters from player to the quest target site
 */
export function getDistanceToQuest(
  playerX: number,
  playerY: number,
  quest: Quest,
  sites: ForestSite[]
): number | null {
  const targetSite = sites.find((s) => s.id === quest.siteId || s.locationId === quest.locationId)
  if (!targetSite) return null
  return Math.round(Math.hypot(playerX - targetSite.worldPosition.x, playerY - targetSite.worldPosition.y))
}
