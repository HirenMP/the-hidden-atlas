import type { PuzzleLevel, PuzzleCell } from './puzzleTypes'

// Level 1: The Sunken Gate
// Flow: (2,0) Source -> (2,1) -> (3,1) -> (3,2) -> (3,3) -> (3,4) -> (2,4) -> (1,4) Destination
const sunkenGateTiles: PuzzleCell[] = [
  // Row 0
  { row: 0, col: 0, tile: { id: 'sg00', kind: 'empty', rotation: 0 } },
  { row: 0, col: 1, tile: { id: 'sg01', kind: 'empty', rotation: 0 } },
  { row: 0, col: 2, tile: { id: 'sg02', kind: 'empty', rotation: 0 } },
  { row: 0, col: 3, tile: { id: 'sg03', kind: 'empty', rotation: 0 } },
  { row: 0, col: 4, tile: { id: 'sg04', kind: 'empty', rotation: 0 } },

  // Row 1
  { row: 1, col: 0, tile: { id: 'sg10', kind: 'empty', rotation: 0 } },
  { row: 1, col: 1, tile: { id: 'sg11', kind: 'empty', rotation: 0 } },
  { row: 1, col: 2, tile: { id: 'sg12', kind: 'empty', rotation: 0 } },
  { row: 1, col: 3, tile: { id: 'sg13', kind: 'empty', rotation: 0 } },
  { row: 1, col: 4, tile: { id: 'sg14', kind: 'destination', rotation: 3, fixed: true } },

  // Row 2
  { row: 2, col: 0, tile: { id: 'sg20', kind: 'source', rotation: 0, fixed: true } },
  { row: 2, col: 1, tile: { id: 'sg21', kind: 'corner', rotation: 0 } },
  { row: 2, col: 2, tile: { id: 'sg22', kind: 'empty', rotation: 0 } },
  { row: 2, col: 3, tile: { id: 'sg23', kind: 'empty', rotation: 0 } },
  { row: 2, col: 4, tile: { id: 'sg24', kind: 'straight', rotation: 1 } },

  // Row 3
  { row: 3, col: 0, tile: { id: 'sg30', kind: 'empty', rotation: 0 } },
  { row: 3, col: 1, tile: { id: 'sg31', kind: 'corner', rotation: 1 } },
  { row: 3, col: 2, tile: { id: 'sg32', kind: 'straight', rotation: 0 } },
  { row: 3, col: 3, tile: { id: 'sg33', kind: 'straight', rotation: 0 } },
  { row: 3, col: 4, tile: { id: 'sg34', kind: 'corner', rotation: 1 } },

  // Row 4
  { row: 4, col: 0, tile: { id: 'sg40', kind: 'empty', rotation: 0 } },
  { row: 4, col: 1, tile: { id: 'sg41', kind: 'empty', rotation: 0 } },
  { row: 4, col: 2, tile: { id: 'sg42', kind: 'empty', rotation: 0 } },
  { row: 4, col: 3, tile: { id: 'sg43', kind: 'empty', rotation: 0 } },
  { row: 4, col: 4, tile: { id: 'sg44', kind: 'empty', rotation: 0 } },
]

// Level 2: The Whispering Aqueduct
// Flow: (0,0) Source -> (0,1) -> (1,1) -> (2,1) -> (2,2) -> (2,3) -> (3,3) -> (4,3) -> (4,4) Destination
const whisperingAqueductTiles: PuzzleCell[] = [
  // Row 0
  { row: 0, col: 0, tile: { id: 'wa00', kind: 'source', rotation: 0, fixed: true } },
  { row: 0, col: 1, tile: { id: 'wa01', kind: 'corner', rotation: 1 } },
  { row: 0, col: 2, tile: { id: 'wa02', kind: 'empty', rotation: 0 } },
  { row: 0, col: 3, tile: { id: 'wa03', kind: 'empty', rotation: 0 } },
  { row: 0, col: 4, tile: { id: 'wa04', kind: 'empty', rotation: 0 } },

  // Row 1
  { row: 1, col: 0, tile: { id: 'wa10', kind: 'empty', rotation: 0 } },
  { row: 1, col: 1, tile: { id: 'wa11', kind: 'straight', rotation: 1 } },
  { row: 1, col: 2, tile: { id: 'wa12', kind: 'empty', rotation: 0 } },
  { row: 1, col: 3, tile: { id: 'wa13', kind: 'empty', rotation: 0 } },
  { row: 1, col: 4, tile: { id: 'wa14', kind: 'empty', rotation: 0 } },

  // Row 2
  { row: 2, col: 0, tile: { id: 'wa20', kind: 'empty', rotation: 0 } },
  { row: 2, col: 1, tile: { id: 'wa21', kind: 'corner', rotation: 3 } },
  { row: 2, col: 2, tile: { id: 'wa22', kind: 'straight', rotation: 0 } },
  { row: 2, col: 3, tile: { id: 'wa23', kind: 'corner', rotation: 1 } },
  { row: 2, col: 4, tile: { id: 'wa24', kind: 'empty', rotation: 0 } },

  // Row 3
  { row: 3, col: 0, tile: { id: 'wa30', kind: 'empty', rotation: 0 } },
  { row: 3, col: 1, tile: { id: 'wa31', kind: 'empty', rotation: 0 } },
  { row: 3, col: 2, tile: { id: 'wa32', kind: 'empty', rotation: 0 } },
  { row: 3, col: 3, tile: { id: 'wa33', kind: 'straight', rotation: 1 } },
  { row: 3, col: 4, tile: { id: 'wa34', kind: 'empty', rotation: 0 } },

  // Row 4
  { row: 4, col: 0, tile: { id: 'wa40', kind: 'empty', rotation: 0 } },
  { row: 4, col: 1, tile: { id: 'wa41', kind: 'empty', rotation: 0 } },
  { row: 4, col: 2, tile: { id: 'wa42', kind: 'empty', rotation: 0 } },
  { row: 4, col: 3, tile: { id: 'wa43', kind: 'corner', rotation: 3 } },
  { row: 4, col: 4, tile: { id: 'wa44', kind: 'destination', rotation: 0, fixed: true } },
]

// Level 3: The Silent Reservoir
// Flow: (4,0) Source -> (3,0) -> (3,1) -> (3,2) -> (3,3) -> (2,3) -> (1,3) -> (0,3) -> (0,4) Destination
const silentReservoirTiles: PuzzleCell[] = [
  // Row 0
  { row: 0, col: 0, tile: { id: 'sr00', kind: 'empty', rotation: 0 } },
  { row: 0, col: 1, tile: { id: 'sr01', kind: 'empty', rotation: 0 } },
  { row: 0, col: 2, tile: { id: 'sr02', kind: 'empty', rotation: 0 } },
  { row: 0, col: 3, tile: { id: 'sr03', kind: 'corner', rotation: 3 } },
  { row: 0, col: 4, tile: { id: 'sr04', kind: 'destination', rotation: 0, fixed: true } },

  // Row 1
  { row: 1, col: 0, tile: { id: 'sr10', kind: 'empty', rotation: 0 } },
  { row: 1, col: 1, tile: { id: 'sr11', kind: 'empty', rotation: 0 } },
  { row: 1, col: 2, tile: { id: 'sr12', kind: 'empty', rotation: 0 } },
  { row: 1, col: 3, tile: { id: 'sr13', kind: 'straight', rotation: 1 } },
  { row: 1, col: 4, tile: { id: 'sr14', kind: 'empty', rotation: 0 } },

  // Row 2
  { row: 2, col: 0, tile: { id: 'sr20', kind: 'empty', rotation: 0 } },
  { row: 2, col: 1, tile: { id: 'sr21', kind: 'empty', rotation: 0 } },
  { row: 2, col: 2, tile: { id: 'sr22', kind: 'empty', rotation: 0 } },
  { row: 2, col: 3, tile: { id: 'sr23', kind: 'straight', rotation: 1 } },
  { row: 2, col: 4, tile: { id: 'sr24', kind: 'empty', rotation: 0 } },

  // Row 3
  { row: 3, col: 0, tile: { id: 'sr30', kind: 'corner', rotation: 3 } },
  { row: 3, col: 1, tile: { id: 'sr31', kind: 'straight', rotation: 0 } },
  { row: 3, col: 2, tile: { id: 'sr32', kind: 'straight', rotation: 0 } },
  { row: 3, col: 3, tile: { id: 'sr33', kind: 'corner', rotation: 1 } },
  { row: 3, col: 4, tile: { id: 'sr34', kind: 'empty', rotation: 0 } },

  // Row 4
  { row: 4, col: 0, tile: { id: 'sr40', kind: 'source', rotation: 3, fixed: true } },
  { row: 4, col: 1, tile: { id: 'sr41', kind: 'empty', rotation: 0 } },
  { row: 4, col: 2, tile: { id: 'sr42', kind: 'empty', rotation: 0 } },
  { row: 4, col: 3, tile: { id: 'sr43', kind: 'empty', rotation: 0 } },
  { row: 4, col: 4, tile: { id: 'sr44', kind: 'empty', rotation: 0 } },
]

// Level 4: The Primordial Sanctuary
// Flow: (0,0) Source -> (0,1) -> (1,1) -> (2,1) -> (2,2) -> (2,3) -> (3,3) -> (4,3) -> (4,4) Destination
const primordialSanctuaryTiles: PuzzleCell[] = [
  // Row 0
  { row: 0, col: 0, tile: { id: 'ps00', kind: 'source', rotation: 0, fixed: true } },
  { row: 0, col: 1, tile: { id: 'ps01', kind: 'corner', rotation: 2 } },
  { row: 0, col: 2, tile: { id: 'ps02', kind: 'empty', rotation: 0 } },
  { row: 0, col: 3, tile: { id: 'ps03', kind: 'empty', rotation: 0 } },
  { row: 0, col: 4, tile: { id: 'ps04', kind: 'empty', rotation: 0 } },

  // Row 1
  { row: 1, col: 0, tile: { id: 'ps10', kind: 'empty', rotation: 0 } },
  { row: 1, col: 1, tile: { id: 'ps11', kind: 'straight', rotation: 0 } },
  { row: 1, col: 2, tile: { id: 'ps12', kind: 'empty', rotation: 0 } },
  { row: 1, col: 3, tile: { id: 'ps13', kind: 'empty', rotation: 0 } },
  { row: 1, col: 4, tile: { id: 'ps14', kind: 'empty', rotation: 0 } },

  // Row 2
  { row: 2, col: 0, tile: { id: 'ps20', kind: 'empty', rotation: 0 } },
  { row: 2, col: 1, tile: { id: 'ps21', kind: 'corner', rotation: 3 } },
  { row: 2, col: 2, tile: { id: 'ps22', kind: 'straight', rotation: 1 } },
  { row: 2, col: 3, tile: { id: 'ps23', kind: 'corner', rotation: 0 } },
  { row: 2, col: 4, tile: { id: 'ps24', kind: 'empty', rotation: 0 } },

  // Row 3
  { row: 3, col: 0, tile: { id: 'ps30', kind: 'empty', rotation: 0 } },
  { row: 3, col: 1, tile: { id: 'ps31', kind: 'empty', rotation: 0 } },
  { row: 3, col: 2, tile: { id: 'ps32', kind: 'empty', rotation: 0 } },
  { row: 3, col: 3, tile: { id: 'ps33', kind: 'straight', rotation: 0 } },
  { row: 3, col: 4, tile: { id: 'ps34', kind: 'empty', rotation: 0 } },

  // Row 4
  { row: 4, col: 0, tile: { id: 'ps40', kind: 'empty', rotation: 0 } },
  { row: 4, col: 1, tile: { id: 'ps41', kind: 'empty', rotation: 0 } },
  { row: 4, col: 2, tile: { id: 'ps42', kind: 'empty', rotation: 0 } },
  { row: 4, col: 3, tile: { id: 'ps43', kind: 'corner', rotation: 2 } },
  { row: 4, col: 4, tile: { id: 'ps44', kind: 'destination', rotation: 3, fixed: true } },
]

export const puzzleLevels: PuzzleLevel[] = [
  {
    id: 'sunken-gate',
    name: 'The Sunken Gate',
    description:
      'An ancient water channel lies dormant beneath the forgotten ruins. Restore its flow to awaken the gate.',
    hint: 'Route the water through the lower channel, then turn north into the Sunken Gate.',
    rows: 5,
    cols: 5,
    source: { row: 2, col: 0 },
    destination: { row: 1, col: 4 },
    tiles: sunkenGateTiles,
  },
  {
    id: 'whispering-aqueduct',
    name: 'The Whispering Aqueduct',
    description:
      'A forgotten network of channels winds through the valley. Align the aqueduct to bridge the gorge.',
    hint: 'Wind the aqueduct across the chasm: step down through column 2, then step across through row 3 into column 4.',
    rows: 5,
    cols: 5,
    source: { row: 0, col: 0 },
    destination: { row: 4, col: 4 },
    tiles: whisperingAqueductTiles,
  },
  {
    id: 'silent-reservoir',
    name: 'The Silent Reservoir',
    description:
      'A massive subterranean reservoir rests in stillness. Route the waters to power the ancient mechanism.',
    hint: 'Step up to row 4, carry the channel horizontally across to column 4, then drive straight up into the altar.',
    rows: 5,
    cols: 5,
    source: { row: 4, col: 0 },
    destination: { row: 0, col: 4 },
    tiles: silentReservoirTiles,
  },
  {
    id: 'primordial-sanctuary',
    name: 'The Primordial Sanctuary',
    description:
      'The sacred mother-well of the ancient world. Harmonize the primeval conduits to revive the whole forest.',
    hint: 'Guide the sacred spring through column 1, bridge across row 2, and descend through column 3 into the Mother Well.',
    rows: 5,
    cols: 5,
    source: { row: 0, col: 0 },
    destination: { row: 4, col: 4 },
    tiles: primordialSanctuaryTiles,
  },
]
