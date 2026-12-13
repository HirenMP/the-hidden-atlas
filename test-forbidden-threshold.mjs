import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { resolveMovement } from './src/game/engine/collision.ts'
import { LOCAL_WIDTH, LOCAL_HEIGHT, fromThresholdMap, toThresholdMap } from './src/game/threshold/thresholdWorld.ts'
import { SAVE_KEY, readGameSave } from './src/game/save/saveManager.ts'
import { completeThreshold, getCampaignLockReason, restoreCampaignProgress } from './src/game/story/campaignProgress.ts'
import { createInitialStoryState } from './src/game/story/storyManager.ts'
import {
  getSentinelLockReason, recordThresholdStation, sanitizeThresholdProgress, sentinelSolved,
  EMERGENCY_SPILL_ID, ROOT_FEED_ID, SOUTHERN_LEAD_ID, THRESHOLD_QUEST_ID, THRESHOLD_REWARD,
  THRESHOLD_SITE_ID, TRANSIT_ORDER_ID,
} from './src/game/threshold/thresholdProgress.ts'

const solution = { ps01: 2, ps11: 0, ps21: 0, ps22: 1, ps23: 2, ps33: 0, ps43: 0 }
const sites = ['site_sunken_gate', 'site_whispering_aqueduct', 'site_silent_reservoir']
const relics = ['Verdant Sluice Talisman', 'Prism of Still Waters', 'Core of the Deep Cistern']
const fixture = (version, patch = {}) => ({
  version, timestamp: 1, activeScreen: 'world',
  player: { x: 920, y: 1680, stamina: 100, xp: 1550, level: 6, relics },
  quests: { states: {}, activeQuestId: null, completedQuestIds: sites },
  unlockedLocationIds: [1, 2, 3, 4], discoveredSiteIds: sites,
  ...patch,
})
const storage = new Map()
globalThis.window = { localStorage: {
  getItem: (key) => storage.get(key) ?? null,
  setItem: (key, value) => storage.set(key, value),
} }
const load = (save) => {
  storage.set(SAVE_KEY, JSON.stringify(save))
  return readGameSave()
}

assert.equal(sentinelSolved(solution), true)
assert.equal(sentinelSolved({}), false)
assert.ok(getCampaignLockReason(4, createInitialStoryState()))
assert.ok(getCampaignLockReason(5, createInitialStoryState()))

for (const version of [1, 2, 3, 4]) {
  const legacy = load(fixture(version))
  assert.equal(legacy.status, 'loaded')
  const initial = restoreCampaignProgress(legacy.save)
  assert.equal(initial.story.currentChapterId, 'chapter_4')
  assert.ok(initial.story.unlockedCodexIds.includes(SOUTHERN_LEAD_ID))
  assert.equal(initial.story.chapters.chapter_5, 'locked')
  assert.equal(getCampaignLockReason(4, initial.story), null)
  assert.ok(getCampaignLockReason(5, initial.story))
  assert.equal(initial.quests.find((quest) => quest.id === THRESHOLD_QUEST_ID).state, 'available')
  const player = { ...legacy.save.player, completedSiteIds: initial.completedSiteIds }
  assert.equal(completeThreshold(initial.story, initial.quests, player, initial.threshold, solution), null)
  assert.equal(recordThresholdStation(initial.threshold, 'grove'), null)

  for (const order of [['grove', 'blackwater'], ['blackwater', 'grove']]) {
    const accepted = recordThresholdStation(initial.threshold, 'threshold')
    const partial = recordThresholdStation(accepted, order[0])
    assert.ok(getSentinelLockReason(partial))
    assert.equal(completeThreshold(initial.story, initial.quests, player, partial, solution), null)
    const ready = recordThresholdStation(partial, order[1])
    assert.equal(getSentinelLockReason(ready), null)
    assert.equal(completeThreshold(initial.story, initial.quests, player, ready, {}), null)
    const result = completeThreshold(initial.story, initial.quests, player, ready, solution)
    assert.equal(result.player.xp, 1950)
    assert.equal(result.player.level, 7)
    assert.equal(result.player.relics.filter((name) => name === THRESHOLD_REWARD.relicName).length, 1)
    assert.equal(result.player.completedSiteIds.filter((id) => id === THRESHOLD_SITE_ID).length, 1)
    assert.equal(result.story.currentChapterId, 'chapter_5')
    assert.equal(result.story.chapters.chapter_4, 'completed')
    assert.equal(result.story.chapters.chapter_5, 'available')
    assert.equal(result.story.chapters.final_chapter, 'locked')
    assert.equal(getCampaignLockReason(5, result.story), null)
    for (const id of [ROOT_FEED_ID, EMERGENCY_SPILL_ID, SOUTHERN_LEAD_ID, TRANSIT_ORDER_ID]) {
      assert.equal(result.story.unlockedCodexIds.filter((entry) => entry === id).length, 1)
    }
    assert.equal(result.progress.checkpoint, 'monolith')
    assert.equal(completeThreshold(result.story, result.quests, result.player, result.progress, solution), null)
    const payload = fixture(version, {
      player: result.player, story: { ...result.story, currentChapterId: 'invalid' }, threshold: result.progress,
      quests: { states: { [THRESHOLD_QUEST_ID]: 'completed' }, activeQuestId: null, completedQuestIds: result.player.completedSiteIds },
    })
    const loaded = load(payload)
    assert.equal(loaded.status, 'loaded')
    const restored = restoreCampaignProgress(loaded.save)
    assert.equal(restored.story.currentChapterId, 'chapter_5')
    assert.deepEqual(restored.threshold, result.progress)
    assert.equal(loaded.save.player.xp, 1950)
    assert.equal(load({ ...payload, threshold: { ...result.progress, rootFeed: false } }).status, 'invalid')
    assert.equal(load({ ...payload, threshold: { ...result.progress, rotations: {} } }).status, 'invalid')
    assert.equal(load({ ...payload, threshold: undefined }).status, 'invalid')
    const damaged = { ...payload, story: { ...result.story, chapters: { ...result.story.chapters, chapter_3: 'locked' } } }
    const raw = JSON.stringify(damaged)
    storage.set(SAVE_KEY, raw)
    assert.equal(readGameSave().status, 'invalid')
    assert.equal(storage.get(SAVE_KEY), raw)
  }
  console.log(`PASS v${version} early and legacy gates, both objective orders, atomic snapshot, replay and invalid claim preservation`)
}

const repaired = sanitizeThresholdProgress({
  version: 1, inRoute: true, entered: true, rootFeed: true, emergencySpill: true, checkpoint: 'invalid',
  rotations: { ps00: 2, ps01: 2, ps11: 9, ps33: -1, ps44: 3, unknown: 3 },
})
assert.equal(repaired.checkpoint, 'approach')
assert.deepEqual(repaired.rotations, { ps01: 2 })
console.log('PASS checkpoint and rotation sanitation leaves fixed inlet untouched')


// The canvas renderer uses Vite's extensionless imports. Load the same
// shipped obstacle layout in Node without changing the renderer's imports.
const moduleHook = registerHooks({
  resolve(specifier, context, next) {
    try { return next(specifier, context) }
    catch (error) {
      if (error.code === 'ERR_MODULE_NOT_FOUND' && specifier.startsWith('.')) return next(specifier + '.ts', context)
      throw error
    }
  },
})
const map = await import('./src/game/threshold/thresholdMap2D.ts')
moduleHook.deregister()

const route = [
  [-40, 148], [-42, 175], [-42, 184], [-45, 193], [-69, 197], [-92, 208], [-102, 224], [-79, 238],
  [-66, 238], [-59, 238], [-53.4, 238], [-41, 235], [-19, 222.2], [0, 229], [24, 238],
]
const sanctuaryTrail = [[24, 238], [0, 229], [-19, 222.2], [-41, 235], [-35, 251], [-34, 256]]
const starts = [603, 610, 617].map(y => fromThresholdMap(879, y))
const corridor = [
  ...starts.map(({ x, z }) => [[x, z], [24, 238]]),
  sanctuaryTrail,
  [...sanctuaryTrail].reverse(),
]
const obstacles = [...map.THRESHOLD_STONE_COLLIDERS, ...map.THRESHOLD_TREE_COLLIDERS]
for (const sequence of [route, [...route].reverse(), ...corridor]) {
  let player = toThresholdMap(...sequence[0])
  for (const waypoint of sequence.slice(1)) {
    const target = toThresholdMap(...waypoint)
    let steps = 0
    while (steps++ < 500 && Math.hypot(target.x - player.x, target.y - player.y) > 3.5) {
      const dx = target.x - player.x
      const dy = target.y - player.y
      const distance = Math.hypot(dx, dy)
      player = resolveMovement(player, { x: dx * 2.5 / distance, y: dy * 2.5 / distance },
        11, obstacles, map.THRESHOLD_POOL_COLLIDERS, LOCAL_WIDTH, LOCAL_HEIGHT)
    }
    assert.ok(steps <= 500, `Blocked southern waypoint: ${waypoint}`)
  }
}
console.log('PASS actual 2D colliders allow the complete local route in both directions')
