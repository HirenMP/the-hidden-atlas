import { simulateWater } from '../puzzleLogic.ts'
import type { PuzzleLevel, TileKind, TileRotation, WaterFlowResult } from '../puzzleTypes.ts'
import type { SanctuaryProgress } from './sanctuaryProgress.ts'
import { inspectionIds } from './convergence.ts'

export const outlets = [
  { name: 'Root beds', row: 0, col: 2, rotation: 3 },
  { name: 'Spillway', row: 2, col: 4, rotation: 0 },
  { name: 'Lower channel', row: 4, col: 3, rotation: 1 },
] as const

export const basinHints = [
  'Trace the lit pipes from the left. Water crosses a seam only when both openings face each other.',
  'The forked leaf marks the upper outlet. Look for a branch that feeds it without cutting off the other two.',
  'Follow the second junction toward the spillway. Check whether its other branch can carry water down to the lower channel.',
]

// Starting orientations, one clockwise turn from the design witness.
const pipes: Record<string, [TileKind, TileRotation]> = {
  b11: ['corner', 2], b12: ['corner', 0],
  b21: ['tee', 1], b22: ['tee', 3], b23: ['straight', 2],
  b32: ['corner', 1], b33: ['corner', 3],
}

export const BASIN: PuzzleLevel = {
  id: 'basin_convergence', name: 'Basin Convergence',
  description: 'Rotate the pipes to supply all three outlets together. Release the water to confirm. The central return stays sealed.',
  rows: 5, cols: 5, source: { row: 2, col: 0 }, destination: outlets[0],
  tiles: Array.from({ length: 25 }, (_, index) => {
    const row = Math.floor(index / 5)
    const col = index % 5
    const id = 'b' + row + col
    const outlet = outlets.find(o => o.row === row && o.col === col)
    const [kind, rotation] = pipes[id] ?? [outlet ? 'destination' : id === 'b20' ? 'source' : 'empty', outlet?.rotation ?? 0]
    return { row, col, tile: { id, kind, rotation, fixed: !pipes[id] } }
  }),
}

type Rotations = Record<string, TileRotation>
export interface BasinState { rotations: Rotations; solved: boolean }
export interface BasinFlow extends WaterFlowResult { reached: boolean[] }

const validRotation = (n: unknown): n is TileRotation => n === 0 || n === 1 || n === 2 || n === 3

// Check every cell, including empty space. Reject substituted pipes and moved receivers.
export function basinRotations(board: PuzzleLevel): Rotations | null {
  if (board.id !== BASIN.id || board.rows !== 5 || board.cols !== 5 || board.tiles?.length !== 25 ||
    board.source?.row !== 2 || board.source?.col !== 0 || board.destination?.row !== 0 || board.destination?.col !== 2) return null
  const rotations: Rotations = {}
  for (const [i, expected] of BASIN.tiles.entries()) {
    const cell = board.tiles[i]
    const tile = cell?.tile
    const ref = expected.tile
    if (cell?.row !== expected.row || cell.col !== expected.col || tile?.id !== ref.id ||
      tile.kind !== ref.kind || tile.fixed !== ref.fixed || !validRotation(tile.rotation)) return null
    if (ref.fixed && tile.rotation !== ref.rotation) return null
    if (!ref.fixed) rotations[ref.id] = tile.rotation
  }
  return rotations
}

export function evaluateBasin(board: PuzzleLevel): BasinFlow {
  if (!basinRotations(board)) return {
    success: false, reachedDestination: false, reached: outlets.map(() => false),
    connectedTiles: [], message: 'Invalid basin layout. Restart the board.',
  }
  // simulateWater is read-only. All calls share this exact tile array and source.
  const results = outlets.map(destination => simulateWater({ ...board, destination }))
  const reached = results.map(result => result.success)
  const success = reached.every(Boolean)
  return {
    reached, success, reachedDestination: success, connectedTiles: results[0].connectedTiles,
    message: success ? 'All three outlets supplied.' :
      `${reached.filter(Boolean).length} of 3 supplied. Keep every route connected in one layout.`,
  }
}

export function readBasin(raw: unknown): BasinState | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return
  const { rotations, solved } = raw as Partial<BasinState>
  if (typeof solved !== 'boolean' || !rotations || typeof rotations !== 'object' || Array.isArray(rotations) ||
    Object.keys(rotations).length !== Object.keys(pipes).length ||
    !Object.keys(pipes).every(id => Object.hasOwn(rotations, id) && validRotation(rotations[id]))) return
  if (solved) {
    const tiles = BASIN.tiles.map(cell => cell.tile.fixed ? cell :
      { ...cell, tile: { ...cell.tile, rotation: rotations[cell.tile.id] } })
    if (!evaluateBasin({ ...BASIN, tiles }).success) return
  }
  return { rotations: { ...rotations }, solved }
}

export function basinReady(progress: SanctuaryProgress) {
  return progress.completed && progress.room === 'convergence' && progress.checkpoint === 'basin' &&
    progress.records?.includes('basin') && inspectionIds.every(id => progress.records?.includes(id)) && !progress.basin?.solved
}
