import type { ForestSite } from '../types/game'

export interface ForestRegion {
  id: string
  name: string
  ancientTitle: string
  color: string
  fogColor: string
  fogDensity: number
  rect: { x: number; y: number; w: number; h: number }
  description: string
  ambientSound: 'birds_wind' | 'deep_whisper' | 'ruins_resonance' | 'abyssal_drip'
}

export const FOREST_WORLD_CONFIG = {
  width: 3200,
  height: 3200,
  initialPlayerPos: { x: 700, y: 700 }, // Starting in The Verdant Woods near abandoned camp
}

export const FOREST_REGIONS: ForestRegion[] = [
  {
    id: 'region_verdant',
    name: 'The Verdant Woods',
    ancientTitle: 'Sylva Prima // Valley of Dawn',
    color: '#2d6a4f',
    fogColor: '#1b3a2a',
    fogDensity: 0.007,
    rect: { x: 0, y: 0, w: 1600, h: 1600 },
    description: 'Thick elder pines, moss-covered trails, clear brooks, and abandoned scout shelters.',
    ambientSound: 'birds_wind',
  },
  {
    id: 'region_shadow',
    name: 'The Shadow Thicket',
    ancientTitle: 'Noctis Umbra // The Tangled Canopy',
    color: '#1b263b',
    fogColor: '#0d1b2a',
    fogDensity: 0.012,
    rect: { x: 1600, y: 0, w: 1600, h: 1600 },
    description: 'Impenetrable brambles, suffocating fog, bioluminescent fungal spores, and hollow root caves.',
    ambientSound: 'deep_whisper',
  },
  {
    id: 'region_ruins',
    name: 'The Forgotten Ruins',
    ancientTitle: 'Aquaeductus Antiqua // The Sunken Reliquary',
    color: '#415a77',
    fogColor: '#1a2332',
    fogDensity: 0.008,
    rect: { x: 0, y: 1600, w: 1600, h: 1600 },
    description: 'Colossal collapsed stone temples, overgrown aqueducts, and ancient hydraulic distribution vaults.',
    ambientSound: 'ruins_resonance',
  },
  {
    id: 'region_abyssal',
    name: 'The Abyssal Wilds',
    ancientTitle: 'Fons Primordialis // The Eternal Wellspring',
    color: '#03071e',
    fogColor: '#080a14',
    fogDensity: 0.015,
    rect: { x: 1600, y: 1600, w: 1600, h: 1600 },
    description: 'Mile-high primeval trees, eternal darkness, glowing water crystals, and the central mystery of TIDELINE.',
    ambientSound: 'abyssal_drip',
  },
]

export const FOREST_SITES: ForestSite[] = [
  {
    id: 'site_sunken_gate',
    locationId: 1,
    name: 'The Sunken Water Gate',
    regionName: 'The Verdant Woods',
    coordinates: 'Grid α-14 · Elev 84m',
    worldPosition: { x: 620, y: 550 },
    discoveryRadius: 130,
    interactionRadius: 65,
    type: 'gate',
    status: 'hidden',
    title: 'Submerged Hydraulic Portal',
    lore:
      'Choked by century-old tree roots and stagnant river silt, this massive megalithic water gate once regulated spring tides flowing into the lower forest basins. The rotating channel matrix must be realigned to restore the primordial current.',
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
    coordinates: 'Grid β-27 · Elev 120m',
    worldPosition: { x: 2300, y: 720 },
    discoveryRadius: 130,
    interactionRadius: 65,
    type: 'aqueduct',
    status: 'hidden',
    title: 'Arched Skyway Conduit',
    lore:
      'Towering stone arches snake above the tangled shadow canopy, carrying dry stone flumes. When the mountain winds blow through the empty sluice chambers, the stones produce a haunting whisper of rushing water that no longer flows.',
    objective:
      'Scale the root-ladders to the high aqueduct tier, connect the channel junctions across the gorge, and unleash the mountain flow.',
    rewards: {
      xp: 450,
      relicName: 'Aero-Hydraulic Prism',
      relicDescription:
        'A hollow carved quartz crystal that refracts water vapor into glowing navigation beacons.',
    },
  },
  {
    id: 'site_silent_reservoir',
    locationId: 3,
    name: 'The Silent Reservoir',
    regionName: 'The Forgotten Ruins',
    coordinates: 'Grid γ-41 · Elev 45m',
    worldPosition: { x: 750, y: 2280 },
    discoveryRadius: 130,
    interactionRadius: 65,
    type: 'reservoir',
    status: 'hidden',
    title: 'Catacomb Pressure Chamber',
    lore:
      'Deep within the colonnaded ruins of an ancient temple lies the subterranean master reservoir. Enormous brass pressure rings sit jammed with calcified sediment, locking the master aquifer of the forest in perpetual drought.',
    objective:
      'Navigate the flooded sunken courtyard, calibrate the pressure conduits, and re-pressurize the reservoir basin.',
    rewards: {
      xp: 600,
      relicName: 'Heart of the Forgotten Spring',
      relicDescription:
        'A pulsating sapphire core humming with hydrostatic pressure that fully revitalizes the forest aquifer.',
    },
  },
  {
    id: 'site_abyssal_spring',
    locationId: 4,
    name: 'The Primordial Sanctuary',
    regionName: 'The Abyssal Wilds',
    coordinates: 'Grid Ω-99 · Elev 10m',
    worldPosition: { x: 2350, y: 2400 },
    discoveryRadius: 150,
    interactionRadius: 75,
    type: 'sanctuary',
    status: 'hidden',
    title: 'The Origin of All Waters',
    lore:
      'Underneath colossal trees that blot out all starlight stands the mythical cradle of TIDELINE: the primordial mother-well. Awaken this ultimate sanctuary to permanently restore crystal currents to every corner of the forgotten forest.',
    objective:
      'Synchronize the master nexus matrix and awaken the Mother Well of the forest.',
    rewards: {
      xp: 1000,
      relicName: 'Eye of the Deep Aquifer',
      relicDescription:
        'The sacred master relic that commands the subterranean tides of the entire ancient world.',
    },
  },
]



/**
 * Procedural terrain height generation (creates natural rolling hills, riverbeds, and valleys)
 */
export function getTerrainHeight(x: number, z: number): number {
  // Gentle rolling hills with multi-frequency sinusoidal noise
  const hill1 = Math.sin(x * 0.008) * Math.cos(z * 0.008) * 4.5
  const hill2 = Math.sin(x * 0.02 + 1.2) * Math.cos(z * 0.018 + 0.8) * 2.2
  const micro = Math.sin(x * 0.05) * Math.sin(z * 0.05) * 0.6

  // Riverbed depression cutting through the forest
  const riverX = 800 + Math.sin(z * 0.005) * 120
  const distToRiver = Math.abs(x - riverX)
  let riverDepression = 0
  if (distToRiver < 50) {
    riverDepression = -Math.cos((distToRiver / 50) * (Math.PI / 2)) * 3.5
  }

  return hill1 + hill2 + micro + riverDepression
}
