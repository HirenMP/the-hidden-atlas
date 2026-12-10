export type RegionId =
  | 'verdant_woods'
  | 'shadow_thicket'
  | 'forgotten_ruins'
  | 'drowned_valley'
  | 'abyssal_wilds'
  | 'cloudspire_ridge'

export const FOG_CELL_SIZE_3D = 30 // 30m x 30m cells across 600m = 20x20 grid

export function getFogCellKey3D(x3d: number, z3d: number): string {
  const cx = Math.floor(x3d / FOG_CELL_SIZE_3D)
  const cz = Math.floor(z3d / FOG_CELL_SIZE_3D)
  return `${cx},${cz}`
}

export interface CustomWaypoint {
  id: string
  label: string
  x3d: number
  z3d: number
}

export interface WorldRegionConfig {
  id: RegionId
  name: string
  subtitle: string
  description: string
  bounds3D: { minX: number; maxX: number; minZ: number; maxZ: number }
  center3D: { x: number; z: number }
  fogColor: string
  fogDensityMult: number
  ambientColor: string
  treeWeights: { oak: number; broadleaf: number; fir: number; pine: number }
  connectedRegions: RegionId[]
  implementedInStage3: boolean
  mapColor: string
}

export const WORLD_REGIONS_PHASE6: WorldRegionConfig[] = [
  {
    id: 'verdant_woods',
    name: 'The Verdant Woods',
    subtitle: 'Heartland of the Forgotten Basin',
    description:
      'Lush ancient woodland traversed by winding riverbanks, the Explorer Base Camp, and The Sunken Water Gate.',
    bounds3D: { minX: -285, maxX: 25, minZ: -170, maxZ: 45 },
    center3D: { x: -85, z: -70 },
    fogColor: '#0e231c',
    fogDensityMult: 1.0,
    ambientColor: '#36584b',
    treeWeights: { oak: 0.36, broadleaf: 0.36, fir: 0.2, pine: 0.08 },
    connectedRegions: ['shadow_thicket', 'forgotten_ruins', 'drowned_valley', 'cloudspire_ridge'],
    implementedInStage3: true,
    mapColor: '#1f5c43',
  },
  {
    id: 'shadow_thicket',
    name: 'The Shadow Thicket',
    subtitle: 'Canopy of Tangled Roots',
    description:
      'Dense, mist-shrouded woodland where towering canopies shelter the elevated stones of The Whispering Aqueduct.',
    bounds3D: { minX: 25, maxX: 145, minZ: -170, maxZ: 15 },
    center3D: { x: 75, z: -80 },
    fogColor: '#0a1b18',
    fogDensityMult: 1.18,
    ambientColor: '#294842',
    treeWeights: { oak: 0.28, broadleaf: 0.44, fir: 0.22, pine: 0.06 },
    connectedRegions: ['verdant_woods', 'drowned_valley', 'cloudspire_ridge'],
    implementedInStage3: true,
    mapColor: '#16423a',
  },
  {
    id: 'forgotten_ruins',
    name: 'The Forgotten Ruins',
    subtitle: 'Sunken Cisterns of Sylva Prima',
    description:
      'Overgrown Aqualith terraces and shattered plazas surrounding The Silent Reservoir.',
    bounds3D: { minX: -285, maxX: 110, minZ: 45, maxZ: 175 },
    center3D: { x: -45, z: 95 },
    fogColor: '#122422',
    fogDensityMult: 1.05,
    ambientColor: '#35514c',
    treeWeights: { oak: 0.4, broadleaf: 0.3, fir: 0.2, pine: 0.1 },
    connectedRegions: ['verdant_woods', 'drowned_valley', 'abyssal_wilds'],
    implementedInStage3: true,
    mapColor: '#26534a',
  },
  {
    id: 'drowned_valley',
    name: 'The Drowned Valley',
    subtitle: 'Emerald Cascade & Flooded Settlement',
    description:
      'A lush eastern gorge carved by the Emerald Cascade Waterfall, hiding submerged Aqualith ruins, stone bridges, and a lantern-lit cave behind the falls.',
    bounds3D: { minX: 110, maxX: 285, minZ: -70, maxZ: 225 },
    center3D: { x: 195, z: 65 },
    fogColor: '#0e282a',
    fogDensityMult: 0.95,
    ambientColor: '#336264',
    treeWeights: { oak: 0.34, broadleaf: 0.48, fir: 0.12, pine: 0.06 },
    connectedRegions: ['verdant_woods', 'shadow_thicket', 'forgotten_ruins', 'abyssal_wilds'],
    implementedInStage3: true,
    mapColor: '#155e63',
  },
  {
    id: 'abyssal_wilds',
    name: 'The Abyssal Wilds',
    subtitle: 'Deep Primeval Canopy & Dormant Conduits',
    description:
      'The deepest southern reaches where colossal root systems, blackwater lagoons, ancient monoliths, and catacombs guard The Last Sanctuary.',
    bounds3D: { minX: -285, maxX: 110, minZ: 175, maxZ: 285 },
    center3D: { x: -80, z: 230 },
    fogColor: '#081414',
    fogDensityMult: 1.3,
    ambientColor: '#1f3b38',
    treeWeights: { oak: 0.48, broadleaf: 0.34, fir: 0.14, pine: 0.04 },
    connectedRegions: ['forgotten_ruins', 'drowned_valley'],
    implementedInStage3: true,
    mapColor: '#122c2a',
  },
  {
    id: 'cloudspire_ridge',
    name: 'The Cloudspire Ridge',
    subtitle: 'Alpine Cliffs & Celestial Observatory',
    description:
      'High alpine trails, suspension bridges, Skyfall Cascade, and the ancient Celestial Observatory overlooking the entire valley.',
    bounds3D: { minX: -285, maxX: 285, minZ: -285, maxZ: -170 },
    center3D: { x: 0, z: -225 },
    fogColor: '#162c2b',
    fogDensityMult: 0.82,
    ambientColor: '#486a68',
    treeWeights: { oak: 0.12, broadleaf: 0.14, fir: 0.42, pine: 0.32 },
    connectedRegions: ['verdant_woods', 'shadow_thicket', 'drowned_valley'],
    implementedInStage3: true,
    mapColor: '#2d4f52',
  },
]

export function getRegionAt3D(x: number, z: number): WorldRegionConfig {
  // Organic boundary perturbation (+/- 10m wave) so biome transitions feel natural
  const nx = x + Math.sin(z * 0.032) * 9.5
  const nz = z + Math.cos(x * 0.029) * 9.5

  if (nz < -170) return WORLD_REGIONS_PHASE6[5] // cloudspire_ridge
  if (nx >= 110 && nz >= -70 && nz <= 225) return WORLD_REGIONS_PHASE6[3] // drowned_valley
  if (nz > 175) return WORLD_REGIONS_PHASE6[4] // abyssal_wilds
  if (nz > 45) return WORLD_REGIONS_PHASE6[2] // forgotten_ruins
  if (nx >= 25) return WORLD_REGIONS_PHASE6[1] // shadow_thicket
  return WORLD_REGIONS_PHASE6[0] // verdant_woods
}
