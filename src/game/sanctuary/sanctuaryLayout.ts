import type { SanctuaryProgress, SanctuaryRoom } from './sanctuaryProgress.ts'

export const ROOM_BOUNDS = { halfWidth: 7.5, minZ: -17, maxZ: 8 }
export const ROOM_METRE = 36
export const ROOM_WIDTH = 16 * ROOM_METRE
export const ROOM_HEIGHT = 26 * ROOM_METRE
export const roomPixel = (x: number, z: number) => ({ x: (x + 8) * ROOM_METRE, y: (z + 17.5) * ROOM_METRE })

export const roomGuides = {
  convergence: [[-2, 3], [-4, 1], [-4, -3], [-4, -6], [-4, -8], [-2, -11], [2, -11], [4, -8], [4, -3], [4, 1], [2, 3]],
  annex: [[-1.5, 3], [-1, 1], [0, -1], [1.35, -2.7]],
  sanctuary: [[-1.15, 3], [-2.5, 1], [-.6, -3.25], [-.6, -5.2], [-.6, -7]],
} as const

export const INTERIOR_STATIONS = {
  back: { x: 0, z: 6, label: 'Return to the Sanctuary' },
  roots: { x: -4, z: 0, label: 'Inspect Root beds' },
  spill: { x: -4, z: -10, label: 'Inspect Spillway' },
  lower: { x: 4, z: -5, label: 'Inspect Lower channel' },
  cap: { x: 0, z: -2, label: 'Examine sealed return' },
  basin: { x: 0, z: -13, label: 'Read basin controls' },
  exit: { x: 0, z: 6, label: 'Return outside' },
  rack: { x: 2.7, z: -3.8, label: 'Read Seli’s cylinder rack' },
  gallery: { x: -4.1, z: 0, label: 'Compare the crossing return' },
  tablet: { x: -4.2, z: -3.45, label: 'Read the flood marks tablet' },
  console: { x: 0, z: -7.5, label: 'Inspect the Sealed Core console' },
  gate: { x: 0, z: -13.6, label: 'Inspect the Convergence Gallery entrance' },
} as const
export type SanctuaryStation = keyof typeof INTERIOR_STATIONS

export const galleryStations = ['back', 'roots', 'spill', 'lower', 'cap', 'basin'] as const

export function getInteriorStation(room: SanctuaryRoom, progress: SanctuaryProgress, x: number, z: number) {
  const choices: SanctuaryStation[] = room === 'convergence' ? [...galleryStations] : room === 'annex'
    ? ['exit', 'rack']
    : ['exit', 'gallery', 'console', ...(progress.completed ? ['tablet' as const] : []), ...(progress.completed ? ['gate' as const] : [])]
  return choices.find((id) => {
    const station = INTERIOR_STATIONS[id]
    return Math.hypot(station.x - x, station.z - z) < 1.45
  }) ?? null
}

export function interiorSpawn(progress: SanctuaryProgress) {
  switch (progress.checkpoint) {
    case 'roots': case 'spill': case 'lower': case 'cap': case 'basin':
      return INTERIOR_STATIONS[progress.checkpoint]
    case 'rack': return INTERIOR_STATIONS.rack
    case 'gallery': return INTERIOR_STATIONS.gallery
    case 'console': return INTERIOR_STATIONS.console
    case 'gate': return INTERIOR_STATIONS.gate
    default: return { x: 0, z: 4.2 }
  }
}

interface RoomBlock {
  x: number
  z: number
  width: number
  depth: number
  height: number
  material: 'stone' | 'rail' | 'bronze'
}
const block = (x: number, z: number, width: number, depth: number, height: number, material: RoomBlock['material'] = 'stone'): RoomBlock =>
  ({ x, z, width, depth, height, material })

export function interiorBlocks(room: SanctuaryRoom, opened: boolean) {
  const blocks = [
    block(-7.25, -4.5, .55, 24.5, 3.9), block(7.25, -4.5, .55, 24.5, 3.9),
    block(0, 7.4, 15, .5, 3.9), block(0, room === 'annex' ? -6.2 : -16.25, 15, .5, 3.9),
  ]
  if (room === 'convergence') return [
    ...blocks, block(-5.98, 0, 1.65, 4, .6), block(-5.98, -10, 1.65, 3.6, .35),
    block(5.98, -5, 1.65, 5, .55), block(0, -5, 3.5, 3.6, 1.2, 'bronze'),
    block(0, -14.85, 4, 1.35, 1, 'bronze'),
  ]
  if (room === 'annex') return [
    ...blocks, block(3.15, -5.1, 3.1, .85, 2.25), block(-3.5, -3.9, 2.2, .9, .7),
    block(-5.6, 1, .6, 1, 2.4), block(5.6, 1, .6, 1, 2.4),
  ]
  return [
    ...blocks, block(-5.55, -.25, .65, 2.7, 1.55), block(-5.45, -3.35, .6, 1.35, 1.15),
    block(-1.75, -6.25, .23, 6.4, 1.05, 'rail'), block(1.75, -6.25, .23, 6.4, 1.05, 'rail'),
    block(3.8, -7.1, 2.65, 4.05, 1.2), block(-4.1, -7.1, 2.25, 4.05, .38),
    block(-4.7, -10.25, 5.1, .65, 3.45), block(4.7, -10.25, 5.1, .65, 3.45),
    ...(opened ? [] : [block(0, -10.25, 4.4, .58, 3.3, 'bronze')]),
    block(-4.8, -13.0, 1.1, .8, 2.1), block(4.8, -13.0, 1.1, .8, 2.1),
  ]
}
