import { inspectionIds } from '../sanctuary/convergence.ts'
import { INITIAL_QUESTS } from '../quests/questData.ts'
import { INITIAL_CHAPTER_STATES } from '../story/storyData.ts'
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
import { readInvestigation, type InvestigationState } from '../investigation/investigation.ts'

export const SAVE_KEY = 'tideline_forest_save_v2'
// v4 clients reject v5 *before* their sanitizer can strip Gallery and ending data.
// v5 clients reject v6 the same way, so they cannot drop the player's investigation notes.
export const SAVE_VERSION = 6
/** The first save version that may carry the optional `investigation` field. */
export const INVESTIGATION_SAVE_VERSION = 6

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
  /** v6+: the player's own investigation notes. Omitted when empty. */
  investigation?: InvestigationState
}

export type SaveReadResult =
  | { status: 'loaded'; save: TidelineSaveData; raw: string; sourceVersion: number }
  | { status: 'unsupported' }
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

// Closed objects must not lose newer properties when App rebuilds a snapshot.
// Dynamic tile maps are checked against the keys retained by their own readers.
function extra(value: unknown, keys: string[]) {
  return !!value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).some(key => !keys.includes(key))
}

function unsupportedFields(data: TidelineSaveData, save: TidelineSaveData) {
  const room = data.sanctuary
  return extra(data, ['version','timestamp','player','quests','discoveredSiteIds','unlockedLocationIds',
    'activeScreen','story','worldExpansion','aqueductTemple','silentMeridian','threshold','sanctuary',
    'investigation']) ||
    extra(data.player, ['x','y','stamina','xp','level','relics','completedSiteIds','facing']) ||
    extra(data.quests, ['states','activeQuestId','completedQuestIds']) ||
    extra(data.quests.states, INITIAL_QUESTS.map(q => q.id)) ||
    extra(data.story, Object.keys(save.story ?? {})) ||
    extra(data.story?.chapters, Object.keys(INITIAL_CHAPTER_STATES)) ||
    extra(data.worldExpansion, Object.keys(save.worldExpansion ?? {})) ||
    extra(data.silentMeridian, ['mirrorA','mirrorB']) ||
    extra(data.aqueductTemple, Object.keys(save.aqueductTemple ?? {})) ||
    extra(data.aqueductTemple?.masterPuzzleRotations, Object.keys(save.aqueductTemple?.masterPuzzleRotations ?? {})) ||
    extra(data.threshold, Object.keys(save.threshold ?? {})) ||
    extra(data.threshold?.rotations, Object.keys(save.threshold?.rotations ?? {})) ||
    extra(room, ['version','room','checkpoint','entered','allocations','crossingReturn','completed',
      'records','basin','ending','floodMarks','rotations']) ||
    extra(room?.rotations, Object.keys(save.sanctuary?.rotations ?? {})) ||
    extra(room?.basin, ['rotations','solved']) ||
    extra(room?.ending, ['version','outcome','presentation'])
}

export function readGameSave(): SaveReadResult {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY)
    return raw === null ? { status: 'missing' } : decode(raw)
  } catch {
    return { status: 'read_failed' }
  }
}

function decode(raw: string): SaveReadResult {
  try {
    const parsed: unknown = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && 'version' in parsed &&
      typeof parsed.version === 'number' && parsed.version > SAVE_VERSION) return { status: 'unsupported' }
    if (!isValidSaveData(parsed)) return { status: 'invalid' }

    const records = parsed.sanctuary?.records
    if (records !== undefined) {
      if (!isStringArray(records)) return { status: 'invalid' }
      if (records.some(id => id !== 'basin' && !inspectionIds.some(known => known === id))) {
        return { status: 'unsupported' }
      }
    }
    let investigation: InvestigationState | undefined
    if (parsed.investigation !== undefined) {
      // A pre-v6 envelope never carried this field; an older writer cannot have produced it.
      if (parsed.version < INVESTIGATION_SAVE_VERSION) return { status: 'unsupported' }
      const read = readInvestigation(parsed.investigation)
      if (read.status !== 'ok') return { status: read.status }
      investigation = read.value
    }
    const story = sanitizeStoryState(parsed.story)
    const candidate = { ...parsed, story }
    if (hasInvalidThresholdCompletion(candidate) || hasInvalidSanctuaryCompletion(candidate)) return { status: 'invalid' }
    const we = parsed.worldExpansion
    const save: TidelineSaveData = {
      ...parsed,
      version: SAVE_VERSION,
      activeScreen:
        parsed.activeScreen === 'aqueduct_temple' || parsed.activeScreen === 'temple'
          ? parsed.activeScreen
          : 'world',
      story,
      threshold: parsed.threshold === undefined ? undefined : sanitizeThresholdProgress(parsed.threshold),
      sanctuary: parsed.sanctuary === undefined ? undefined : sanitizeSanctuaryProgress(parsed.sanctuary),
      investigation,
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
    }
    if (unsupportedFields(parsed, save)) return { status: 'unsupported' }
    if ((parsed.threshold && parsed.threshold.version !== 1) ||
        (parsed.sanctuary && parsed.sanctuary.version !== 1) ||
        (parsed.sanctuary?.basin !== undefined && !save.sanctuary?.basin)) return { status: 'invalid' }
    return { status: 'loaded', raw, sourceVersion: parsed.version, save }
  } catch (err) {
    console.warn('[Tideline SaveSystem] Could not decode the save:', err)
    return { status: 'invalid' }
  }
}

export type WriteIssue = 'quota' | 'write_failed' | 'conflict' | 'invalid' | 'unsupported'
type WriteResult = { ok: true; raw: string } | { ok: false; issue: WriteIssue }

// One synchronous, atomic replacement. Never clear the slot to make space.
function replace(raw: string): WriteResult {
  const checked = decode(raw)
  if (checked.status !== 'loaded') {
    return { ok: false, issue: checked.status === 'unsupported' ? 'unsupported' : 'invalid' }
  }
  try {
    window.localStorage.setItem(SAVE_KEY, raw)
    return { ok: true, raw }
  } catch (error) {
    return { ok: false, issue: error instanceof DOMException && error.name === 'QuotaExceededError'
      ? 'quota' : 'write_failed' }
  }
}

// Only called synchronously from the exclusive lock grant. Migrate the original
// envelope, not an App snapshot with default values. Keep the original timestamp.
export function migrateUnderLock(snapshot: Extract<SaveReadResult, {status:'loaded'}>): WriteResult {
  if (snapshot.sourceVersion === SAVE_VERSION) return { ok: true, raw: snapshot.raw }
  return replace(JSON.stringify({ ...JSON.parse(snapshot.raw), version: SAVE_VERSION }))
}

export function writeSnapshot(data: TidelineSaveData, expected: string | null): WriteResult {
  try {
    if (data.version > SAVE_VERSION) return { ok: false, issue: 'unsupported' }
    if (window.localStorage.getItem(SAVE_KEY) !== expected) return { ok: false, issue: 'conflict' }
    return replace(JSON.stringify({ ...data, version: SAVE_VERSION, timestamp: Date.now() }))
  } catch {
    return { ok: false, issue: 'write_failed' }
  }
}

// Compatibility helper for standalone callers. Gameplay always uses SaveSession.
export function saveGame(data: TidelineSaveData): boolean {
  const current = readGameSave()
  if (current.status !== 'missing' && current.status !== 'loaded') return false
  return writeSnapshot(data, current.status === 'loaded' ? current.raw : null).ok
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
