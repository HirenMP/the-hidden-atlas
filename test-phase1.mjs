import assert from 'node:assert'
import { resolveMovement } from './src/game/engine/collision.ts'
import { Camera2D } from './src/game/engine/camera.ts'
import {
  DISCOVERY_SITES_PHASE1,
  CAMP_SITE,
  MAP_WIDTH,
  MAP_HEIGHT,
  generateForestObstacles,
} from './src/game/engine/forestMap.ts'
import { simulateWater } from './src/game/puzzleLogic.ts'
import { puzzleLevels } from './src/game/puzzleLevels.ts'

console.log('--- RUNNING PHASE 1 TEST SUITE ---\n')

// 1. Collision Engine Tests
console.log('1. Testing Collision Physics & Sliding...')
const playerRadius = 14
const treeCircle = { x: 200, y: 200, radius: 10 }
const tentRect = { x: 445, y: 452, width: 70, height: 55 }

// Free movement
const freeMove = resolveMovement(
  { x: 100, y: 100 },
  { x: 10, y: 5 },
  playerRadius,
  [treeCircle],
  [tentRect],
  MAP_WIDTH,
  MAP_HEIGHT
)
assert.strictEqual(freeMove.x, 110)
assert.strictEqual(freeMove.y, 105)
console.log('  ✔ Free movement without obstacle confirmed')

// Direct horizontal collision into tree
const blockedX = resolveMovement(
  { x: 175, y: 200 },
  { x: 10, y: 0 },
  playerRadius,
  [treeCircle],
  [],
  MAP_WIDTH,
  MAP_HEIGHT
)
// Should revert X movement because 185 is within (10 + 14 = 24) of 200
assert.strictEqual(blockedX.x, 175)
console.log('  ✔ Direct collision blocks movement towards obstacle')

// Sliding collision: moving diagonally into tree should slide in Y
const slideMove = resolveMovement(
  { x: 175, y: 200 },
  { x: 10, y: 8 },
  playerRadius,
  [treeCircle],
  [],
  MAP_WIDTH,
  MAP_HEIGHT
)
assert.strictEqual(slideMove.x, 175, 'X movement blocked')
assert.strictEqual(slideMove.y, 208, 'Y movement preserved (smooth sliding)')
console.log('  ✔ Sliding physics verified (slides along free axis)')

// World boundary containment
const boundaryMove = resolveMovement(
  { x: 20, y: 20 },
  { x: -50, y: -50 },
  playerRadius,
  [],
  [],
  MAP_WIDTH,
  MAP_HEIGHT
)
assert(boundaryMove.x >= playerRadius, 'Kept within left boundary')
assert(boundaryMove.y >= playerRadius, 'Kept within top boundary')
console.log('  ✔ World boundary limits verified')

// 2. Camera Tracking Tests
console.log('\n2. Testing Camera2D Follow & Viewport Clamping...')
const camera = new Camera2D(MAP_WIDTH, MAP_HEIGHT)
camera.resize(800, 600)

// Near top-left: camera clamped to (0,0)
camera.follow({ x: 100, y: 100 }, true)
assert.strictEqual(camera.x, 0)
assert.strictEqual(camera.y, 0)
console.log('  ✔ Camera clamped at origin')

// Middle of world: camera centers target
camera.follow({ x: 1200, y: 1200 }, true)
assert.strictEqual(camera.x, 1200 - 400)
assert.strictEqual(camera.y, 1200 - 300)
console.log('  ✔ Camera smoothly centers target in open world')

// World-to-screen transforms
const worldPoint = { x: 1250, y: 1230 }
const screenPoint = camera.worldToScreen(worldPoint)
assert.strictEqual(screenPoint.x, 1250 - 800)
assert.strictEqual(screenPoint.y, 1230 - 900)
const revertedWorld = camera.screenToWorld(screenPoint)
assert.strictEqual(revertedWorld.x, worldPoint.x)
assert.strictEqual(revertedWorld.y, worldPoint.y)
console.log('  ✔ World-to-screen and Screen-to-world transforms verified')

// 3. Proximity & Discovery Engine Tests
console.log('\n3. Testing Proximity & Discovery Detection...')
const site1 = DISCOVERY_SITES_PHASE1[0] // The Sunken Water Gate at (780, 380)

// At Camp (480, 480): Outside discovery radius
const distFromCamp = Math.hypot(CAMP_SITE.x - site1.worldPosition.x, CAMP_SITE.y - site1.worldPosition.y)
assert(distFromCamp > site1.discoveryRadius, `Distance ${distFromCamp} should be outside ${site1.discoveryRadius}`)
console.log(`  ✔ Starting camp is outside discovery range (${Math.round(distFromCamp)}px > ${site1.discoveryRadius}px)`)

// Near site (750, 390): Within discovery radius (140px)
const distNear = Math.hypot(750 - site1.worldPosition.x, 390 - site1.worldPosition.y)
assert(distNear <= site1.discoveryRadius, 'Should be within discovery radius')
console.log(`  ✔ Approaching site enters discovery range (${Math.round(distNear)}px <= ${site1.discoveryRadius}px)`)

// Within interaction radius (75px)
assert(distNear <= site1.interactionRadius, 'Should enable interaction prompt')
console.log(`  ✔ Within interaction range (${Math.round(distNear)}px <= ${site1.interactionRadius}px) -> [E] Investigate active`)

// 4. Map Obstacles Generation
console.log('\n4. Testing Map Obstacle Distribution...')
const { trees, rocks, spores } = generateForestObstacles()
assert(trees.length > 200, 'Dense forest contains 200+ trees')
assert(rocks.length > 50, 'Forest contains 50+ rocks')
assert(spores.length > 40, 'Forest contains ambient bioluminescent spores')
console.log(`  ✔ Generated ${trees.length} trees, ${rocks.length} rocks, and ${spores.length} spores`)

// Verify campsite is clear of tree obstacles
let treeInCamp = false
for (const t of trees) {
  if (Math.hypot(t.x - CAMP_SITE.x, t.y - CAMP_SITE.y) < 70) {
    treeInCamp = true
    break
  }
}
assert(!treeInCamp, 'Campsite clearing has no overlapping trees')
console.log('  ✔ Campsite clearing is obstacle-free')

// 5. Water Puzzle Integration Test
console.log('\n5. Testing Preserved Ancient Water Puzzle...')
const level1 = puzzleLevels[0]
assert.strictEqual(level1.id, 'sunken-gate')
// Rotate movable tiles to form solution for Level 1:
// (2,0) Source -> (2,1) Corner -> (3,1) Corner -> (3,2) Straight -> (3,3) Straight -> (3,4) Corner -> (2,4) Straight -> (1,4) Destination
const solvedTiles = level1.tiles.map((cell) => {
  const t = { ...cell.tile }
  if (t.id === 'sg21') t.rotation = 2 // Corner south-east
  if (t.id === 'sg31') t.rotation = 0 // Corner north-east
  if (t.id === 'sg32') t.rotation = 1 // Straight east-west
  if (t.id === 'sg33') t.rotation = 1 // Straight east-west
  if (t.id === 'sg34') t.rotation = 3 // Corner north-west
  if (t.id === 'sg24') t.rotation = 0 // Straight north-south
  return { ...cell, tile: t }
})

const puzzleResult = simulateWater({ ...level1, tiles: solvedTiles })
assert.strictEqual(puzzleResult.success, true, 'Water flows from source to destination')
assert.strictEqual(puzzleResult.reachedDestination, true)
console.log('  ✔ Ancient Water restoration simulation solved successfully!')

console.log('\n🎉 ALL PHASE 1 INTEGRATION TESTS PASSED!')
