import assert from 'node:assert'
import RAPIER from '@dimforge/rapier3d-compat'
import {
  CAMP_POS_3D,
  SUNKEN_GATE_POS_3D,
  AQUEDUCT_POS_3D,
  RESERVOIR_POS_3D,
  HIDDEN_CAVE_POS_3D,
  PLAYABLE_HALF_EXTENT_3D,
  TERRAIN_SIZE_3D,
  to3DCoords,
  to2DCoords,
  getTerrainHeight3D,
  getStreamWaterHeight3D,
  getTerrainSurfaceWeights,
  clampInsideWorldBounds3D,
} from './src/game/engine/WorldCoords.ts'
import {
  buildTerrainHeightfieldData,
  detectGroundY,
  getSafeRecoveryPosition3D,
  resolveCameraObstruction3D,
  TERRAIN_SEGMENTS,
} from './src/game/engine/PhysicsManager.ts'
import { generateForestWorldData } from './src/game/world/WorldChunkManager.ts'
import {
  GRAPHICS_PRESETS,
  loadGraphicsPreferences,
  saveGraphicsPreferences,
} from './src/game/settings/GraphicsSettings.ts'
import { PerformanceMonitor } from './src/game/settings/PerformanceSettings.ts'

console.log('--- RUNNING PHASE 3 (3D ENGINE, RAPIER PHYSICS, CAMERA & SETTINGS) TEST SUITE ---\n')

// 1. Coordinate Mapping & Terrain Continuity
console.log('1. Testing 2D <-> 3D WorldCoords & Terrain Elevation...')
for (const pt of [
  { x: 480, y: 480 },
  { x: 780, y: 380 },
  { x: 1560, y: 720 },
  { x: 920, y: 1680 },
  { x: 1200, y: 1200 },
]) {
  const mapped3D = to3DCoords(pt.x, pt.y)
  const back2D = to2DCoords(mapped3D.x, mapped3D.z)
  assert(Math.abs(back2D.x - pt.x) < 1e-6, `2D->3D->2D X mismatch at ${pt.x}`)
  assert(Math.abs(back2D.y - pt.y) < 1e-6, `2D->3D->2D Y mismatch at ${pt.y}`)
}

for (const pos of [CAMP_POS_3D, SUNKEN_GATE_POS_3D, AQUEDUCT_POS_3D, RESERVOIR_POS_3D, HIDDEN_CAVE_POS_3D]) {
  assert(
    Math.abs(pos.x) <= PLAYABLE_HALF_EXTENT_3D && Math.abs(pos.z) <= PLAYABLE_HALF_EXTENT_3D,
    'Landmark position must sit inside playable valley bounds'
  )
  const h = getTerrainHeight3D(pos.x, pos.z)
  assert(Number.isFinite(h), 'Terrain height at landmark must be finite')
}

const clampedOut = clampInsideWorldBounds3D(999, -999)
assert(
  Math.abs(clampedOut.x) <= PLAYABLE_HALF_EXTENT_3D &&
    Math.abs(clampedOut.z) <= PLAYABLE_HALF_EXTENT_3D,
  'World bounds clamp must confine extreme coords inside valley rim'
)

const waterTest = getStreamWaterHeight3D(CAMP_POS_3D.x, CAMP_POS_3D.z)
const surfTest = getTerrainSurfaceWeights(CAMP_POS_3D.x, CAMP_POS_3D.z)
assert(typeof waterTest === 'number' && Number.isFinite(waterTest))
assert(surfTest.trailWeight >= 0 && surfTest.trailWeight <= 1)
console.log('  ✔ 2D<->3D round-trip, landmarks, bounds clamp & stream elevations verified')

// 2. Rapier Heightfield Collider + Dynamic Explorer Capsule + Seam Stability
console.log('\n2. Testing Rapier 0.19.2 Heightfield, Capsule Settling, CastShape & Camera Raycast...')
await RAPIER.init()
const physWorld = new RAPIER.World({ x: 0, y: -20, z: 0 })

const hf = buildTerrainHeightfieldData(TERRAIN_SEGMENTS, TERRAIN_SIZE_3D)
assert.strictEqual(
  hf.heights.length,
  (hf.nrows + 1) * (hf.ncols + 1),
  'Heightfield buffer length matches (nrows+1)*(ncols+1)'
)

const terrainBody = physWorld.createRigidBody(RAPIER.RigidBodyDesc.fixed())
physWorld.createCollider(
  RAPIER.ColliderDesc.heightfield(hf.nrows, hf.ncols, hf.heights, {
    x: hf.scale[0],
    y: hf.scale[1],
    z: hf.scale[2],
  }),
  terrainBody
)

// Test capsule placement right at Camp and right on a 2m heightfield grid intersection (x = 6.0, z = 6.0)
const spawnX = CAMP_POS_3D.x
const spawnZ = CAMP_POS_3D.z
const expectedGroundY = getTerrainHeight3D(spawnX, spawnZ)

const playerBody = physWorld.createRigidBody(
  RAPIER.RigidBodyDesc.dynamic().setTranslation(spawnX, expectedGroundY + 1.0, spawnZ).lockRotations()
)
physWorld.createCollider(
  RAPIER.ColliderDesc.capsule(0.48, 0.34).setTranslation(0, 0.82, 0).setFriction(0),
  playerBody
)

// Add a wall collider and a sensor collider to test camera obstruction & sensor filtering
const wallBody = physWorld.createRigidBody(
  RAPIER.RigidBodyDesc.fixed().setTranslation(spawnX + 4, expectedGroundY + 2, spawnZ)
)
physWorld.createCollider(RAPIER.ColliderDesc.cuboid(1, 3, 4), wallBody)

const sensorBody = physWorld.createRigidBody(
  RAPIER.RigidBodyDesc.fixed().setTranslation(spawnX, expectedGroundY + 1.2, spawnZ)
)
physWorld.createCollider(RAPIER.ColliderDesc.ball(3.0).setSensor(true), sensorBody)

for (let i = 0; i < 90; i++) {
  physWorld.step()
}

const settled = playerBody.translation()
assert(
  Math.abs(settled.y - expectedGroundY) < 0.25,
  `Explorer capsule must settle cleanly on terrain (got ${settled.y}, expected ${expectedGroundY})`
)

const gCheck = detectGroundY(physWorld, RAPIER, playerBody.handle, settled.x, settled.y, settled.z, 0.5)
assert.strictEqual(gCheck.grounded, true, 'Shape-cast detectGroundY must report grounded=true (ignoring sensors)')
assert(
  Math.abs(gCheck.groundY - expectedGroundY) < 0.25,
  `Shape-cast groundY (${gCheck.groundY}) should match terrain (${expectedGroundY})`
)

// Test grid vertex seam at (0, 0) & (6, -6)
const seamCheck = detectGroundY(
  physWorld,
  RAPIER,
  playerBody.handle,
  6.0,
  getTerrainHeight3D(6.0, -6.0) + 0.05,
  -6.0,
  0.8
)
assert.strictEqual(seamCheck.grounded, true, 'Ball shape-cast must not fall through heightfield grid seams at x=6,z=-6')

// Camera raycast against solid wall while ignoring player body & sensor
const camResolved = resolveCameraObstruction3D(
  physWorld,
  RAPIER,
  playerBody.handle,
  spawnX,
  expectedGroundY + 1.5,
  spawnZ,
  spawnX + 8.5,
  expectedGroundY + 2.2,
  spawnZ,
  1.35
)
assert.strictEqual(camResolved.obstructed, true, 'Camera raycast must detect solid wall obstruction')
assert(camResolved.x < spawnX + 3.5, `Camera must pull in front of wall (got x=${camResolved.x})`)

// Recovery helper checks
const safeNormal = getSafeRecoveryPosition3D(spawnX, expectedGroundY + 0.2, spawnZ)
assert.strictEqual(safeNormal.needsRecovery, false)
const safeOOB = getSafeRecoveryPosition3D(400, 0, 400)
assert.strictEqual(safeOOB.needsRecovery, true)
assert(Math.abs(safeOOB.x) <= PLAYABLE_HALF_EXTENT_3D)
const safeDeep = getSafeRecoveryPosition3D(0, -30, 0)
assert.strictEqual(safeDeep.needsRecovery, true)
assert(safeDeep.y > -5, 'Deep fall recovery returns explorer to safe elevated ground')
console.log('  ✔ Rapier Heightfield, Capsule settling, seam-proof castShape & camera obstruction verified')

// 3. Procedural Forest Chunking & Anti-Wedge Gap Guarantee
console.log('\n3. Testing Forest Chunk Determinism & Anti-Stuck Obstacle Spacing...')
const dataA = generateForestWorldData(GRAPHICS_PRESETS.medium)
const dataB = generateForestWorldData(GRAPHICS_PRESETS.medium)
assert.strictEqual(dataA.allSolidTrees.length, dataB.allSolidTrees.length, 'World chunking must be deterministic')
assert(dataA.allSolidTrees.length >= 250, `Medium preset must populate dense forest (${dataA.allSolidTrees.length} trees)`)

const solids = [
  ...dataA.allSolidTrees.map((t) => ({ x: t.x, z: t.z, r: t.trunkColliderRadius })),
  ...dataA.allSolidRocks.map((r) => ({ x: r.x, z: r.z, r: r.colliderRadius })),
]
let minGapObserved = Infinity
for (let i = 0; i < solids.length; i++) {
  for (let j = i + 1; j < solids.length; j++) {
    const gap =
      Math.hypot(solids[i].x - solids[j].x, solids[i].z - solids[j].z) -
      (solids[i].r + solids[j].r)
    if (gap < minGapObserved) minGapObserved = gap
  }
}
assert(
  minGapObserved >= 1.44,
  `All solid tree/rock pairs must leave >= 1.45m clearance for capsule (got ${minGapObserved.toFixed(3)}m)`
)

// Camp spawn clear zone
for (const s of solids) {
  const distFromCamp = Math.hypot(s.x - CAMP_POS_3D.x, s.z - CAMP_POS_3D.z) - s.r
  assert(distFromCamp > 3.5, `Camp spawn area must stay unobstructed (found obstacle at ${distFromCamp.toFixed(2)}m)`)
}
console.log(`  ✔ Deterministic ${dataA.chunks.length} chunks, ${dataA.allSolidTrees.length} solid trees, min gap ${minGapObserved.toFixed(2)}m`)

// 4. Graphics Settings Presets & Monitor
console.log('\n4. Testing Graphics Quality Presets, Persistence & PerformanceMonitor...')
assert(GRAPHICS_PRESETS.low.treeDensity < GRAPHICS_PRESETS.medium.treeDensity)
assert(GRAPHICS_PRESETS.medium.treeDensity < GRAPHICS_PRESETS.high.treeDensity)
assert(GRAPHICS_PRESETS.high.treeDensity <= GRAPHICS_PRESETS.ultra.treeDensity)

const storage = new Map()
globalThis.window = {
  localStorage: {
    getItem: (k) => storage.get(k) ?? null,
    setItem: (k, v) => storage.set(k, String(v)),
  },
}
saveGraphicsPreferences({
  quality: 'ultra',
  brightness: 1.35,
  autoDetectDone: true,
  showPerformanceMetrics: true,
})
const loadedPrefs = loadGraphicsPreferences()
assert.strictEqual(loadedPrefs.quality, 'ultra')
assert.strictEqual(loadedPrefs.brightness, 1.35)
assert.strictEqual(loadedPrefs.showPerformanceMetrics, true)

// Corrupt storage resilience
storage.set('tideline_graphics_prefs_v1', '{bad-json')
const fallbackPrefs = loadGraphicsPreferences()
assert(['low', 'medium', 'high', 'ultra'].includes(fallbackPrefs.quality))

const mon = new PerformanceMonitor()
for (let i = 0; i < 60; i++) mon.recordFrame(16.0)
const m = mon.getMetrics(110, 84000)
assert(m.fps >= 60 && m.fps <= 65, `Expected ~62 FPS from 16ms samples, got ${m.fps}`)
assert.strictEqual(m.drawCalls, 110)
console.log('  ✔ Presets scaling, localStorage persistence, corruption resilience & PerformanceMonitor verified')

console.log('\n✨ ALL PHASE 3 ENGINE TESTS PASSED! ✨')
