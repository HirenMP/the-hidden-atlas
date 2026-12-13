import { simulateWater } from '../puzzleLogic.ts'
import { puzzleLevels } from '../puzzleLevels.ts'
import type { PuzzleLevel, TileRotation } from '../puzzleTypes.ts'

export const THRESHOLD_LOCATION_ID = 4
export const THRESHOLD_SITE_ID = 'site_forbidden_threshold'
export const THRESHOLD_QUEST_ID = 'quest_uncharted_tributaries'
export const CHAPTER5_LOCATION_ID = 5
export const TRANSIT_ORDER_ID = 'codex_warden_transit_order'
export const ROOT_FEED_ID = 'codex_threshold_root_feed'
export const EMERGENCY_SPILL_ID = 'codex_threshold_emergency_spill'
export const SOUTHERN_LEAD_ID = 'codex_reservoir_southern_lead'
export const SOUTHERN_LEAD = 'Follow the southern overflow to the Forbidden Threshold.'
export const CHAPTER5_LEAD = 'Follow the Warden’s Transit Order to the Forgotten Catacombs.'
export const THRESHOLD_REWARD = {
  xp: 400,
  relicName: "Tributary Warden's Seal",
  relicDescription: 'A bronze transit seal carried by the wardens of the southern tributaries.',
}

export type ThresholdCheckpoint = 'approach' | 'threshold' | 'grove' | 'blackwater' | 'monolith' | 'catacombs' | 'sanctuary'
export type ThresholdStation = ThresholdCheckpoint

export interface ThresholdProgress {
  version: 1
  inRoute: boolean
  checkpoint: ThresholdCheckpoint
  entered: boolean
  rootFeed: boolean
  emergencySpill: boolean
  completed: boolean
  rotations: Record<string, TileRotation>
}

export const SENTINEL_BOARD = puzzleLevels.find(({ id }) => id === 'primordial-sanctuary')!
const movableTiles = SENTINEL_BOARD.tiles.filter(({ tile }) => !tile.fixed && tile.kind !== 'empty')
const CHECKPOINTS: readonly ThresholdCheckpoint[] = ['approach', 'threshold', 'grove', 'blackwater', 'monolith', 'catacombs', 'sanctuary']

export function initialThresholdProgress(): ThresholdProgress {
  return {
    version: 1, inRoute: false, checkpoint: 'approach', entered: false,
    rootFeed: false, emergencySpill: false, completed: false, rotations: {},
  }
}

export function sanitizeThresholdRotations(raw: unknown): Record<string, TileRotation> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const candidate = raw as Record<string, unknown>
  return Object.fromEntries(movableTiles.flatMap(({ tile }) => {
    const rotation = candidate[tile.id]
    return rotation === 0 || rotation === 1 || rotation === 2 || rotation === 3
      ? [[tile.id, rotation] as const] : []
  }))
}

export function sentinelSolved(rotations: Record<string, TileRotation>) {
  const level: PuzzleLevel = {
    ...SENTINEL_BOARD,
    tiles: SENTINEL_BOARD.tiles.map(({ row, col, tile }) => ({
      row, col, tile: { ...tile, rotation: tile.fixed ? tile.rotation : rotations[tile.id] ?? tile.rotation },
    })),
  }
  return simulateWater(level).success
}

export function sanitizeThresholdProgress(raw: unknown): ThresholdProgress {
  const initial = initialThresholdProgress()
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return initial
  const data = raw as Partial<ThresholdProgress>
  if (data.version !== 1) return initial
  const entered = data.entered === true
  const rootFeed = entered && data.rootFeed === true
  const emergencySpill = entered && data.emergencySpill === true
  const checkpoint = data.checkpoint && CHECKPOINTS.includes(data.checkpoint) ? data.checkpoint : 'approach'
  return {
    version: 1,
    inRoute: data.inRoute === true,
    checkpoint: entered ? checkpoint : 'approach',
    entered, rootFeed, emergencySpill,
    completed: rootFeed && emergencySpill && data.completed === true,
    rotations: rootFeed && emergencySpill ? sanitizeThresholdRotations(data.rotations) : {},
  }
}

export function getSentinelLockReason(progress: ThresholdProgress): string | null {
  if (!progress.entered) return 'Read the inspection plate at the Forbidden Threshold first.'
  if (!progress.rootFeed && !progress.emergencySpill) return 'Record both the root feed and the emergency spill.'
  if (!progress.rootFeed) return 'Record the root feed in the Eternal Grove.'
  if (!progress.emergencySpill) return 'Record the emergency spill across the Blackwater Basin causeway.'
  return null
}

export function recordThresholdStation(progress: ThresholdProgress, station: ThresholdCheckpoint): ThresholdProgress | null {
  if (station === 'threshold') return { ...progress, inRoute: true, entered: true, checkpoint: station }
  if (!progress.entered || (station !== 'grove' && station !== 'blackwater')) return null
  return {
    ...progress, inRoute: true, checkpoint: station,
    rootFeed: progress.rootFeed || station === 'grove',
    emergencySpill: progress.emergencySpill || station === 'blackwater',
  }
}
