/**
 * Presentation-only analysis of a water result. It READS the tiles and the list of connected tile
 * ids that `simulateWater` already produced; it never decides success, never changes a tile and
 * never feeds back into the simulation. It exists so the board can show which way the water is
 * travelling and where a channel stops.
 */
import type { Direction, PuzzleCell } from '../../game/puzzleTypes'
import { getTileConnections } from '../../game/puzzleLogic'

export interface TileFlow {
  /** Side the water enters from (null for the source). */
  from: Direction | null
  /** Sides the water leaves through into another wet tile. */
  to: Direction[]
  /** Open sides where the channel meets nothing that continues it. */
  deadEnds: Direction[]
}

const STEP: Record<Direction, [number, number]> = {
  north: [-1, 0],
  east: [0, 1],
  south: [1, 0],
  west: [0, -1],
}
const OPPOSITE: Record<Direction, Direction> = {
  north: 'south',
  east: 'west',
  south: 'north',
  west: 'east',
}

export function analyseFlow(cells: PuzzleCell[], connectedIds: string[]): Map<string, TileFlow> {
  const byPos = new Map(cells.map((c) => [`${c.row},${c.col}`, c]))
  const wet = new Set(connectedIds)
  const result = new Map<string, TileFlow>()
  const source = cells.find((c) => c.tile.kind === 'source')
  if (!source || !wet.has(source.tile.id)) return result

  // Breadth-first distance from the source, restricted to wet tiles.
  const dist = new Map<string, number>([[source.tile.id, 0]])
  const queue: PuzzleCell[] = [source]
  const neighbourOf = (c: PuzzleCell, d: Direction) => {
    const n = byPos.get(`${c.row + STEP[d][0]},${c.col + STEP[d][1]}`)
    return n && getTileConnections(n.tile).includes(OPPOSITE[d]) ? n : undefined
  }
  while (queue.length) {
    const c = queue.shift()!
    for (const d of getTileConnections(c.tile)) {
      const n = neighbourOf(c, d)
      if (n && wet.has(n.tile.id) && !dist.has(n.tile.id)) {
        dist.set(n.tile.id, dist.get(c.tile.id)! + 1)
        queue.push(n)
      }
    }
  }

  for (const c of cells) {
    if (!dist.has(c.tile.id)) continue
    const flow: TileFlow = { from: null, to: [], deadEnds: [] }
    for (const d of getTileConnections(c.tile)) {
      const n = neighbourOf(c, d)
      if (!n || !dist.has(n.tile.id)) {
        flow.deadEnds.push(d)
      } else if (dist.get(n.tile.id)! < dist.get(c.tile.id)!) {
        flow.from ??= d
      } else {
        flow.to.push(d)
      }
    }
    result.set(c.tile.id, flow)
  }
  return result
}
