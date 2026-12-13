import type { QuestState } from '../quests/questTypes.ts'
import type { StoryProgressState } from '../story/storyTypes.ts'
import { sanitizeStoryState } from '../story/storyPersistence.ts'
import { sanitizeSurveyAlignment, type SurveyAlignment } from '../observatory/silentMeridian.ts'
import {
  sanitizeAqueductSaveData,
  type AqueductMissionSaveData,
} from '../temple/aqueductTypes.ts'

import { hasInvalidSanctuaryCompletion, hasInvalidThresholdCompletion } from '../story/campaignProgress.ts'
import { sanitizeThresholdProgress, type ThresholdProgress } from '../threshold/thresholdProgress.ts'

import { sanitizeSanctuaryProgress, type SanctuaryProgress } from '../sanctuary/sanctuaryProgress.ts'

export const SAVE_KEY = 'tideline_forest_save_v2'
export const SAVE_VERSION = 4

export interface WorldExpansionSaveData {
  currentRegionId: string
  discoveredRegions: string[]
  discoveredViewpoints: string[]
  customWaypoints: { id: string; label: string; x3d: number; z3d: number }[]
  exploredChunks: string[]
}

export interface TidelineSaveData {
  version: number
  timestamp: number
  player: {
    x: number
    y: number
    stamina: number
    xp: number
    level: number
    relics: string[]
  }
  quests: {
    states: Record<string, QuestState>
    activeQuestId: string | null
    completedQuestIds: string[]
  }
  discoveredSiteIds: string[]
  unlockedLocationIds: number[]
  activeScreen?: 'world' | 'temple' | 'aqueduct_temple'
  story?: StoryProgressState
  worldExpansion?: WorldExpansionSaveData
  aqueductTemple?: AqueductMissionSaveData
  silentMeridian?: SurveyAlignment
  threshold?: ThresholdProgress
  sanctuary?: SanctuaryProgress
}

export type SaveReadResult =
  | { status: 'loaded'; save: TidelineSaveData }
  | { status: 'missing' }
  | { status: 'invalid' }
  | { status: 'read_failed' }

const QUEST_STATES: readonly QuestState[] = ['locked', 'discovered', 'available', 'active', 'completed']

/**
 * Validates whether loaded object matches expected schema
 */
export function isValidSaveData(data: unknown): data is TidelineSaveData {
  if (!data || typeof data !== 'object') return false
  const candidate = data as Partial<TidelineSaveData>

  if (typeof candidate.version !== 'number' || !Number.isInteger(candidate.version) ||
    candidate.version < 1 || candidate.version > SAVE_VERSION) return false
  if (!candidate.player || typeof candidate.player !== 'object') return false
  if (![candidate.player.x, candidate.player.y, candidate.player.xp, candidate.player.level].every(Number.isFinite)) return false
  if (!isStringArray(candidate.player.relics)) return false

  if (!candidate.quests || typeof candidate.quests !== 'object') return false
  if (!candidate.quests.states || typeof candidate.quests.states !== 'object' ||
    Array.isArray(candidate.quests.states) ||
    !Object.values(candidate.quests.states).every((state) => QUEST_STATES.includes(state))) return false
  const activeQuest = candidate.quests.activeQuestId
  if (activeQuest != null && typeof activeQuest !== 'string') return false
  if (!isStringArray(candidate.quests.completedQuestIds)) return false

  if (!isStringArray(candidate.discoveredSiteIds)) return false
  if (!Array.isArray(candidate.unlockedLocationIds) || !candidate.unlockedLocationIds.every(Number.isInteger)) return false

  return true
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

/**
 * Persists current game state to localStorage
 */
export function saveGame(data: TidelineSaveData): boolean {
  if (typeof window === 'undefined') return false
  try {
    const serialized = JSON.stringify({
      ...data,
      version: SAVE_VERSION,
      timestamp: Date.now(),
    })
    window.localStorage.setItem(SAVE_KEY, serialized)
    return true
  } catch (err) {
    console.warn('[Tideline SaveSystem] Failed to save game state to localStorage:', err)
    return false
  }
}

/**
 * Reads a single snapshot and preserves the distinction between absence and failure.
 */
export function readGameSave(): SaveReadResult {
  if (typeof window === 'undefined') return { status: 'read_failed' }

  let raw: string | null
  try {
    raw = window.localStorage.getItem(SAVE_KEY)
  } catch (err) {
    console.warn('[Tideline SaveSystem] Could not read the save:', err)
    return { status: 'read_failed' }
  }
  if (raw === null) return { status: 'missing' }

  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isValidSaveData(parsed)) return { status: 'invalid' }

    const story = sanitizeStoryState(parsed.story)
    const candidate = { ...parsed, story }
    if (hasInvalidThresholdCompletion(candidate) || hasInvalidSanctuaryCompletion(candidate)) return { status: 'invalid' }
    const we = parsed.worldExpansion
    return {
      status: 'loaded',
      save: {
        ...parsed,
        version: SAVE_VERSION,
        activeScreen:
          parsed.activeScreen === 'aqueduct_temple' || parsed.activeScreen === 'temple'
            ? parsed.activeScreen
            : 'world',
        story,
        threshold: parsed.threshold === undefined ? undefined : sanitizeThresholdProgress(parsed.threshold),
        sanctuary: parsed.sanctuary === undefined ? undefined : sanitizeSanctuaryProgress(parsed.sanctuary),
        silentMeridian: sanitizeSurveyAlignment(parsed.silentMeridian),
        aqueductTemple: parsed.aqueductTemple
          ? sanitizeAqueductSaveData(parsed.aqueductTemple)
          : undefined,
        worldExpansion: {
          currentRegionId:
            typeof we?.currentRegionId === 'string' ? we.currentRegionId : 'region_verdant_woods',
          discoveredRegions: Array.isArray(we?.discoveredRegions)
            ? we.discoveredRegions
            : ['region_verdant_woods'],
          discoveredViewpoints: Array.isArray(we?.discoveredViewpoints)
            ? we.discoveredViewpoints
            : [],
          customWaypoints: Array.isArray(we?.customWaypoints) ? we.customWaypoints : [],
          exploredChunks: Array.isArray(we?.exploredChunks) ? we.exploredChunks : [],
        },
      },
    }
  } catch (err) {
    console.warn('[Tideline SaveSystem] Could not decode the save:', err)
    return { status: 'invalid' }
  }
}

/** Convenience query for callers that only need a valid snapshot. */
export function loadGame(): TidelineSaveData | null {
  const result = readGameSave()
  return result.status === 'loaded' ? result.save : null
}

/**
 * Checks whether a valid save exists
 */
export function hasSave(): boolean {
  return loadGame() !== null
}

/**
 * Clears saved game data
 */
export function clearSave(): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(SAVE_KEY)
    } catch {
      // Ignore in restricted environments
    }
  }
}
