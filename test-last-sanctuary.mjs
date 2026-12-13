import assert from 'node:assert/strict'
import { getTileConnections, simulateWater } from './src/game/puzzleLogic.ts'
import { SAVE_KEY, readGameSave } from './src/game/save/saveManager.ts'
import {
  applySanctuaryProgress, completeSanctuary, completeThreshold, getCampaignLockReason, restoreCampaignProgress,
} from './src/game/story/campaignProgress.ts'
import {
  ALLOCATIONS_ID, CLOSING_ORDER_ID, FINAL_LOCATION_ID, RETURN_ID, SANCTUARY_QUEST, SANCTUARY_REWARD,
  SERVICE_FEED, sanitizeSanctuaryProgress, sanitizeServiceRotations, serviceFeedSolved, verifyCrossingReturns,
} from './src/game/sanctuary/sanctuaryProgress.ts'
import { getInteriorStation, interiorBlocks, INTERIOR_STATIONS, interiorSpawn } from './src/game/sanctuary/sanctuaryLayout.ts'

const solution = { sc30: 1, sc31: 1, sc32: 3, sc22: 0, sc12: 1, sc13: 1, sc14: 3, sc21: 0 }
const sentinel = { ps01: 2, ps11: 0, ps21: 0, ps22: 1, ps23: 2, ps33: 0, ps43: 0 }
const board = structuredClone(SERVICE_FEED)
const movable = board.tiles.filter(({ tile }) => !tile.fixed)
assert.equal(board.rows, 5)
assert.equal(board.cols, 5)
assert.equal(board.tiles.filter(({ tile }) => tile.kind === 'empty' && tile.fixed).length, 15)
assert.deepEqual(getTileConnections(board.tiles[20].tile), ['north'])
assert.deepEqual(getTileConnections(board.tiles[4].tile), ['south'])
assert.equal(simulateWater(board).success, false)
assert.ok(serviceFeedSolved(solution))
assert.equal(serviceFeedSolved({ ...solution, sc12: 2 }), false)
assert.deepEqual(sanitizeServiceRotations({ ...solution, sc40: 1, sc04: 0, sc00: 3, sc33: 5 }), solution)
function count(i) {
  if (i === movable.length) return Number(simulateWater(board).success)
  let wins = 0
  for (let rotation = 0; rotation < 4; rotation++) {
    movable[i].tile.rotation = rotation
    wins += count(i + 1)
  }
  return wins
}
assert.equal(movable.length, 8)
assert.equal(count(0), 32)
console.log('PASS unchanged solver confirms 32 of 65,536 Service Feed layouts, invalid start and fixed ports')

assert.equal(verifyCrossingReturns(['Wave', 'Root', 'Steps']), true)
assert.equal(verifyCrossingReturns(['Root', 'Wave', 'Steps']), false)
assert.equal(verifyCrossingReturns(['Wave', 'Root', 'Root']), false)
assert.equal(verifyCrossingReturns(['Wave', 'Root']), false)
assert.equal(verifyCrossingReturns(['Wave', 'Root', 'Steps', 'Steps']), false)
const empty = sanitizeSanctuaryProgress()
const slabsClosed = interiorBlocks('sanctuary', false)
const slabsOpen = interiorBlocks('sanctuary', true)
assert.equal(slabsClosed.length, slabsOpen.length + 1)
assert.ok(slabsClosed.some(({ material, x }) => material === 'bronze' && x === 0))
assert.equal(slabsOpen.some(({ material }) => material === 'bronze'), false)
assert.equal(getInteriorStation('sanctuary', empty, 0, -13.6), null)
assert.deepEqual(interiorSpawn({ ...empty, checkpoint: 'gate' }), INTERIOR_STATIONS.gate)
console.log('PASS ward-seal matching and shared closed/open floor plan')

let raw
globalThis.window = { localStorage: { getItem: (key) => key === SAVE_KEY ? raw : null } }
const sites = ['site_sunken_gate', 'site_whispering_aqueduct', 'site_silent_reservoir']
for (const version of [1, 2, 3, 4]) {
  const legacy = {
    version, timestamp: 1, player: { x: 500, y: 700, stamina: 100, xp: 1550, level: 6,
      relics: ['Verdant Sluice Talisman', 'Prism of Still Waters', 'Core of the Deep Cistern'] },
    quests: { activeQuestId: null, states: {}, completedQuestIds: sites },
    discoveredSiteIds: sites, unlockedLocationIds: [1, 2, 3, 4, 5, 6],
  }
  raw = JSON.stringify(legacy)
  const old = readGameSave()
  assert.equal(old.status, 'loaded')
  const restored = restoreCampaignProgress(old.save)
  assert.ok(getCampaignLockReason(5, restored.story))
  assert.ok(getCampaignLockReason(FINAL_LOCATION_ID, restored.story))
  const ready = { ...restored.threshold, entered: true, rootFeed: true, emergencySpill: true }
  const threshold = completeThreshold(restored.story, restored.quests, { ...legacy.player, completedSiteIds: sites }, ready, sentinel)
  assert.equal(threshold.story.currentChapterId, 'chapter_5')
  assert.equal(threshold.quests.find(({ id }) => id === SANCTUARY_QUEST).state, 'available')
  const started = { ...empty, entered: true, room: 'annex' }
  const startedStory = applySanctuaryProgress(threshold.story, started)
  assert.equal(startedStory.chapters.chapter_5, 'in_progress')
  assert.equal(completeSanctuary(startedStory, threshold.quests, threshold.player, started, solution), null)
  const proof = { ...started, room: 'sanctuary', checkpoint: 'console', allocations: true, crossingReturn: true }
  assert.equal(completeSanctuary(startedStory, threshold.quests, threshold.player, proof, {}), null)
  const win = completeSanctuary(startedStory, threshold.quests, threshold.player, proof, solution)
  assert.equal(getInteriorStation('sanctuary', proof, -4.2, -3.45), null)
  assert.equal(sanitizeSanctuaryProgress({ ...proof, floodMarks: true }).floodMarks, false)
  assert.equal(getInteriorStation('sanctuary', win.progress, -4.2, -3.45), 'tablet')
  assert.equal(win.player.xp, 2550)
  assert.equal(win.player.level, 9)
  assert.equal(win.player.relics.filter((id) => id === SANCTUARY_REWARD.relicName).length, 1)
  assert.equal(win.story.chapters.chapter_4, 'completed')
  assert.equal(win.story.chapters.chapter_5, 'completed')
  assert.equal(win.story.chapters.final_chapter, 'available')
  assert.equal(getCampaignLockReason(FINAL_LOCATION_ID, win.story), null)
  assert.equal(completeSanctuary(win.story, win.quests, win.player, win.progress, solution), null)

  const snapshot = {
    ...legacy, player: win.player, story: { ...win.story, currentChapterId: 'invalid' }, threshold: threshold.progress,
    quests: { ...legacy.quests, completedQuestIds: win.player.completedSiteIds },
    sanctuary: win.progress,
  }
  raw = JSON.stringify(snapshot)
  const loaded = readGameSave()
  assert.equal(loaded.status, 'loaded')
  const campaign = restoreCampaignProgress(loaded.save)
  assert.equal(campaign.story.currentChapterId, 'final_chapter')
  assert.deepEqual(campaign.sanctuary, win.progress)
  assert.equal(campaign.quests.find(({ id }) => id === SANCTUARY_QUEST).state, 'completed')
  for (const id of [ALLOCATIONS_ID, RETURN_ID, CLOSING_ORDER_ID]) {
    assert.equal(campaign.story.unlockedCodexIds.filter((item) => id === item).length, 1)
  }
  for (const invalid of [
    { ...snapshot, sanctuary: { ...win.progress, rotations: {} } },
    { ...snapshot, sanctuary: { ...win.progress, allocations: false } },
    { ...snapshot, sanctuary: { ...win.progress, version: 99 } },
    { ...snapshot, threshold: undefined },
  ]) {
    raw = JSON.stringify(invalid)
    const bytes = raw
    assert.equal(readGameSave().status, 'invalid')
    assert.equal(raw, bytes)
  }
  assert.equal(sanitizeSanctuaryProgress({ ...proof, rotations: solution }).checkpoint, 'console')
  assert.equal(sanitizeSanctuaryProgress({ ...proof, allocations: false }).room, 'surface')
  console.log(`PASS v${version} legacy gate, confirmed handoff, proof, one reward, reload and invalid save protection`)
}
