import type { QuestState } from '../quests/questTypes.ts'
import type { StoryProgressState } from '../story/storyTypes.ts'
import { sanitizeStoryState } from '../story/storyPersistence.ts'
import {
  sanitizeAqueductSaveData,
  type AqueductMissionSaveData,
} from '../temple/aqueductTypes.ts'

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
}

/**
 * Validates whether loaded object matches expected schema
 */
export function isValidSaveData(data: unknown): data is TidelineSaveData {
  if (!data || typeof data !== 'object') return false
  const candidate = data as Partial<TidelineSaveData>

  if (typeof candidate.version !== 'number' || candidate.version < 1) return false
  if (!candidate.player || typeof candidate.player !== 'object') return false
  if (typeof candidate.player.x !== 'number' || typeof candidate.player.y !== 'number') return false
  if (typeof candidate.player.xp !== 'number' || typeof candidate.player.level !== 'number') return false
  if (!Array.isArray(candidate.player.relics)) return false

  if (!candidate.quests || typeof candidate.quests !== 'object') return false
  if (!candidate.quests.states || typeof candidate.quests.states !== 'object') return false
  if (!Array.isArray(candidate.quests.completedQuestIds)) return false

  if (!Array.isArray(candidate.discoveredSiteIds)) return false
  if (!Array.isArray(candidate.unlockedLocationIds)) return false

  return true
}

/**
 * Persists current game state to localStorage
 */
export function saveGame(data: TidelineSaveData): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false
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
 * Loads and validates saved game data from localStorage
 */
export function loadGame(): TidelineSaveData | null {
  if (typeof window === 'undefined' || !window.localStorage) return null
  try {
    const raw = window.localStorage.getItem(SAVE_KEY)
    if (!raw) return null

    const parsed: unknown = JSON.parse(raw)
    if (isValidSaveData(parsed)) {
      const we = parsed.worldExpansion
      return {
        ...parsed,
        version: SAVE_VERSION,
        activeScreen:
          parsed.activeScreen === 'aqueduct_temple' || parsed.activeScreen === 'temple'
            ? parsed.activeScreen
            : 'world',
        story: sanitizeStoryState(parsed.story),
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
      }
    }

    console.warn('[Tideline SaveSystem] Saved state failed validation. Starting fresh.')
    return null
  } catch (err) {
    console.warn('[Tideline SaveSystem] Corrupted save data detected. Falling back to defaults:', err)
    return null
  }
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
