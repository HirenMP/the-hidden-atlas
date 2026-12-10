import type RAPIER from '@dimforge/rapier3d-compat'
import {
  CAMP_POS_3D,
  clampInsideWorldBounds3D,
  getTerrainHeight3D,
  PLAYABLE_HALF_EXTENT_3D,
  TERRAIN_SIZE_3D,
} from './WorldCoords.ts'

export const TERRAIN_SEGMENTS = 240 // 240 x 240 grid => 2.5m cell resolution across 600m

export interface HeightfieldBuildResult {
  nrows: number
  ncols: number
  heights: Float32Array
  scale: [number, number, number]
}

/**
 * Builds column-major height array matching Rapier's HeightfieldCollider layout:
 * index = col * (nrows + 1) + row where col -> X and row -> Z.
 */
export function buildTerrainHeightfieldData(
  segments = TERRAIN_SEGMENTS,
  size = TERRAIN_SIZE_3D
): HeightfieldBuildResult {
  const nrows = segments
  const ncols = segments
  const heights = new Float32Array((nrows + 1) * (ncols + 1))

  for (let col = 0; col <= ncols; col++) {
    const x = (col / ncols - 0.5) * size
    for (let row = 0; row <= nrows; row++) {
      const z = (row / nrows - 0.5) * size
      heights[col * (nrows + 1) + row] = getTerrainHeight3D(x, z)
    }
  }

  return {
    nrows,
    ncols,
    heights,
    scale: [size, 1, size],
  }
}

let cachedRapierRef: typeof RAPIER | null = null
let cachedProbeBall: RAPIER.Ball | null = null
let cachedRay: RAPIER.Ray | null = null
const TMP_BALL_ORIGIN = { x: 0, y: 0, z: 0 }
const TMP_IDENTITY_ROT = { x: 0, y: 0, z: 0, w: 1 }
const TMP_DOWN_DIR = { x: 0, y: -1, z: 0 }

function ensureRapierProbes(rapierModule: typeof RAPIER) {
  if (cachedRapierRef !== rapierModule || !cachedProbeBall || !cachedRay) {
    cachedRapierRef = rapierModule
    cachedProbeBall = new rapierModule.Ball(0.24)
    cachedRay = new rapierModule.Ray({ x: 0, y: 0, z: 0 }, { x: 0, y: -1, z: 0 })
  }
}

/**
 * Multi-sample ground query using Rapier shape cast (avoids heightfield triangle seams)
 * with analytical terrain fallback if slightly near boundaries.
 */
export function detectGroundY(
  rapierWorld: RAPIER.World | null,
  rapierModule: typeof RAPIER | null,
  playerBodyHandle: number | null,
  x: number,
  y: number,
  z: number,
  maxDistance = 4.0
): { grounded: boolean; groundY: number; distance: number } {
  const analyticalY = getTerrainHeight3D(x, z)

  if (rapierWorld && rapierModule) {
    try {
      ensureRapierProbes(rapierModule)
      TMP_BALL_ORIGIN.x = x
      TMP_BALL_ORIGIN.y = y + 0.55
      TMP_BALL_ORIGIN.z = z
      const hit = rapierWorld.castShape(
        TMP_BALL_ORIGIN,
        TMP_IDENTITY_ROT,
        TMP_DOWN_DIR,
        cachedProbeBall!,
        0,
        maxDistance + 0.55,
        true,
        undefined,
        undefined,
        undefined,
        undefined,
        (collider) =>
          !collider.isSensor() &&
          (playerBodyHandle === null || collider.parent()?.handle !== playerBodyHandle)
      )

      if (hit) {
        const rawToi =
          (hit as { toi?: number; time_of_impact?: number }).toi ??
          (hit as { time_of_impact?: number }).time_of_impact
        if (typeof rawToi === 'number' && Number.isFinite(rawToi)) {
          const hitDistance = rawToi - 0.55 + 0.24
          const hitGroundY = TMP_BALL_ORIGIN.y - rawToi - 0.24
          return {
            grounded: hitDistance <= 0.18,
            groundY: hitGroundY,
            distance: hitDistance,
          }
        }
      }
    } catch {
      // Fallback to analytical height below
    }
  }

  const dist = y - analyticalY
  return {
    grounded: dist <= 0.16,
    groundY: analyticalY,
    distance: dist,
  }
}

/**
 * Performs Rapier raycast from camera pivot toward desired camera position
 * to pull the camera forward cleanly in front of boulders, ruins, or cliff walls.
 */
export function resolveCameraObstruction3D(
  rapierWorld: RAPIER.World | null,
  rapierModule: typeof RAPIER | null,
  playerBodyHandle: number | null,
  pivotX: number,
  pivotY: number,
  pivotZ: number,
  targetX: number,
  targetY: number,
  targetZ: number,
  minDistance = 2.4,
  isUnderground = false
): { x: number; y: number; z: number; obstructed: boolean } {
  const dx = targetX - pivotX
  const dy = targetY - pivotY
  const dz = targetZ - pivotZ
  const fullDist = Math.hypot(dx, dy, dz)

  if (fullDist < 0.01) {
    return { x: targetX, y: targetY, z: targetZ, obstructed: false }
  }

  let safeDist = fullDist
  let obstructed = false

  if (rapierWorld && rapierModule) {
    try {
      ensureRapierProbes(rapierModule)
      const ray = cachedRay!
      ray.origin.x = pivotX
      ray.origin.y = pivotY
      ray.origin.z = pivotZ
      ray.dir.x = dx / fullDist
      ray.dir.y = dy / fullDist
      ray.dir.z = dz / fullDist
      const hit = rapierWorld.castRay(
        ray,
        fullDist,
        true,
        undefined,
        undefined,
        undefined,
        undefined,
        (collider) =>
          !collider.isSensor() &&
          (playerBodyHandle === null || collider.parent()?.handle !== playerBodyHandle)
      )

      if (hit) {
        const hitDist =
          (hit as { toi?: number; timeOfImpact?: number }).toi ??
          (hit as { timeOfImpact?: number }).timeOfImpact ??
          fullDist
        if (hitDist < fullDist) {
          safeDist = Math.max(minDistance, hitDist - 0.55)
          obstructed = true
        }
      }
    } catch {
      // Ignore transient raycast error on disposal
    }
  }

  const ratio = safeDist / fullDist
  const rx = pivotX + dx * ratio
  const rz = pivotZ + dz * ratio
  if (isUnderground) {
    const ry = THREE_CLAMP(pivotY + dy * ratio, 0.75, 7.6)
    return { x: rx, y: ry, z: rz, obstructed }
  }
  const minFloorY = getTerrainHeight3D(rx, rz) + 1.15
  const ry = Math.max(minFloorY, pivotY + dy * ratio)

  return { x: rx, y: ry, z: rz, obstructed }
}

function THREE_CLAMP(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

/**
 * Checks whether player coordinates are outside playable terrain or trapped underground
 * and returns a clean recovery position at terrain height.
 */
export function getSafeRecoveryPosition3D(x: number, y: number, z: number): {
  needsRecovery: boolean
  x: number
  y: number
  z: number
} {
  const terrainY = getTerrainHeight3D(x, z)
  const outOfBounds = Math.abs(x) > PLAYABLE_HALF_EXTENT_3D + 2 || Math.abs(z) > PLAYABLE_HALF_EXTENT_3D + 2
  const fellBelowTerrain = y < terrainY - 4.0 || y < -12

  if (!outOfBounds && !fellBelowTerrain) {
    return { needsRecovery: false, x, y, z }
  }

  if (outOfBounds) {
    const clamped = clampInsideWorldBounds3D(x, z)
    return {
      needsRecovery: true,
      x: clamped.x,
      y: getTerrainHeight3D(clamped.x, clamped.z) + 0.5,
      z: clamped.z,
    }
  }

  // Fallback recovery to Camp clearing if trapped underground
  if (y < -12) {
    return {
      needsRecovery: true,
      x: CAMP_POS_3D.x + 2,
      y: getTerrainHeight3D(CAMP_POS_3D.x + 2, CAMP_POS_3D.z + 2) + 0.6,
      z: CAMP_POS_3D.z + 2,
    }
  }

  return {
    needsRecovery: true,
    x,
    y: terrainY + 0.6,
    z,
  }
}
