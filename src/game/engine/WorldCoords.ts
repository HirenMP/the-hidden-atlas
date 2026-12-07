import {
  CAMP_SITE,
  DISCOVERY_SITES_PHASE1,
  FOREST_PATHS,
  FOREST_STREAM,
  MAP_HEIGHT,
  MAP_WIDTH,
} from './forestMap.ts'

/**
 * Bidirectional 2D <-> 3D world coordinate system.
 * 2D world is 2400 x 2400 centered at (1200, 1200).
 * At SCALE = 0.14, 3D forest is 336m x 336m spanning [-168, +168] on X and Z.
 */
export const WORLD_SCALE_2D_TO_3D = 0.14
export const MAP_HALF_2D = MAP_WIDTH / 2 // 1200
export const TERRAIN_SIZE_3D = 600 // 600m x 600m expanded valley terrain
export const PLAYABLE_HALF_EXTENT_3D = 285 // 570m x 570m (~2.98x traversable area)

export interface Vec3 {
  x: number
  y: number
  z: number
}

export function to3DCoords(x2d: number, y2d: number): { x: number; z: number } {
  return {
    x: (x2d - MAP_HALF_2D) * WORLD_SCALE_2D_TO_3D,
    z: (y2d - MAP_HALF_2D) * WORLD_SCALE_2D_TO_3D,
  }
}

export function to2DCoords(x3d: number, z3d: number): { x: number; y: number } {
  return {
    x: x3d / WORLD_SCALE_2D_TO_3D + MAP_HALF_2D,
    y: z3d / WORLD_SCALE_2D_TO_3D + MAP_HALF_2D,
  }
}

// Precompute 3D spline polylines for paths and stream for fast distance queries
const STREAM_PTS_3D = FOREST_STREAM.map((s) => ({
  ...to3DCoords(s.x, s.y),
  halfWidth: Math.max(3.6, s.width * WORLD_SCALE_2D_TO_3D * 0.75),
}))

const PATH_BRANCHES_3D = [
  FOREST_PATHS.slice(0, 6).map((p) => ({ ...to3DCoords(p.x, p.y), radius: p.r * WORLD_SCALE_2D_TO_3D })),
  FOREST_PATHS.slice(5, 14).map((p) => ({ ...to3DCoords(p.x, p.y), radius: p.r * WORLD_SCALE_2D_TO_3D })),
  [FOREST_PATHS[8], ...FOREST_PATHS.slice(14)].map((p) => ({
    ...to3DCoords(p.x, p.y),
    radius: p.r * WORLD_SCALE_2D_TO_3D,
  })),
]

export const CAMP_POS_3D = to3DCoords(CAMP_SITE.x, CAMP_SITE.y)
export const SUNKEN_GATE_POS_3D = to3DCoords(
  DISCOVERY_SITES_PHASE1[0].worldPosition.x,
  DISCOVERY_SITES_PHASE1[0].worldPosition.y
)
export const AQUEDUCT_POS_3D = to3DCoords(
  DISCOVERY_SITES_PHASE1[1].worldPosition.x,
  DISCOVERY_SITES_PHASE1[1].worldPosition.y
)
export const RESERVOIR_POS_3D = to3DCoords(
  DISCOVERY_SITES_PHASE1[2].worldPosition.x,
  DISCOVERY_SITES_PHASE1[2].worldPosition.y
)
export const HIDDEN_CAVE_POS_3D = { x: -72, z: 74 }
export const DROWNED_OVERLOOK_POS_3D = { x: 132, z: -6 }
export const WATERFALL_BASIN_POS_3D = { x: 152, z: 10 }
export const WATERFALL_CAVE_POS_3D = { x: 162, z: 27 }
export const DROWNED_BRIDGE_POS_3D = { x: 178, z: 42 }
export const FLOODED_SETTLEMENT_POS_3D = { x: 205, z: 78 }
export const DROWNED_PANORAMA_POS_3D = { x: 242, z: 22 }

// Stage 4A Shadow Thicket Landmarks & Discovery Corridor
export const SHADOW_THICKET_ENTRANCE_POS_3D = { x: 26, z: -76 }
export const GIANT_ROOT_TUNNEL_POS_3D = { x: 38, z: -72 }
export const WHISPERING_RAVINE_POS_3D = { x: 50.4, z: -55 }
export const AQUEDUCT_OVERLOOK_POS_3D = { x: 70, z: -72 }
export const SHADOW_CAVE_POS_3D = { x: 86, z: -92 }

// Stage 4B Forgotten Ruins Ancient City Landmarks
export const GATEWAY_ANCIENTS_POS_3D = { x: -39.2, z: 48 }
export const FORGOTTEN_STREETS_POS_3D = { x: -39.2, z: 58 }
export const GUARDIANS_HALL_POS_3D = { x: -64, z: 92 }
export const TEMPLE_CURRENTS_POS_3D = { x: -12, z: 78 }
export const LOST_CITY_OVERLOOK_POS_3D = { x: -39.2, z: 116 }

// Stage 4C Cloudspire Ridge Mountain Landmarks
export const ASCENDING_WILDS_POS_3D = { x: -48, z: -178 }
export const BRIDGE_OF_WINDS_POS_3D = { x: -16, z: -206 }
export const SKYFALL_CASCADE_POS_3D = { x: 14, z: -206 }
export const HOLLOW_PEAK_POS_3D = { x: 34, z: -228 }
export const CELESTIAL_OBSERVATORY_POS_3D = { x: 0, z: -244 }
export const CROWN_OF_CLOUDSPIRE_POS_3D = { x: 0, z: -262 }

// Stage 4D The Abyssal Wilds Deep Primeval Landmarks
export const FORBIDDEN_THRESHOLD_POS_3D = { x: -42, z: 178 }
export const ETERNAL_GROVE_POS_3D = { x: -72, z: 202 }
export const HOLLOW_LABYRINTH_POS_3D = { x: -102, z: 224 }
export const BLACKWATER_BASIN_POS_3D = { x: -58, z: 238 }
export const MONOLITH_ECHOES_POS_3D = { x: -16, z: 226 }
export const FORGOTTEN_CATACOMBS_POS_3D = { x: 24, z: 242 }
export const LAST_SANCTUARY_POS_3D = { x: -34, z: 264 }

// Stage 2 & 3 Trail Network: Verdant Woods -> Drowned Valley Overlook -> Waterfall Cave -> Bridge -> Flooded Settlement -> Panorama
const SHOWCASE_TRAIL_3D: { x: number; z: number; radius: number }[] = [
  { x: 24, z: -18, radius: 3.4 },
  { x: 52, z: -12, radius: 3.2 },
  { x: 78, z: -8, radius: 3.0 },
  { x: 104, z: -6, radius: 3.0 },
  { x: 124, z: -6, radius: 3.4 },
  { x: 132, z: -6, radius: 4.5 },
  { x: 146, z: 20, radius: 3.2 },
  { x: 162, z: 27, radius: 3.4 },
  { x: 178, z: 42, radius: 3.2 },
  { x: 192, z: 60, radius: 3.2 },
  { x: 205, z: 78, radius: 4.5 },
  { x: 226, z: 48, radius: 3.0 },
  { x: 242, z: 22, radius: 4.0 },
]

// Stage 2 & 3 Waterfall Tributary & Drowned Valley Outlet
const SHOWCASE_TRIBUTARY_3D: { x: number; z: number; halfWidth: number }[] = [
  { x: 154, z: 10, halfWidth: 5.5 },
  { x: 136, z: 16, halfWidth: 4.2 },
  { x: 112, z: 22, halfWidth: 3.8 },
  { x: 84, z: 20, halfWidth: 3.6 },
  { x: 54, z: 8, halfWidth: 3.6 },
]

const DROWNED_OUTLET_3D: { x: number; z: number; halfWidth: number }[] = [
  { x: 156, z: 14, halfWidth: 4.6 },
  { x: 178, z: 42, halfWidth: 5.2 },
  { x: 198, z: 68, halfWidth: 7.5 },
  { x: 215, z: 98, halfWidth: 9.0 },
  { x: 235, z: 145, halfWidth: 7.0 },
]

// Stage 4A Shadow Thicket Muddy Trail & Ravine Stream
const SHADOW_THICKET_TRAIL_3D: { x: number; z: number; radius: number }[] = [
  { x: 10, z: -78, radius: 2.8 },
  { x: 26, z: -76, radius: 2.8 },
  { x: 38, z: -72, radius: 2.6 },
  { x: 50.4, z: -67.2, radius: 3.4 },
  { x: 64, z: -62, radius: 2.8 },
  { x: 75, z: -77, radius: 2.5 },
  { x: 86, z: -92, radius: 3.2 },
]

const SHADOW_STREAM_3D: { x: number; z: number; halfWidth: number }[] = [
  { x: 86, z: -90, halfWidth: 2.2 },
  { x: 84, z: -72, halfWidth: 2.6 },
  { x: 68, z: -58, halfWidth: 3.1 },
  { x: 50.4, z: -55, halfWidth: 3.4 },
  { x: 36, z: -48, halfWidth: 3.0 },
  { x: 22, z: -42, halfWidth: 2.6 },
]

export function getStreamWaypoints3D(): { x: number; z: number; halfWidth: number }[] {
  return STREAM_PTS_3D
}

export function getShadowStreamWaypoints3D(): { x: number; z: number; halfWidth: number }[] {
  return SHADOW_STREAM_3D
}

// Stage 4B Forgotten Ruins City Avenue & Temple of Currents Channel
const FORGOTTEN_RUINS_TRAIL_3D: { x: number; z: number; radius: number }[] = [
  { x: -39.2, z: 24, radius: 3.2 },
  { x: -39.2, z: 48, radius: 3.6 },
  { x: -39.2, z: 58, radius: 3.8 },
  { x: -39.2, z: 67.2, radius: 4.0 },
  { x: -12, z: 78, radius: 3.4 },
  { x: -39.2, z: 86, radius: 3.2 },
  { x: -64, z: 92, radius: 3.8 },
  { x: -39.2, z: 116, radius: 3.6 },
]

const FORGOTTEN_CHANNEL_3D: { x: number; z: number; halfWidth: number }[] = [
  { x: -12, z: 66, halfWidth: 2.4 },
  { x: -12, z: 78, halfWidth: 2.6 },
  { x: -12, z: 94, halfWidth: 2.8 },
  { x: -24, z: 104, halfWidth: 2.4 },
]

export function getForgottenChannelWaypoints3D(): { x: number; z: number; halfWidth: number }[] {
  return FORGOTTEN_CHANNEL_3D
}

// Stage 4C Cloudspire Ridge Switchback Mountain Trail & Ravine Stream
const CLOUDSPIRE_TRAIL_3D: { x: number; z: number; radius: number }[] = [
  { x: -64, z: -140, radius: 3.2 },
  { x: -48, z: -178, radius: 3.4 },
  { x: -28, z: -202, radius: 3.0 },
  { x: -16, z: -206, radius: 2.8 },
  { x: -2, z: -206, radius: 3.0 },
  { x: 14, z: -200, radius: 3.4 },
  { x: 26, z: -216, radius: 2.8 },
  { x: 34, z: -228, radius: 3.2 },
  { x: 16, z: -238, radius: 3.0 },
  { x: 0, z: -244, radius: 3.8 },
  { x: 0, z: -262, radius: 3.6 },
]

const CLOUDSPIRE_STREAM_3D: { x: number; z: number; halfWidth: number }[] = [
  { x: 14, z: -206, halfWidth: 4.5 },
  { x: 4, z: -218, halfWidth: 3.0 },
  { x: -16, z: -218, halfWidth: 3.2 },
  { x: -16, z: -206, halfWidth: 3.6 },
  { x: -16, z: -190, halfWidth: 3.0 },
  { x: -38, z: -188, halfWidth: 2.6 },
]

export function getCloudspireStreamWaypoints3D(): { x: number; z: number; halfWidth: number }[] {
  return CLOUDSPIRE_STREAM_3D
}

// Stage 4D Abyssal Wilds Primeval Trail Network
const ABYSSAL_TRAIL_3D: { x: number; z: number; radius: number }[] = [
  { x: -39.2, z: 116, radius: 3.4 },
  { x: -40, z: 148, radius: 3.2 },
  { x: -42, z: 178, radius: 3.8 },
  { x: -72, z: 202, radius: 3.8 },
  { x: -102, z: 224, radius: 4.0 },
  { x: -58, z: 238, radius: 4.2 },
  { x: -16, z: 226, radius: 3.8 },
  { x: 24, z: 242, radius: 3.8 },
  { x: -34, z: 264, radius: 4.5 },
]

function pointToSegmentDistSq(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): { distSq: number; t: number } {
  const vx = bx - ax
  const vz = bz - az
  const lenSq = vx * vx + vz * vz
  if (lenSq <= 1e-6) return { distSq: (px - ax) ** 2 + (pz - az) ** 2, t: 0 }
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq))
  const cx = ax + t * vx
  const cz = az + t * vz
  return { distSq: (px - cx) ** 2 + (pz - cz) ** 2, t }
}

/**
 * Signed distance to stream center & local stream half-width
 */
export function getStreamInfo3D(x: number, z: number): { dist: number; halfWidth: number } {
  let bestDistSq = Infinity
  let bestHalfW = 4.2
  for (let i = 0; i < STREAM_PTS_3D.length - 1; i++) {
    const a = STREAM_PTS_3D[i]
    const b = STREAM_PTS_3D[i + 1]
    const res = pointToSegmentDistSq(x, z, a.x, a.z, b.x, b.z)
    if (res.distSq < bestDistSq) {
      bestDistSq = res.distSq
      bestHalfW = a.halfWidth + (b.halfWidth - a.halfWidth) * res.t
    }
  }
  for (let i = 0; i < SHOWCASE_TRIBUTARY_3D.length - 1; i++) {
    const a = SHOWCASE_TRIBUTARY_3D[i]
    const b = SHOWCASE_TRIBUTARY_3D[i + 1]
    const res = pointToSegmentDistSq(x, z, a.x, a.z, b.x, b.z)
    if (res.distSq < bestDistSq) {
      bestDistSq = res.distSq
      bestHalfW = a.halfWidth + (b.halfWidth - a.halfWidth) * res.t
    }
  }
  for (let i = 0; i < DROWNED_OUTLET_3D.length - 1; i++) {
    const a = DROWNED_OUTLET_3D[i]
    const b = DROWNED_OUTLET_3D[i + 1]
    const res = pointToSegmentDistSq(x, z, a.x, a.z, b.x, b.z)
    if (res.distSq < bestDistSq) {
      bestDistSq = res.distSq
      bestHalfW = a.halfWidth + (b.halfWidth - a.halfWidth) * res.t
    }
  }
  for (let i = 0; i < SHADOW_STREAM_3D.length - 1; i++) {
    const a = SHADOW_STREAM_3D[i]
    const b = SHADOW_STREAM_3D[i + 1]
    const res = pointToSegmentDistSq(x, z, a.x, a.z, b.x, b.z)
    if (res.distSq < bestDistSq) {
      bestDistSq = res.distSq
      bestHalfW = a.halfWidth + (b.halfWidth - a.halfWidth) * res.t
    }
  }
  for (let i = 0; i < FORGOTTEN_CHANNEL_3D.length - 1; i++) {
    const a = FORGOTTEN_CHANNEL_3D[i]
    const b = FORGOTTEN_CHANNEL_3D[i + 1]
    const res = pointToSegmentDistSq(x, z, a.x, a.z, b.x, b.z)
    if (res.distSq < bestDistSq) {
      bestDistSq = res.distSq
      bestHalfW = a.halfWidth + (b.halfWidth - a.halfWidth) * res.t
    }
  }
  for (let i = 0; i < CLOUDSPIRE_STREAM_3D.length - 1; i++) {
    const a = CLOUDSPIRE_STREAM_3D[i]
    const b = CLOUDSPIRE_STREAM_3D[i + 1]
    const res = pointToSegmentDistSq(x, z, a.x, a.z, b.x, b.z)
    if (res.distSq < bestDistSq) {
      bestDistSq = res.distSq
      bestHalfW = a.halfWidth + (b.halfWidth - a.halfWidth) * res.t
    }
  }
  return { dist: Math.sqrt(bestDistSq), halfWidth: bestHalfW }
}

/**
 * Distance to nearest forest dirt trail
 */
export function getPathInfo3D(x: number, z: number): { dist: number; radius: number } {
  let bestDistSq = Infinity
  let bestR = 4.5
  for (const branch of PATH_BRANCHES_3D) {
    for (let i = 0; i < branch.length - 1; i++) {
      const a = branch[i]
      const b = branch[i + 1]
      const res = pointToSegmentDistSq(x, z, a.x, a.z, b.x, b.z)
      if (res.distSq < bestDistSq) {
        bestDistSq = res.distSq
        bestR = a.radius + (b.radius - a.radius) * res.t
      }
    }
  }
  for (let i = 0; i < SHOWCASE_TRAIL_3D.length - 1; i++) {
    const a = SHOWCASE_TRAIL_3D[i]
    const b = SHOWCASE_TRAIL_3D[i + 1]
    const res = pointToSegmentDistSq(x, z, a.x, a.z, b.x, b.z)
    if (res.distSq < bestDistSq) {
      bestDistSq = res.distSq
      bestR = a.radius + (b.radius - a.radius) * res.t
    }
  }
  for (let i = 0; i < SHADOW_THICKET_TRAIL_3D.length - 1; i++) {
    const a = SHADOW_THICKET_TRAIL_3D[i]
    const b = SHADOW_THICKET_TRAIL_3D[i + 1]
    const res = pointToSegmentDistSq(x, z, a.x, a.z, b.x, b.z)
    if (res.distSq < bestDistSq) {
      bestDistSq = res.distSq
      bestR = a.radius + (b.radius - a.radius) * res.t
    }
  }
  for (let i = 0; i < FORGOTTEN_RUINS_TRAIL_3D.length - 1; i++) {
    const a = FORGOTTEN_RUINS_TRAIL_3D[i]
    const b = FORGOTTEN_RUINS_TRAIL_3D[i + 1]
    const res = pointToSegmentDistSq(x, z, a.x, a.z, b.x, b.z)
    if (res.distSq < bestDistSq) {
      bestDistSq = res.distSq
      bestR = a.radius + (b.radius - a.radius) * res.t
    }
  }
  for (let i = 0; i < CLOUDSPIRE_TRAIL_3D.length - 1; i++) {
    const a = CLOUDSPIRE_TRAIL_3D[i]
    const b = CLOUDSPIRE_TRAIL_3D[i + 1]
    const res = pointToSegmentDistSq(x, z, a.x, a.z, b.x, b.z)
    if (res.distSq < bestDistSq) {
      bestDistSq = res.distSq
      bestR = a.radius + (b.radius - a.radius) * res.t
    }
  }
  for (let i = 0; i < ABYSSAL_TRAIL_3D.length - 1; i++) {
    const a = ABYSSAL_TRAIL_3D[i]
    const b = ABYSSAL_TRAIL_3D[i + 1]
    const res = pointToSegmentDistSq(x, z, a.x, a.z, b.x, b.z)
    if (res.distSq < bestDistSq) {
      bestDistSq = res.distSq
      bestR = a.radius + (b.radius - a.radius) * res.t
    }
  }
  return { dist: Math.sqrt(bestDistSq), radius: bestR }
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

/**
 * Shared baseline terrain elevation before river/cistern carving so water height
 * and terrain height stay 100% synchronized across every clearing and hillside.
 */
function getBaseLandHeight3D(x: number, z: number): number {
  const hill1 = Math.sin(x * 0.025) * Math.cos(z * 0.022) * 3.2
  const hill2 = Math.sin(x * 0.055 + 1.4) * Math.sin(z * 0.048 - 0.7) * 1.45
  const micro = Math.cos((x + z) * 0.13) * Math.sin((x - z) * 0.11) * 0.35
  let h = hill1 + hill2 + micro

  const edgeDist = Math.max(Math.abs(x), Math.abs(z))
  const rimLift = smoothstep(PLAYABLE_HALF_EXTENT_3D - 18, TERRAIN_SIZE_3D / 2, edgeDist) * 11.5
  h += rimLift

  const distCave = Math.hypot(x - (HIDDEN_CAVE_POS_3D.x - 10), z - HIDDEN_CAVE_POS_3D.z)
  h += (1 - smoothstep(4, 24, distCave)) * 5.2

  const levelZones = [
    { pos: CAMP_POS_3D, flatHeight: 1.8, innerR: 9, outerR: 22 },
    { pos: SUNKEN_GATE_POS_3D, flatHeight: 0.4, innerR: 11, outerR: 24 },
    { pos: AQUEDUCT_POS_3D, flatHeight: 4.5, innerR: 10, outerR: 20 },
    { pos: RESERVOIR_POS_3D, flatHeight: 0.9, innerR: 13, outerR: 28 },
    { pos: HIDDEN_CAVE_POS_3D, flatHeight: 1.5, innerR: 6, outerR: 14 },
    { pos: DROWNED_OVERLOOK_POS_3D, flatHeight: 3.8, innerR: 9.0, outerR: 28 },
    { pos: WATERFALL_CAVE_POS_3D, flatHeight: 1.4, innerR: 6.5, outerR: 15 },
    { pos: DROWNED_BRIDGE_POS_3D, flatHeight: 0.9, innerR: 6.0, outerR: 16 },
    { pos: FLOODED_SETTLEMENT_POS_3D, flatHeight: 0.4, innerR: 14.0, outerR: 32 },
    { pos: DROWNED_PANORAMA_POS_3D, flatHeight: 6.8, innerR: 8.5, outerR: 24 },
    { pos: SHADOW_THICKET_ENTRANCE_POS_3D, flatHeight: 2.2, innerR: 6.0, outerR: 15 },
    { pos: GIANT_ROOT_TUNNEL_POS_3D, flatHeight: 2.8, innerR: 6.5, outerR: 15 },
    { pos: AQUEDUCT_OVERLOOK_POS_3D, flatHeight: 4.8, innerR: 6.5, outerR: 15 },
    { pos: SHADOW_CAVE_POS_3D, flatHeight: 2.6, innerR: 6.5, outerR: 16 },
    { pos: GATEWAY_ANCIENTS_POS_3D, flatHeight: 1.4, innerR: 8.0, outerR: 18 },
    { pos: FORGOTTEN_STREETS_POS_3D, flatHeight: 1.1, innerR: 10.0, outerR: 20 },
    { pos: GUARDIANS_HALL_POS_3D, flatHeight: 2.2, innerR: 12.0, outerR: 24 },
    { pos: TEMPLE_CURRENTS_POS_3D, flatHeight: 1.5, innerR: 11.0, outerR: 22 },
    { pos: LOST_CITY_OVERLOOK_POS_3D, flatHeight: 7.2, innerR: 8.5, outerR: 24 },
    { pos: ASCENDING_WILDS_POS_3D, flatHeight: 7.0, innerR: 8.0, outerR: 20 },
    { pos: BRIDGE_OF_WINDS_POS_3D, flatHeight: 10.5, innerR: 13.5, outerR: 24 },
    { pos: SKYFALL_CASCADE_POS_3D, flatHeight: 10.2, innerR: 7.5, outerR: 18 },
    { pos: HOLLOW_PEAK_POS_3D, flatHeight: 13.0, innerR: 7.0, outerR: 24 },
    { pos: CELESTIAL_OBSERVATORY_POS_3D, flatHeight: 16.5, innerR: 11.5, outerR: 26 },
    { pos: CROWN_OF_CLOUDSPIRE_POS_3D, flatHeight: 19.2, innerR: 8.5, outerR: 20 },
    { pos: FORBIDDEN_THRESHOLD_POS_3D, flatHeight: 2.4, innerR: 9.0, outerR: 20 },
    { pos: ETERNAL_GROVE_POS_3D, flatHeight: 2.0, innerR: 10.5, outerR: 22 },
    { pos: HOLLOW_LABYRINTH_POS_3D, flatHeight: 2.1, innerR: 12.0, outerR: 24 },
    { pos: BLACKWATER_BASIN_POS_3D, flatHeight: 0.8, innerR: 14.0, outerR: 28 },
    { pos: MONOLITH_ECHOES_POS_3D, flatHeight: 3.6, innerR: 10.0, outerR: 22 },
    { pos: FORGOTTEN_CATACOMBS_POS_3D, flatHeight: 2.2, innerR: 9.5, outerR: 20 },
    { pos: LAST_SANCTUARY_POS_3D, flatHeight: 5.4, innerR: 13.0, outerR: 28 },
  ]

  // Mossy cliff hill rising behind Shadow Thicket Hidden Forest Cave
  const distShadowCaveCliff = Math.hypot(x - (SHADOW_CAVE_POS_3D.x + 7), z - (SHADOW_CAVE_POS_3D.z - 6))
  h += (1 - smoothstep(4, 20, distShadowCaveCliff)) * 6.4

  // Cloudspire Ridge northern mountain ascent (z < -165)
  if (z < -165) {
    h += smoothstep(-165, -265, z) * 16.5
  }

  // Skyfall Cascade Cliff Wall behind z = -215 near x = 14 (bounded in Z so northern trail to Observatory stays open)
  const skyCliffZ = Math.max(0, -215 - z)
  const skyCliffNorthFade = 1 - smoothstep(-224, -234, z)
  const skyCliffXMask = 1 - smoothstep(5, 13, Math.abs(x - 14))
  h += smoothstep(0, 8, skyCliffZ) * skyCliffNorthFade * skyCliffXMask * 11.5

  // Hollow Peak cliff mound rising behind cave at (34, -234)
  const distHollowCliff = Math.hypot(x - (HOLLOW_PEAK_POS_3D.x + 3), z - (HOLLOW_PEAK_POS_3D.z - 7))
  h += (1 - smoothstep(4, 18, distHollowCliff)) * 6.5

  // Eastern Waterfall Cliff Wall (steep rock wall behind x = 160 near z = 10, leaving clean plunge face)
  const cliffX = Math.max(0, x - 160)
  const cliffZMask = 1 - smoothstep(10, 26, Math.abs(z - 10))
  h += smoothstep(0, 10, cliffX) * cliffZMask * 13.5

  for (const zone of levelZones) {
    const d = Math.hypot(x - zone.pos.x, z - zone.pos.z)
    if (d < zone.outerR) {
      const w = 1 - smoothstep(zone.innerR, zone.outerR, d)
      h = h * (1 - w) + zone.flatHeight * w
    }
  }
  // Carve Flooded Settlement Lagoon bowl around (205, 78)
  const dFlooded = Math.hypot(x - FLOODED_SETTLEMENT_POS_3D.x, z - FLOODED_SETTLEMENT_POS_3D.z)
  if (dFlooded < 24.0) {
    h -= (1 - smoothstep(12.0, 24.0, dFlooded)) * 1.15
  }

  // Carve Whispering Ravine gorge beneath the Whispering Aqueduct (x: 34..72, z ≈ -55)
  const dRavine = pointToSegmentDistSq(x, z, 34, -48, 72, -62)
  const ravineDist = Math.sqrt(dRavine.distSq)
  if (ravineDist < 12.0) {
    h -= (1 - smoothstep(3.2, 12.0, ravineDist)) * 2.2
  }

  // Carve Cloudspire Mountain Ravine beneath Bridge of Winds (-16, -206) & Skyfall Plunge Pool (14, -206)
  const dCloudRavine = pointToSegmentDistSq(x, z, -18, -201, -14, -211)
  const cloudRavineDist = Math.sqrt(dCloudRavine.distSq)
  if (cloudRavineDist < 8.5) {
    h -= (1 - smoothstep(2.5, 8.5, cloudRavineDist)) * 3.4
  }
  const dSkyPool = Math.hypot(x - SKYFALL_CASCADE_POS_3D.x, z - SKYFALL_CASCADE_POS_3D.z)
  if (dSkyPool < 12.0) {
    h -= (1 - smoothstep(4.5, 12.0, dSkyPool)) * 1.45
  }

  // Carve Blackwater Basin dark lagoon bowl in The Abyssal Wilds
  const dBlackwater = Math.hypot(x - BLACKWATER_BASIN_POS_3D.x, z - BLACKWATER_BASIN_POS_3D.z)
  if (dBlackwater < 15.5) {
    h -= (1 - smoothstep(6.0, 15.5, dBlackwater)) * 1.45
  }

  return h
}

/**
 * Shared deterministic 3D terrain elevation (meters).
 * Guarantees identical geometry between Three.js Terrain mesh, Rapier Heightfield,
 * placed props, rivers, ruins, and player spawns.
 */
export function getTerrainHeight3D(x: number, z: number): number {
  let h = getBaseLandHeight3D(x, z)

  // Carve winding river stream bed smoothly (-2.15m below adjacent banks)
  const stream = getStreamInfo3D(x, z)
  if (stream.dist < stream.halfWidth * 2.1) {
    const carve = 1 - smoothstep(stream.halfWidth * 0.45, stream.halfWidth * 2.1, stream.dist)
    h -= carve * 2.15
  }

  // Carve subtle sunken cistern bowl inside Silent Reservoir center
  const dRes = Math.hypot(x - RESERVOIR_POS_3D.x, z - RESERVOIR_POS_3D.z)
  if (dRes < 9.5) {
    h -= (1 - smoothstep(4.5, 9.5, dRes)) * 1.45
  }

  // Carve deep emerald plunge pool at base of Drowned Valley Waterfall
  const dPool = Math.hypot(x - WATERFALL_BASIN_POS_3D.x, z - WATERFALL_BASIN_POS_3D.z)
  if (dPool < 14.5) {
    h -= (1 - smoothstep(5.5, 14.5, dPool)) * 2.85
  }

  // Carve Flooded Settlement Lagoon bowl around (205, 78)
  const dFlooded = Math.hypot(x - FLOODED_SETTLEMENT_POS_3D.x, z - FLOODED_SETTLEMENT_POS_3D.z)
  if (dFlooded < 24.0) {
    h -= (1 - smoothstep(12.0, 24.0, dFlooded)) * 1.15
  }

  // Carve Whispering Ravine gorge beneath the Whispering Aqueduct (x: 34..72, z ≈ -55)
  const dRavine = pointToSegmentDistSq(x, z, 34, -48, 72, -62)
  const ravineDist = Math.sqrt(dRavine.distSq)
  if (ravineDist < 12.0) {
    h -= (1 - smoothstep(3.2, 12.0, ravineDist)) * 2.2
  }

  // Carve Cloudspire Mountain Ravine beneath Bridge of Winds (-16, -206) & Skyfall Plunge Pool (14, -206)
  const dCloudRavine = pointToSegmentDistSq(x, z, -18, -201, -14, -211)
  const cloudRavineDist = Math.sqrt(dCloudRavine.distSq)
  if (cloudRavineDist < 8.5) {
    h -= (1 - smoothstep(2.5, 8.5, cloudRavineDist)) * 3.4
  }
  const dSkyPool = Math.hypot(x - SKYFALL_CASCADE_POS_3D.x, z - SKYFALL_CASCADE_POS_3D.z)
  if (dSkyPool < 12.0) {
    h -= (1 - smoothstep(4.5, 12.0, dSkyPool)) * 1.45
  }

  // Carve Blackwater Basin dark lagoon bowl in The Abyssal Wilds
  const dBlackwater = Math.hypot(x - BLACKWATER_BASIN_POS_3D.x, z - BLACKWATER_BASIN_POS_3D.z)
  if (dBlackwater < 15.5) {
    h -= (1 - smoothstep(6.0, 15.5, dBlackwater)) * 1.45
  }

  return h
}

export const WATER_LEVEL_BASE = -0.35

/**
 * Water surface height along stream (matches terrain baseline cleanly across all zones)
 */
export function getStreamWaterHeight3D(x: number, z: number): number {
  return getBaseLandHeight3D(x, z) - 0.72
}

/**
 * Computes unit surface normal & Euler pitch/roll angles at (x, z) so fallen logs,
 * rocks, and forest undergrowth conform naturally to hillside slopes.
 */
export function getTerrainSlopeTilt3D(x: number, z: number): {
  nx: number
  ny: number
  nz: number
  rotX: number
  rotZ: number
} {
  const eps = 0.65
  const hL = getTerrainHeight3D(x - eps, z)
  const hR = getTerrainHeight3D(x + eps, z)
  const hD = getTerrainHeight3D(x, z - eps)
  const hU = getTerrainHeight3D(x, z + eps)
  const dx = (hR - hL) / (2 * eps)
  const dz = (hU - hD) / (2 * eps)
  const len = Math.hypot(-dx, 1, -dz)
  const nx = -dx / len
  const ny = 1 / len
  const nz = -dz / len
  return {
    nx,
    ny,
    nz,
    rotX: Math.atan2(dz, 1),
    rotZ: -Math.atan2(dx, 1),
  }
}

/**
 * Computes terrain surface blend weights [trailWeight, riverWetness, slopeSteepness]
 * for shader PBR texture blending and vegetation exclusion.
 */
export function getTerrainSurfaceWeights(x: number, z: number): {
  trailWeight: number
  riverWetness: number
  slope: number
} {
  const path = getPathInfo3D(x, z)
  const trailWeight = 1 - smoothstep(path.radius * 0.35, path.radius * 1.15, path.dist)

  const stream = getStreamInfo3D(x, z)
  const riverWetness = 1 - smoothstep(stream.halfWidth * 0.7, stream.halfWidth * 1.85, stream.dist)

  // Finite-difference slope estimate
  const eps = 0.6
  const hx = getTerrainHeight3D(x + eps, z) - getTerrainHeight3D(x - eps, z)
  const hz = getTerrainHeight3D(x, z + eps) - getTerrainHeight3D(x, z - eps)
  const grad = Math.hypot(hx, hz) / (2 * eps)
  const slope = Math.min(1, grad / 0.85)

  return { trailWeight, riverWetness, slope }
}

export function isWaterAt3D(x: number, z: number): boolean {
  const s = getStreamInfo3D(x, z)
  return s.dist < s.halfWidth * 0.92
}

export function isNearKeyFeature3D(x: number, z: number, extraPadding = 1.2): boolean {
  if (Math.hypot(x - CAMP_POS_3D.x, z - CAMP_POS_3D.z) < 8.8 + extraPadding) return true
  for (const s of DISCOVERY_SITES_PHASE1) {
    const p3 = to3DCoords(s.worldPosition.x, s.worldPosition.y)
    if (Math.hypot(x - p3.x, z - p3.z) < 10.2 + extraPadding) return true
  }
  if (Math.hypot(x - HIDDEN_CAVE_POS_3D.x, z - HIDDEN_CAVE_POS_3D.z) < 7.5 + extraPadding) return true
  if (Math.hypot(x - DROWNED_OVERLOOK_POS_3D.x, z - DROWNED_OVERLOOK_POS_3D.z) < 8.5 + extraPadding) return true
  if (Math.hypot(x - WATERFALL_BASIN_POS_3D.x, z - WATERFALL_BASIN_POS_3D.z) < 12.0 + extraPadding) return true
  if (Math.hypot(x - WATERFALL_CAVE_POS_3D.x, z - WATERFALL_CAVE_POS_3D.z) < 7.5 + extraPadding) return true
  if (Math.hypot(x - DROWNED_BRIDGE_POS_3D.x, z - DROWNED_BRIDGE_POS_3D.z) < 7.0 + extraPadding) return true
  if (Math.hypot(x - FLOODED_SETTLEMENT_POS_3D.x, z - FLOODED_SETTLEMENT_POS_3D.z) < 16.0 + extraPadding) return true
  if (Math.hypot(x - DROWNED_PANORAMA_POS_3D.x, z - DROWNED_PANORAMA_POS_3D.z) < 8.5 + extraPadding) return true
  const path = getPathInfo3D(x, z)
  if (path.dist < path.radius * 0.95 + extraPadding) return true
  const stream = getStreamInfo3D(x, z)
  if (stream.dist < stream.halfWidth * 1.35 + extraPadding) return true
  return false
}

export function clampInsideWorldBounds3D(x: number, z: number): { x: number; z: number } {
  return {
    x: Math.max(-PLAYABLE_HALF_EXTENT_3D, Math.min(PLAYABLE_HALF_EXTENT_3D, x)),
    z: Math.max(-PLAYABLE_HALF_EXTENT_3D, Math.min(PLAYABLE_HALF_EXTENT_3D, z)),
  }
}

export { MAP_WIDTH, MAP_HEIGHT }
