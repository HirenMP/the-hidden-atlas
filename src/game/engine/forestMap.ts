import type { ForestSite } from '../../types/game'
import type { RockObstacle, SporeParticle, StreamNode, TreeObstacle } from './types'

export const MAP_WIDTH = 2400
export const MAP_HEIGHT = 2400

export interface CampSite {
  x: number
  y: number
  tentWidth: number
  tentHeight: number
  fireRadius: number
}

export const CAMP_SITE: CampSite = {
  x: 480,
  y: 480,
  tentWidth: 70,
  tentHeight: 55,
  fireRadius: 18,
}

// 3 Discoverable Ancient Sites for Phase 1
export const DISCOVERY_SITES_PHASE1: ForestSite[] = [
  {
    id: 'site_sunken_gate',
    locationId: 1,
    name: 'The Sunken Water Gate',
    regionName: 'The Verdant Woods',
    coordinates: 'Grid α-14 · Elev 84m',
    worldPosition: { x: 780, y: 380 },
    discoveryRadius: 140,
    interactionRadius: 75,
    type: 'gate',
    status: 'hidden',
    title: 'Submerged Hydraulic Portal',
    lore:
      'Choked by century-old tree roots and stagnant river silt, this massive megalithic water gate once regulated spring tides flowing into the lower forest basins. Realign the rotating channel matrix to restore the primordial current.',
    objective:
      'Descend beneath the ancient mossy archway, rotate the subterranean conduit valves, and reactivate the Sunken Gate.',
    rewards: {
      xp: 300,
      relicName: 'Verdant Sluice Talisman',
      relicDescription:
        'A petrified jade disk carved with water flow glyphs that harmonizes with river currents.',
    },
  },
  {
    id: 'site_whispering_aqueduct',
    locationId: 2,
    name: 'The Whispering Aqueduct',
    regionName: 'The Shadow Thicket',
    coordinates: 'Grid β-27 · Elev 142m',
    worldPosition: { x: 1560, y: 720 },
    discoveryRadius: 150,
    interactionRadius: 80,
    type: 'aqueduct',
    status: 'hidden',
    title: 'Elevated Masonry Flume',
    lore:
      'Perched high above a shadowy ravine, stone aqueduct arches whisper with mountain drafts. Sediment and shifted keystones have severed the ancient mountain flow.',
    objective:
      'Bridge the aqueduct chasm by aligning the high-elevation flume valves.',
    rewards: {
      xp: 500,
      relicName: 'Prism of Still Waters',
      relicDescription:
        'A faceted cyan crystal that reveals hidden hydraulic pressure conduits.',
    },
  },
  {
    id: 'site_silent_reservoir',
    locationId: 3,
    name: 'The Silent Reservoir',
    regionName: 'The Forgotten Ruins',
    coordinates: 'Grid γ-08 · Elev 61m',
    worldPosition: { x: 920, y: 1680 },
    discoveryRadius: 160,
    interactionRadius: 85,
    type: 'reservoir',
    status: 'hidden',
    title: 'Subterranean Pressure Vault',
    lore:
      'A subterranean cistern carved deep into primeval bedrock beneath collapsed temple arches. The dormant distribution pumps have rested silent for centuries.',
    objective:
      'Harmonize the master pressure conduits to restore reservoir equilibrium.',
    rewards: {
      xp: 750,
      relicName: 'Core of the Deep Cistern',
      relicDescription:
        'An ancient spherical valve core pulsating with pure hydraulic resonance.',
    },
  },
]

// Winding main paths across the forest
export const FOREST_PATHS: { x: number; y: number; r: number }[] = [
  // Starting Camp to Sunken Gate
  { x: 480, y: 480, r: 38 },
  { x: 540, y: 460, r: 35 },
  { x: 610, y: 440, r: 36 },
  { x: 680, y: 410, r: 34 },
  { x: 740, y: 390, r: 36 },
  { x: 780, y: 380, r: 42 },

  // Sunken Gate toward east crossroads
  { x: 840, y: 420, r: 32 },
  { x: 920, y: 480, r: 34 },
  { x: 1020, y: 520, r: 35 },
  { x: 1120, y: 540, r: 36 },
  { x: 1220, y: 580, r: 34 },
  { x: 1340, y: 630, r: 35 },
  { x: 1450, y: 670, r: 36 },
  { x: 1560, y: 720, r: 44 }, // The Whispering Aqueduct

  // Crossroads toward South / Silent Reservoir
  { x: 1020, y: 620, r: 34 },
  { x: 1000, y: 750, r: 35 },
  { x: 980, y: 900, r: 36 },
  { x: 960, y: 1050, r: 35 },
  { x: 940, y: 1200, r: 36 },
  { x: 930, y: 1360, r: 35 },
  { x: 925, y: 1520, r: 38 },
  { x: 920, y: 1680, r: 46 }, // The Silent Reservoir
]

// River stream flowing through the forest
export const FOREST_STREAM: StreamNode[] = [
  { x: 200, y: 100, width: 28 },
  { x: 320, y: 220, width: 32 },
  { x: 420, y: 340, width: 30 },
  { x: 500, y: 420, width: 26 },
  { x: 640, y: 500, width: 34 },
  { x: 760, y: 540, width: 36 },
  { x: 900, y: 530, width: 32 },
  { x: 1060, y: 480, width: 38 },
  { x: 1240, y: 420, width: 34 },
  { x: 1420, y: 380, width: 36 },
  { x: 1600, y: 390, width: 38 },
  { x: 1800, y: 430, width: 42 },
  { x: 2000, y: 500, width: 44 },
  { x: 2250, y: 600, width: 48 },
]

// Generate deterministically positioned trees leaving paths and discovery sites open
export function generateForestObstacles(): {
  trees: TreeObstacle[]
  rocks: RockObstacle[]
  spores: SporeParticle[]
} {
  const trees: TreeObstacle[] = []
  const rocks: RockObstacle[] = []
  const spores: SporeParticle[] = []

  // Helper: check if near path or sites
  function isTooCloseToFeature(x: number, y: number, clearRadius: number): boolean {
    // Check camp
    if (Math.hypot(x - CAMP_SITE.x, y - CAMP_SITE.y) < clearRadius + 50) return true

    // Check discovery sites
    for (const site of DISCOVERY_SITES_PHASE1) {
      if (Math.hypot(x - site.worldPosition.x, y - site.worldPosition.y) < clearRadius + 60) {
        return true
      }
    }

    // Check paths
    for (const p of FOREST_PATHS) {
      if (Math.hypot(x - p.x, y - p.y) < clearRadius + p.r) return true
    }

    // Check river
    for (const s of FOREST_STREAM) {
      if (Math.hypot(x - s.x, y - s.y) < clearRadius + s.width / 2) return true
    }

    return false
  }

  // Deterministic pseudo-random generator
  let seed = 42
  function pseudoRandom() {
    seed = (seed * 9301 + 49297) % 233280
    return seed / 233280
  }

  // Place Trees (dense dark canopy)
  const treeTypes: ('pine' | 'ancient_oak' | 'twisted_birch')[] = [
    'pine',
    'pine',
    'ancient_oak',
    'twisted_birch',
  ]
  // Natural woodland tints per tree species
  const pineTints = ['#1a432b', '#163b25', '#1f4f33', '#153522']
  const oakTints = ['#1e4e2b', '#265a34', '#1b4526', '#2b663b']
  const birchTints = ['#2d5c2a', '#386e34', '#417d3d', '#346630']

  for (let i = 0; i < 420; i++) {
    const tx = 60 + pseudoRandom() * (MAP_WIDTH - 120)
    const ty = 60 + pseudoRandom() * (MAP_HEIGHT - 120)

    if (isTooCloseToFeature(tx, ty, 28)) continue

    const type = treeTypes[Math.floor(pseudoRandom() * treeTypes.length)]
    const canopyRadius = type === 'ancient_oak' ? 38 + pseudoRandom() * 18 : 26 + pseudoRandom() * 14
    const trunkRadius = type === 'ancient_oak' ? 14 : 9
    const tintList = type === 'ancient_oak' ? oakTints : type === 'twisted_birch' ? birchTints : pineTints
    const tint = tintList[Math.floor(pseudoRandom() * tintList.length)]

    trees.push({
      id: `tree_${i}`,
      x: tx,
      y: ty,
      trunkRadius,
      canopyRadius,
      type,
      tint,
    })
  }

  // Place Moss-Covered Rocks & Boulders
  const rockTints = ['#2a3b32', '#1f2923', '#33443a', '#1e2621']
  for (let i = 0; i < 110; i++) {
    const rx = 50 + pseudoRandom() * (MAP_WIDTH - 100)
    const ry = 50 + pseudoRandom() * (MAP_HEIGHT - 100)

    if (isTooCloseToFeature(rx, ry, 18)) continue

    rocks.push({
      id: `rock_${i}`,
      x: rx,
      y: ry,
      radius: 12 + pseudoRandom() * 14,
      mossTint: rockTints[Math.floor(pseudoRandom() * rockTints.length)],
    })
  }

  // Floating Bioluminescent Spores / Fireflies
  const sporeColors = ['#00f2fe', '#38bdf8', '#34d399', '#6ee7b7', '#a7f3d0']
  for (let i = 0; i < 90; i++) {
    spores.push({
      x: pseudoRandom() * MAP_WIDTH,
      y: pseudoRandom() * MAP_HEIGHT,
      vx: (pseudoRandom() - 0.5) * 12,
      vy: (pseudoRandom() - 0.5) * 12,
      size: 1.8 + pseudoRandom() * 2.4,
      alpha: 0.3 + pseudoRandom() * 0.6,
      baseAlpha: 0.3 + pseudoRandom() * 0.5,
      pulseSpeed: 1.5 + pseudoRandom() * 2.5,
      color: sporeColors[Math.floor(pseudoRandom() * sporeColors.length)],
    })
  }

  return { trees, rocks, spores }
}

