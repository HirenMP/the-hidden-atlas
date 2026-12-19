// Canonical cartography (overnight Stage 3). The six regions in worldRegions.ts are canonical. Every
// conversion goes through WorldCoords/thresholdWorld, and every place the UI names a region must agree
// with the region at the mission's played position. No coordinate here is new: each comes from game data.
import assert from 'node:assert/strict'
import { to2DCoords, to3DCoords, WORLD_SCALE_2D_TO_3D, MAP_HALF_2D, LAST_SANCTUARY_POS_3D, FORBIDDEN_THRESHOLD_POS_3D } from './src/game/engine/WorldCoords.ts'
import { DISCOVERY_SITES_PHASE1, MAP_WIDTH, MAP_HEIGHT } from './src/game/engine/forestMap.ts'
import { WORLD_REGIONS_PHASE6, getRegionAt3D } from './src/game/world/worldRegions.ts'
import { FOREST_SITES } from './src/game/forestData.ts'
import { toThresholdMap, fromThresholdMap, THRESHOLD_STATIONS } from './src/game/threshold/thresholdWorld.ts'
import { locations } from './src/data/locations.ts'

const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps

// 1. Conversions round-trip.
assert.equal(MAP_WIDTH, MAP_HEIGHT)
assert.equal(MAP_HALF_2D, MAP_WIDTH / 2)
for (const [x, y] of [[0, 0], [MAP_HALF_2D, MAP_HALF_2D], [MAP_WIDTH, MAP_HEIGHT], [780, 380], [1560, 720], [920, 1680]]) {
  const p = to3DCoords(x, y)
  const back = to2DCoords(p.x, p.z)
  assert.ok(near(back.x, x, 1e-6) && near(back.y, y, 1e-6), `2D→3D→2D (${x}, ${y})`)
}
assert.deepEqual(to3DCoords(MAP_HALF_2D, MAP_HALF_2D), { x: 0, z: 0 })
assert.ok(near(to3DCoords(MAP_HALF_2D + 100, MAP_HALF_2D).x, 100 * WORLD_SCALE_2D_TO_3D))
for (const { position } of Object.values(THRESHOLD_STATIONS)) {
  const local = toThresholdMap(position.x, position.z)
  const back = fromThresholdMap(local.x, local.y)
  // The local map rounds to whole pixels: one pixel is 1/LOCAL_SCALE of a metre.
  assert.ok(Math.abs(back.x - position.x) <= 0.5 && Math.abs(back.z - position.z) <= 0.5, 'local map round-trip')
}

// 2. Exactly the six canonical regions, with centres inside their own bounds.
assert.deepEqual(WORLD_REGIONS_PHASE6.map(({ name }) => name), [
  'The Verdant Woods', 'The Shadow Thicket', 'The Forgotten Ruins', 'The Drowned Valley', 'The Abyssal Wilds', 'The Cloudspire Ridge',
])
for (const region of WORLD_REGIONS_PHASE6) {
  assert.equal(getRegionAt3D(region.center3D.x, region.center3D.z).id, region.id, `${region.name} centre`)
}

// 3. The region the UI names for a mission (forestData regionName, shown by the Atlas survey, dossier and
// briefing) is the canonical region at the place the mission is played.
const played = {
  1: DISCOVERY_SITES_PHASE1.find(({ id }) => id === 'site_sunken_gate').worldPosition,
  2: DISCOVERY_SITES_PHASE1.find(({ id }) => id === 'site_whispering_aqueduct').worldPosition,
  3: DISCOVERY_SITES_PHASE1.find(({ id }) => id === 'site_silent_reservoir').worldPosition,
}
const regionAt2D = ({ x, y }) => { const p = to3DCoords(x, y); return getRegionAt3D(p.x, p.z).name }
for (const site of FOREST_SITES) {
  const location = locations.find(({ id }) => id === site.locationId)
  assert.ok(location, `${site.id} names a real location`)
  const canonical = played[site.locationId]
    ? regionAt2D(played[site.locationId])
    : site.locationId === 4 ? getRegionAt3D(FORBIDDEN_THRESHOLD_POS_3D.x, FORBIDDEN_THRESHOLD_POS_3D.z).name : null
  assert.ok(canonical, `location ${site.locationId} has a played position`)
  assert.equal(site.regionName, canonical, `${location.name}: displayed region matches the played region`)
}
// The final chapter is played at the Last Sanctuary, in the Abyssal Wilds, like the Threshold route.
assert.equal(getRegionAt3D(LAST_SANCTUARY_POS_3D.x, LAST_SANCTUARY_POS_3D.z).name, 'The Abyssal Wilds')

// 4. The 2D world names regions through the same lookup (regression: it used four legacy 1600-unit
// quadrants of a 3200-unit sheet, so the Aqueduct read as the Verdant Woods in 2D only).
assert.equal(regionAt2D(played[2]), 'The Shadow Thicket')
const reachable2D = new Set()
for (let x = 0; x <= MAP_WIDTH; x += 40) for (let y = 0; y <= MAP_HEIGHT; y += 40) reachable2D.add(regionAt2D({ x, y }))
// The 2D sheet spans ±168 m; getRegionAt3D's ±9.5 m boundary wave reaches the Ridge and the Wilds at its
// edges. The four regions inside the sheet must all be nameable.
for (const name of ['The Verdant Woods', 'The Shadow Thicket', 'The Forgotten Ruins', 'The Drowned Valley']) {
  assert.ok(reachable2D.has(name), `${name} is reachable on the 2D sheet`)
}
console.log(`PASS cartography: round-trips, six canonical regions, mission regions agree with played positions, 2D names ${[...reachable2D].length} canonical regions`)
