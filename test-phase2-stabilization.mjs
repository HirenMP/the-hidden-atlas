import assert from 'node:assert/strict'
import { loadGame, saveGame, SAVE_KEY, SAVE_VERSION } from './src/game/save/saveManager.ts'
import {
  createInitialAqueductSaveData,
  deriveAqueductObjective,
  getProgressiveHintText,
  sanitizeAqueductSaveData,
} from './src/game/temple/aqueductTypes.ts'

const stored = new Map()
globalThis.window = { localStorage: {
  getItem: key => stored.get(key) ?? null,
  setItem: (key, value) => stored.set(key, value),
} }

const legacy = {
  timestamp: 123,
  player: { x: 1521, y: 734, level: 2, xp: 300, stamina: 89, relics: ['Verdant Sluice Talisman'] },
  quests: { states: { quest_sunken_gate: 'completed' }, activeQuestId: null, completedQuestIds: ['site_sunken_gate'] },
  discoveredSiteIds: ['site_sunken_gate'],
  unlockedLocationIds: [1, 2],
}
for (const version of [1, 2, 3, 4]) {
  const original = JSON.stringify({ ...legacy, version })
  stored.set(SAVE_KEY, original)
  const saved = loadGame()
  assert.deepEqual(saved.player, legacy.player)
  assert.deepEqual(saved.quests, legacy.quests)
  assert.deepEqual(saved.unlockedLocationIds, [1, 2])
  assert.equal(saved.aqueductTemple, undefined)
  assert.equal(stored.get(SAVE_KEY), original)
}

const savedBranch = {
  ...createInitialAqueductSaveData(),
  entered: true,
  stage: 'eastern_pressure',
  checkpointId: 'east_chamber',
  westValves: [1, 2, 1],
  westRestored: true,
  eastPressures: [2, 1, 1],
  hintLevel: 2,
  readInscriptions: ['stela_west_valves'],
}
assert.equal(saveGame({ ...legacy, activeScreen: 'aqueduct_temple', aqueductTemple: savedBranch }), true)
const resumedBranch = loadGame()
assert.equal(resumedBranch.version, SAVE_VERSION)
assert.equal(resumedBranch.activeScreen, 'aqueduct_temple')
assert.deepEqual(resumedBranch.aqueductTemple, { ...savedBranch, masterPuzzleRotations: undefined })
assert.match(getProgressiveHintText(resumedBranch.aqueductTemple, 2), /Hydrostatic Tablet/)

const savedMaster = {
  ...savedBranch,
  stage: 'master_console',
  checkpointId: 'master_console',
  eastPressures: [2, 3, 1],
  eastRestored: true,
  masterPuzzleRotations: { wa01: 2, wa22: 1 },
}
assert.ok(saveGame({ ...legacy, version: SAVE_VERSION, activeScreen: 'aqueduct_temple', aqueductTemple: savedMaster }))
assert.deepEqual(loadGame().aqueductTemple, savedMaster)
console.log('PASS v1–v4 reads, existing position/relics, branches, checkpoint, hint and master-board rotations')

const repaired = sanitizeAqueductSaveData({
  entered: true,
  stage: 'completed',
  checkpointId: 'relic_sanctum',
  westValves: ['invalid', 2, -1],
  eastPressures: [null, 12, 'invalid'],
  westRestored: 'false',
  masterActivated: true,
  sanctumGateOpen: true,
  relicCollected: true,
  masterPuzzleRotations: { wa01: 2, wa22: 8, wa33: '1' },
})
assert.deepEqual(repaired.westValves, [0, 2, 3])
assert.deepEqual(repaired.eastPressures, [1, 3, 1])
assert.equal(repaired.stage, 'distribution_hall')
assert.equal(repaired.checkpointId, 'master_console')
assert.equal(repaired.relicCollected, false)
assert.deepEqual(repaired.masterPuzzleRotations, { wa01: 2 })
const repairedGate = sanitizeAqueductSaveData({
  ...savedMaster,
  stage: 'completed',
  checkpointId: 'relic_sanctum',
  masterPuzzleSolved: true,
  masterActivated: true,
  sanctumGateOpen: false,
  relicCollected: true,
})
assert.equal(repairedGate.sanctumGateOpen, true)
assert.equal(repairedGate.stage, 'completed')
assert.equal(repairedGate.relicCollected, true)
console.log('PASS corrupt Aqueduct fields are repaired without spawning behind the sealed gate')

const west = { ...savedBranch, westRestored: false, eastRestored: true }
for (const branch of [savedBranch, west]) {
  assert.doesNotMatch(deriveAqueductObjective(branch), /I · II · I|2 · 3 · 1/)
  assert.equal(getProgressiveHintText(branch, 0), '')
  assert.notEqual(getProgressiveHintText(branch, 1), getProgressiveHintText(branch, 2))
}
assert.match(getProgressiveHintText(west, 3), /Notch II \(2\)/)
assert.match(getProgressiveHintText(savedBranch, 3), /High \(3\)/)
assert.match(getProgressiveHintText(savedMaster, 1), /Master Control Console/)
assert.equal(getProgressiveHintText({ ...savedMaster, relicCollected: true }, 3), '')
console.log('PASS optional staged hints, milestone changes and completed mission behavior')
