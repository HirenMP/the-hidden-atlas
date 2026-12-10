import {
  getTerrainHeight3D,
  getTerrainSlopeTilt3D,
  getTerrainSurfaceWeights,
  isNearKeyFeature3D,
  isWaterAt3D,
  PLAYABLE_HALF_EXTENT_3D,
} from '../engine/WorldCoords.ts'
import type { GraphicsPresetConfig } from '../settings/GraphicsSettings.ts'
import { getRegionAt3D } from './worldRegions.ts'

export const CHUNK_SIZE_3D = 120

export function getChunkKeyForPos(x: number, z: number): string {
  const cx = Math.floor(x / CHUNK_SIZE_3D)
  const cz = Math.floor(z / CHUNK_SIZE_3D)
  return `${cx},${cz}`
}

export function getActiveChunkKeySet(x: number, z: number, radiusM = 110): Set<string> {
  const minCx = Math.floor((x - radiusM) / CHUNK_SIZE_3D)
  const maxCx = Math.floor((x + radiusM) / CHUNK_SIZE_3D)
  const minCz = Math.floor((z - radiusM) / CHUNK_SIZE_3D)
  const maxCz = Math.floor((z + radiusM) / CHUNK_SIZE_3D)
  const keys = new Set<string>()
  for (let cx = minCx; cx <= maxCx; cx++) {
    for (let cz = minCz; cz <= maxCz; cz++) {
      keys.add(`${cx},${cz}`)
    }
  }
  return keys
}

export type TreeSpeciesKind = 'oak' | 'broadleaf' | 'fir' | 'pine'

export interface TreeInstanceData {
  id: string
  x: number
  y: number
  z: number
  rotationY: number
  scale: number
  variant: number
  species: TreeSpeciesKind
  trunkColliderRadius: number
}

export interface RockInstanceData {
  id: string
  x: number
  y: number
  z: number
  rotX: number
  rotY: number
  rotZ: number
  scale: number
  variant: number
  colliderRadius: number
}

export interface UndergrowthInstanceData {
  x: number
  y: number
  z: number
  rotX: number
  rotY: number
  rotZ: number
  scale: number
  kind: 'shrub' | 'plant' | 'under' | 'root' | 'stump'
  variant: number
}

export interface ForestChunkData {
  key: string
  cx: number
  cz: number
  centerX: number
  centerZ: number
  trees: TreeInstanceData[]
  rocks: RockInstanceData[]
  undergrowth: UndergrowthInstanceData[]
}

function createSeededRng(seedInit: number): () => number {
  let state = seedInit >>> 0
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
}

export function generateForestWorldData(preset: GraphicsPresetConfig): {
  chunks: ForestChunkData[]
  allSolidTrees: TreeInstanceData[]
  allSolidRocks: RockInstanceData[]
} {
  const rng = createSeededRng(133742)
  const chunkMap = new Map<string, ForestChunkData>()

  const getChunk = (x: number, z: number): ForestChunkData => {
    const cx = Math.floor(x / CHUNK_SIZE_3D)
    const cz = Math.floor(z / CHUNK_SIZE_3D)
    const key = `${cx},${cz}`
    let ch = chunkMap.get(key)
    if (!ch) {
      ch = {
        key,
        cx,
        cz,
        centerX: (cx + 0.5) * CHUNK_SIZE_3D,
        centerZ: (cz + 0.5) * CHUNK_SIZE_3D,
        trees: [],
        rocks: [],
        undergrowth: [],
      }
      chunkMap.set(key, ch)
    }
    return ch
  }

  // Enforce >= 1.45m passable gap between solid trunks and boulders
  const cellMap = new Map<string, { x: number; z: number; r: number }[]>()
  const CELL_SZ = 6.0
  const CAPSULE_MIN_GAP = 1.45

  const canPlaceSolid = (x: number, z: number, r: number): boolean => {
    const gx = Math.floor(x / CELL_SZ)
    const gz = Math.floor(z / CELL_SZ)
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const list = cellMap.get(`${gx + dx},${gz + dz}`)
        if (!list) continue
        for (const item of list) {
          if (Math.hypot(x - item.x, z - item.z) < r + item.r + CAPSULE_MIN_GAP) {
            return false
          }
        }
      }
    }
    return true
  }

  const registerSolid = (x: number, z: number, r: number) => {
    const gx = Math.floor(x / CELL_SZ)
    const gz = Math.floor(z / CELL_SZ)
    const key = `${gx},${gz}`
    let list = cellMap.get(key)
    if (!list) {
      list = []
      cellMap.set(key, list)
    }
    list.push({ x, z, r })
  }

  const allSolidTrees: TreeInstanceData[] = []
  const allSolidRocks: RockInstanceData[] = []

  const span = PLAYABLE_HALF_EXTENT_3D * 2
  // Scale attempts for the ~3x expanded 570x570m world so per-m^2 forest density stays lush
  const baseTreeAttempts = Math.round(3850 * preset.treeDensity)

  // 1. Multi-Species Dense Ancient Woodland: Region-weighted Oaks, Broadleaf, Firs & Pines
  for (let i = 0; i < baseTreeAttempts * 2.4 && allSolidTrees.length < baseTreeAttempts; i++) {
    const x = (rng() - 0.5) * span
    const z = (rng() - 0.5) * span

    const groveNoise =
      Math.sin(x * 0.048 + 0.7) * Math.cos(z * 0.048 - 0.4) +
      0.5 * Math.sin((x + z) * 0.09)
    if (groveNoise < -0.78 && rng() < 0.55) continue

    if (isNearKeyFeature3D(x, z, 0.8)) continue

    const surf = getTerrainSurfaceWeights(x, z)
    if (surf.slope > 0.72) continue

    const weights = getRegionAt3D(x, z).treeWeights
    const roll = rng()
    let species: TreeSpeciesKind
    if (roll < weights.oak) species = 'oak'
    else if (roll < weights.oak + weights.broadleaf) species = 'broadleaf'
    else if (roll < weights.oak + weights.broadleaf + weights.fir) species = 'fir'
    else species = 'pine'

    const variant =
      species === 'oak'
        ? 0
        : species === 'broadleaf'
          ? Math.floor(rng() * 3)
          : Math.floor(rng() * 2)

    let scale: number
    let trunkColliderRadius: number
    if (species === 'oak') {
      // Raw Poly Haven island_tree_02 height = 3.41m -> 8.5m-13m giant sprawling oaks
      scale = 2.5 + rng() * 1.25
      trunkColliderRadius = 0.27 * scale
    } else if (species === 'broadleaf') {
      // Poly Haven pachira_aquatica_01 lush green canopy trees (a:1.28m, c:1.15m, d:1.89m)
      scale = variant === 2 ? 2.9 + rng() * 1.0 : 3.5 + rng() * 1.15
      trunkColliderRadius = 0.45
    } else if (species === 'pine') {
      scale = 0.78 + rng() * 0.34
      trunkColliderRadius = 0.46 * scale
    } else {
      scale = 0.9 + rng() * 0.42
      trunkColliderRadius = 0.48 * scale
    }

    if (!canPlaceSolid(x, z, trunkColliderRadius)) continue

    const y = getTerrainHeight3D(x, z) - (species === 'oak' ? 0.28 : 0.16)
    const tree: TreeInstanceData = {
      id: `tree_${allSolidTrees.length}`,
      x,
      y,
      z,
      rotationY: rng() * Math.PI * 2,
      scale,
      variant,
      species,
      trunkColliderRadius,
    }

    registerSolid(x, z, trunkColliderRadius)
    allSolidTrees.push(tree)
    const targetChunk = getChunk(x, z)
    targetChunk.trees.push(tree)

    // Exposed gnarled roots strictly on flat dry soil around mature trunks
    if (
      (species === 'oak' || species === 'fir') &&
      rng() < 0.35 &&
      surf.slope < 0.12 &&
      surf.riverWetness < 0.03
    ) {
      targetChunk.undergrowth.push({
        x,
        y: y - 0.08,
        z,
        rotX: 0,
        rotY: rng() * Math.PI * 2,
        rotZ: 0,
        scale: 0.38 + rng() * 0.14,
        kind: 'root',
        variant: 0,
      })
    }
  }

  // 1.5 Stage 2 Showcase Hero Grove: Colossal Ancient Oaks framing the eastern Drowned Valley corridor
  const heroGroveCoords = [
    [60, -22], [72, 4], [86, -20], [98, 5], [112, -18], [120, 6],
    [65, -34], [92, -32], [116, -28], [105, 18],
  ]
  for (const [hx, hz] of heroGroveCoords) {
    if (isNearKeyFeature3D(hx, hz, 0.8)) continue
    const scale = 3.35 + rng() * 0.65
    const r = 0.27 * scale
    if (!canPlaceSolid(hx, hz, r)) continue
    const y = getTerrainHeight3D(hx, hz) - 0.28
    const heroTree: TreeInstanceData = {
      id: `tree_${allSolidTrees.length}`,
      x: hx,
      y,
      z: hz,
      rotationY: rng() * Math.PI * 2,
      scale,
      variant: 0,
      species: 'oak',
      trunkColliderRadius: r,
    }
    registerSolid(hx, hz, r)
    allSolidTrees.push(heroTree)
    getChunk(hx, hz).trees.push(heroTree)
  }

  // 1.6 Stage 4A Shadow Thicket Colossal Broadleaf & Ancient Oak Canopy
  const shadowGroveCoords = [
    [22, -84], [28, -68], [34, -80], [42, -64], [46, -82],
    [58, -76], [62, -52], [78, -64], [78, -86], [82, -100],
    [94, -84], [44, -46], [68, -46], [36, -96], [56, -96],
  ]
  for (const [sx, sz] of shadowGroveCoords) {
    if (isNearKeyFeature3D(sx, sz, 0.75)) continue
    const scale = 3.15 + rng() * 0.85
    const r = 0.27 * scale
    if (!canPlaceSolid(sx, sz, r)) continue
    const y = getTerrainHeight3D(sx, sz) - 0.28
    const sp: TreeInstanceData['species'] = rng() < 0.58 ? 'broadleaf' : 'oak'
    const giantTree: TreeInstanceData = {
      id: `tree_${allSolidTrees.length}`,
      x: sx,
      y,
      z: sz,
      rotationY: rng() * Math.PI * 2,
      scale,
      variant: Math.floor(rng() * 2),
      species: sp,
      trunkColliderRadius: r,
    }
    registerSolid(sx, sz, r)
    allSolidTrees.push(giantTree)
    getChunk(sx, sz).trees.push(giantTree)
  }

  // 1.7 Stage 4B Forgotten Ruins Ancient City Perimeter Oaks
  const forgottenGroveCoords = [
    [-54, 48], [-24, 48], [-54, 64], [-22, 62],
    [-76, 86], [-52, 102], [-26, 98], [2, 78],
    [-52, 120], [-26, 120], [-66, 108], [-12, 108],
  ]
  for (const [fx, fz] of forgottenGroveCoords) {
    if (isNearKeyFeature3D(fx, fz, 0.8)) continue
    const scale = 3.0 + rng() * 0.75
    const r = 0.27 * scale
    if (!canPlaceSolid(fx, fz, r)) continue
    const y = getTerrainHeight3D(fx, fz) - 0.28
    const sp: TreeInstanceData['species'] = rng() < 0.65 ? 'oak' : 'broadleaf'
    const cityTree: TreeInstanceData = {
      id: `tree_${allSolidTrees.length}`,
      x: fx,
      y,
      z: fz,
      rotationY: rng() * Math.PI * 2,
      scale,
      variant: Math.floor(rng() * 2),
      species: sp,
      trunkColliderRadius: r,
    }
    registerSolid(fx, fz, r)
    allSolidTrees.push(cityTree)
    getChunk(fx, fz).trees.push(cityTree)
  }

  // 1.8 Stage 4C Cloudspire Ridge Alpine Fir & Pine Mountain Forest
  const cloudspireGroveCoords = [
    [-58, -162], [-40, -172], [-56, -186], [-34, -192],
    [-24, -214], [-6, -218], [26, -206], [42, -218],
    [22, -234], [-14, -238], [14, -252], [-14, -256],
  ]
  for (const [cx, cz] of cloudspireGroveCoords) {
    if (isNearKeyFeature3D(cx, cz, 0.8)) continue
    const scale = 2.8 + rng() * 0.75
    const r = 0.25 * scale
    if (!canPlaceSolid(cx, cz, r)) continue
    const y = getTerrainHeight3D(cx, cz) - 0.28
    const sp: TreeInstanceData['species'] = rng() < 0.55 ? 'fir' : 'pine'
    const alpineTree: TreeInstanceData = {
      id: `tree_${allSolidTrees.length}`,
      x: cx,
      y,
      z: cz,
      rotationY: rng() * Math.PI * 2,
      scale,
      variant: Math.floor(rng() * 2),
      species: sp,
      trunkColliderRadius: r,
    }
    registerSolid(cx, cz, r)
    allSolidTrees.push(alpineTree)
    getChunk(cx, cz).trees.push(alpineTree)
  }

  // 2. Moss-Covered Boulders Aligned to Terrain Slope (Solid Colliders)
  const targetRocks = Math.round(preset.rockCount * 2.3)
  for (let i = 0; i < targetRocks * 3 && allSolidRocks.length < targetRocks; i++) {
    const x = (rng() - 0.5) * span
    const z = (rng() - 0.5) * span

    const surf = getTerrainSurfaceWeights(x, z)
    if (isWaterAt3D(x, z) || surf.trailWeight > 0.25) continue
    if (isNearKeyFeature3D(x, z, 0.5) && surf.riverWetness < 0.25) continue

    const scale = 0.75 + rng() * 1.05
    const colliderRadius = 0.78 * scale
    if (!canPlaceSolid(x, z, colliderRadius)) continue

    const tilt = getTerrainSlopeTilt3D(x, z)
    const y = getTerrainHeight3D(x, z) - 0.22
    const rock: RockInstanceData = {
      id: `rock_${allSolidRocks.length}`,
      x,
      y,
      z,
      rotX: tilt.rotX * 0.8 + (rng() - 0.5) * 0.14,
      rotY: rng() * Math.PI * 2,
      rotZ: tilt.rotZ * 0.8 + (rng() - 0.5) * 0.14,
      scale,
      variant: Math.floor(rng() * 3),
      colliderRadius,
    }

    registerSolid(x, z, colliderRadius)
    allSolidRocks.push(rock)
    getChunk(x, z).rocks.push(rock)
  }

  // 2.5 Natural Cliff & Shoreline Boulders framing the Emerald Cascade Waterfall
  const waterfallBoulders = [
    [158, 1.5, 2.2], [158, 18.5, 2.4], [154.5, -3.5, 1.8], [156.5, 25.0, 1.6],
    [143.5, 18.0, 1.4], [142, -1.5, 1.6], [160, 10.0, 2.3],
  ]
  for (const [bx, bz, bScale] of waterfallBoulders) {
    const colliderRadius = 0.78 * bScale
    if (!canPlaceSolid(bx, bz, colliderRadius)) continue
    const tilt = getTerrainSlopeTilt3D(bx, bz)
    const rock: RockInstanceData = {
      id: `rock_${allSolidRocks.length}`,
      x: bx,
      y: getTerrainHeight3D(bx, bz) - 0.55,
      z: bz,
      rotX: tilt.rotX * 0.6,
      rotY: rng() * Math.PI * 2,
      rotZ: tilt.rotZ * 0.6,
      scale: bScale,
      variant: Math.floor(rng() * 3),
      colliderRadius,
    }
    registerSolid(bx, bz, colliderRadius)
    allSolidRocks.push(rock)
    getChunk(bx, bz).rocks.push(rock)
  }

  // 3. Thick Multi-Tier Forest Floor Vegetation: Bushes, Broadleaf Plants, Ferns, Grass, Moss & Stumps
  const floorCount = Math.round((2100 * preset.undergrowthDensity + preset.grassCount) * 2.2)
  for (let i = 0; i < floorCount; i++) {
    let x: number
    let z: number
    if (i < floorCount * 0.62 && allSolidTrees.length > 0) {
      const parentTree = allSolidTrees[Math.floor(rng() * allSolidTrees.length)]
      const ang = rng() * Math.PI * 2
      const dist = 1.1 + rng() * 4.8
      x = parentTree.x + Math.cos(ang) * dist
      z = parentTree.z + Math.sin(ang) * dist
    } else {
      x = (rng() - 0.5) * span
      z = (rng() - 0.5) * span
    }

    if (Math.abs(x) > PLAYABLE_HALF_EXTENT_3D || Math.abs(z) > PLAYABLE_HALF_EXTENT_3D) continue
    const surf = getTerrainSurfaceWeights(x, z)
    if (surf.trailWeight > 0.48) continue
    if (surf.riverWetness > 0.68) continue

    const tilt = getTerrainSlopeTilt3D(x, z)
    const y = getTerrainHeight3D(x, z) - 0.12
    const rotY = rng() * Math.PI * 2
    const roll = rng()

    if (roll < 0.24) {
      // Dense leafy woodland shrubs (0..1: shrub_02, 2: lush green shrub_01)
      const v = rng() < 0.4 ? 2 : Math.floor(rng() * 2)
      const scale = v === 2 ? 1.55 + rng() * 0.65 : 1.0 + rng() * 0.6
      getChunk(x, z).undergrowth.push({
        x,
        y,
        z,
        rotX: tilt.rotX * 0.45,
        rotY,
        rotZ: tilt.rotZ * 0.45,
        scale,
        kind: 'shrub',
        variant: v,
      })
    } else if (roll < 0.46) {
      // Lush broadleaf understory plants (calathea_orbifolia 0..1 & nettle_plant 2..3)
      const v = Math.floor(rng() * 4)
      const scale = v < 2 ? 1.8 + rng() * 1.1 : 2.6 + rng() * 1.4
      getChunk(x, z).undergrowth.push({
        x,
        y,
        z,
        rotX: tilt.rotX * 0.5,
        rotY,
        rotZ: tilt.rotZ * 0.5,
        scale,
        kind: 'plant',
        variant: v,
      })
    } else if (roll < 0.94) {
      // Ferns (0..1), Grass (2), Moss (3), Pine Cover (4), Fallen Dead Logs (5 on flat dry ground only)
      const r2 = rng()
      let v: number
      if (r2 < 0.42) v = rng() < 0.5 ? 0 : 1
      else if (r2 < 0.72) v = 2
      else if (r2 < 0.94) v = rng() < 0.5 ? 3 : 4
      else v = 5

      // Skip dead logs unless nearly level dry forest floor
      if (v === 5 && (surf.slope > 0.08 || surf.riverWetness > 0.04)) {
        v = 3
      }
      const scale = v === 5 ? 0.22 + rng() * 0.1 : 1.15 + rng() * 0.85
      getChunk(x, z).undergrowth.push({
        x,
        y: v === 5 ? y - 0.14 : y,
        z,
        rotX: v === 5 ? tilt.rotX * 0.85 : tilt.rotX * 0.5,
        rotY,
        rotZ: v === 5 ? tilt.rotZ * 0.85 : tilt.rotZ * 0.5,
        scale,
        kind: 'under',
        variant: v,
      })
    } else if (surf.slope < 0.28) {
      // Mossy cut ancient tree stumps
      getChunk(x, z).undergrowth.push({
        x,
        y,
        z,
        rotX: tilt.rotX * 0.5,
        rotY,
        rotZ: tilt.rotZ * 0.5,
        scale: 1.25 + rng() * 0.8,
        kind: 'stump',
        variant: 0,
      })
    }
  }

  return {
    chunks: [...chunkMap.values()],
    allSolidTrees,
    allSolidRocks,
  }
}
