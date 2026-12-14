import { readEnding, type Ending } from '../ending/ending.ts'
import { readBasin, type BasinState } from './basin.ts'
import { galleryObjective, sanitizeRecords, type GalleryRecord } from './convergence.ts'
import { simulateWater } from '../puzzleLogic.ts'
import type { PuzzleLevel, PuzzleTileData, TileRotation } from '../puzzleTypes.ts'

export const SANCTUARY_QUEST = 'quest_sealed_core'
export const SANCTUARY_SITE = 'site_last_sanctuary'
export const FINAL_LOCATION_ID = 6
export const ALLOCATIONS_ID = 'codex_crossing_allocations'
export const RETURN_ID = 'codex_crossing_return'
export const CLOSING_ORDER_ID = 'codex_last_closing_order'
export const FLOOD_MARKS_ID = 'codex_sanctuary_flood_marks'
export const FINAL_LEAD = 'Take the Sanctuary Counterseal to the Convergence Gallery entrance.'
export const SANCTUARY_REWARD = {
  xp: 600,
  relicName: 'Sanctuary Counterseal',
  relicDescription: 'The keeper’s bronze counterseal certifies access to the safe basin controls.',
}

export const SELI_RETURN = '“All three ward seals received. I left our cups upside down so they would be clean when we came back.”'
export const NERA_ORDER = '“The stone has shifted again. Keep the return shut. Feed the crossing until the last mark comes back.”'
export const OUTLETS = [
  ['Root beds', 'Feed the living roots.'],
  ['Spillway', 'Give floodwater a safe way out.'],
  ['Lower channel', 'Keep the lower water moving.'],
] as const

export const WARD_ROSTER = [
  { ward: 'Root Ward', people: 14, seal: 'Root' },
  { ward: 'Terrace Ward', people: 9, seal: 'Steps' },
  { ward: 'River Ward', people: 21, seal: 'Wave' },
] as const
export const CROSSING_STRIPS = [21, 14, 9] as const
export function verifyCrossingReturns(values: readonly string[]) {
  return values.length === CROSSING_STRIPS.length &&
    CROSSING_STRIPS.every((count, index) => WARD_ROSTER.some(({ people, seal }) => people === count && seal === values[index]))
}

type Cell = [row: number, col: number, kind: PuzzleTileData['kind'], rotation: TileRotation]
const solution: Cell[] = [
  [4, 0, 'source', 3], [0, 4, 'destination', 3],
  [3, 0, 'corner', 1], [3, 1, 'straight', 1], [3, 2, 'corner', 3], [2, 2, 'straight', 0],
  [1, 2, 'corner', 1], [1, 3, 'straight', 1], [1, 4, 'corner', 3], [2, 1, 'corner', 0],
]

export const SERVICE_FEED: PuzzleLevel = {
  id: 'sealed-core-service-feed',
  name: 'Sealed Core Service Feed',
  description: 'Route water through the raised service feed. Leave the fractured return capped.',
  hint: 'Start above the source. Climb through the middle column, then bend north into the receiver.',
  rows: 5,
  cols: 5,
  source: { row: 4, col: 0 },
  destination: { row: 0, col: 4 },
  tiles: Array.from({ length: 25 }, (_, index) => {
    const row = Math.floor(index / 5)
    const col = index % 5
    const cell = solution.find(([r, c]) => r === row && c === col)
    const kind = cell?.[2] ?? 'empty'
    const fixed = kind === 'source' || kind === 'destination' || kind === 'empty'
    const rotation = cell?.[3] ?? 0
    return { row, col, tile: { id: `sc${row}${col}`, kind, fixed, rotation: fixed ? rotation : (rotation + 1) % 4 as TileRotation } }
  }),
}
const movable = SERVICE_FEED.tiles.filter(({ tile }) => !tile.fixed)

export type SanctuaryRoom = 'convergence' | 'annex' | 'sanctuary'
export type SanctuaryCheckpoint = GalleryRecord | 'entry' | 'rack' | 'gallery' | 'console' | 'gate'
export interface SanctuaryProgress {
  version: 1
  room: SanctuaryRoom | 'surface'
  checkpoint: SanctuaryCheckpoint
  entered: boolean
  allocations: boolean
  crossingReturn: boolean
  completed: boolean
  records?: GalleryRecord[]
  basin?: BasinState
  ending?: Ending
  floodMarks: boolean
  rotations: Record<string, TileRotation>
}

export function sanitizeServiceRotations(raw: unknown): Record<string, TileRotation> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const record = raw as Record<string, unknown>
  return Object.fromEntries(movable.flatMap(({ tile }) => {
    const r = record[tile.id]
    return r === 0 || r === 1 || r === 2 || r === 3 ? [[tile.id, r] as const] : []
  }))
}

export function serviceFeedSolved(rotations: Record<string, TileRotation>) {
  return simulateWater({
    ...SERVICE_FEED,
    tiles: SERVICE_FEED.tiles.map((cell) => ({
      ...cell,
      tile: { ...cell.tile, rotation: cell.tile.fixed ? cell.tile.rotation : rotations[cell.tile.id] ?? cell.tile.rotation },
    })),
  }).success
}

export function sanitizeSanctuaryProgress(raw?: unknown): SanctuaryProgress {
  const data = raw && typeof raw === 'object' && (raw as Partial<SanctuaryProgress>).version === 1
    ? raw as Partial<SanctuaryProgress> : {}
  const entered = data.entered === true
  const allocations = entered && data.allocations === true
  const crossingReturn = allocations && data.crossingReturn === true
  const completed = crossingReturn && data.completed === true
  const records = completed ? sanitizeRecords(data.records) : []
  const basin = records.includes('basin') ? readBasin(data.basin) : undefined
  const ending = basin?.solved ? readEnding(data.ending) : undefined
  let room: SanctuaryProgress['room'] = 'surface'
  if (entered && data.room === 'annex') room = 'annex'
  if (allocations && data.room === 'sanctuary') room = 'sanctuary'
  if (completed && data.room === 'convergence') room = 'convergence'
  let checkpoint: SanctuaryCheckpoint = 'entry'
  if (room === 'convergence') {
    checkpoint = records.includes('basin') ? 'basin' : records.find(id => id === data.checkpoint) ?? 'entry'
  }
  if (room === 'annex' && allocations && data.checkpoint === 'rack') checkpoint = 'rack'
  if (room === 'sanctuary') {
    if (completed) checkpoint = 'gate'
    else if (crossingReturn && data.checkpoint === 'console') checkpoint = 'console'
    else if (data.checkpoint === 'gallery') checkpoint = 'gallery'
  }
  return {
    version: 1, room, checkpoint, entered, allocations, crossingReturn, completed,
    ...(completed && (records.length || room === 'convergence') ? { records } : {}),
    ...(ending ? { ending } : {}),
    ...(basin ? { basin } : {}),
    floodMarks: completed && data.floodMarks === true,
    rotations: crossingReturn ? sanitizeServiceRotations(data.rotations) : {},
  }
}

export function sanctuaryObjective(progress: SanctuaryProgress) {
  if (progress.room === 'convergence' && progress.basin?.solved) return 'All three outlets supplied · Return south to the Sanctuary.'
  if (progress.room === 'convergence') return galleryObjective(progress.records ?? [])
  if (progress.room === 'annex' && progress.allocations) return 'Return outside with the crossing allocations and follow the trail to the bronze doors.'
  if (progress.completed) return FINAL_LEAD
  if (progress.room === 'sanctuary') return progress.crossingReturn
    ? 'Follow the raised walkway to the Sealed Core console.'
    : 'Compare Seli’s crossing return with the ward allocations in the record gallery.'
  if (progress.allocations) return 'Take the Warden’s Seal to the bronze doors of the Last Sanctuary.'
  if (progress.room === 'annex') return 'Follow the amber ward marks to Seli’s cylinder rack.'
  return 'Follow the Warden’s Transit Order to the Forgotten Catacombs.'
}
