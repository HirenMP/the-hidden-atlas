import assert from 'node:assert'
import {
  createInitialQuests,
  discoverQuest,
  acceptQuest,
  completeQuest,
  getActiveQuest,
  getDistanceToQuest,
} from './src/game/quests/questManager.ts'
import {
  isValidSaveData,
  saveGame,
  loadGame,
  SAVE_VERSION,
} from './src/game/save/saveManager.ts'
import { DISCOVERY_SITES_PHASE1 } from './src/game/engine/forestMap.ts'

console.log('--- RUNNING PHASE 2 QUEST SYSTEM TEST SUITE ---\n')

// 1. Initial Quests Setup
console.log('1. Testing Quest Initialization...')
const quests = createInitialQuests()
assert.strictEqual(quests.length, 6, 'Should have six connected quests')
assert.strictEqual(quests[4].id, 'quest_sealed_core')
assert.strictEqual(quests[4].state, 'locked', 'The Last Sanctuary is initially locked')
assert.strictEqual(quests[3].id, 'quest_uncharted_tributaries')
assert.strictEqual(quests[3].state, 'locked', 'The Forbidden Threshold is initially locked')
assert.strictEqual(quests[0].id, 'quest_sunken_gate')
assert.strictEqual(quests[0].state, 'available', 'Starting quest is available')
assert.strictEqual(quests[1].state, 'locked', 'Second quest is initially locked')
assert.strictEqual(quests[2].state, 'locked', 'Third quest is initially locked')
assert.equal(quests[5].state, 'locked')
assert.equal(quests[5].rewards, null)
assert.equal(completeQuest(quests, 6).rewardGiven, false)
console.log('  ✔ Six quests initialized with correct initial states')

// 2. Quest Discovery Transition
console.log('\n2. Testing Quest Discovery Lifecycle...')
const { updatedQuests: discQuests, newlyDiscoveredQuest } = discoverQuest(
  quests,
  'site_whispering_aqueduct'
)
assert(newlyDiscoveredQuest !== null, 'Discovery event returned discovered quest')
assert.strictEqual(newlyDiscoveredQuest.id, 'quest_whispering_aqueduct')
assert.strictEqual(newlyDiscoveredQuest.state, 'discovered')
assert.strictEqual(newlyDiscoveredQuest.objectives[0].isCompleted, true, 'Discovery objective marked complete')
console.log('  ✔ Quest transitioned: locked -> discovered upon site discovery')

// 3. Quest Acceptance Transition
console.log('\n3. Testing Quest Acceptance...')
const activeQuests = acceptQuest(discQuests, 'quest_whispering_aqueduct')
const aqueductQuest = activeQuests.find((q) => q.id === 'quest_whispering_aqueduct')
assert.strictEqual(aqueductQuest.state, 'active', 'Quest transitioned to active')
const currentActive = getActiveQuest(activeQuests, 'quest_whispering_aqueduct')
assert.strictEqual(currentActive?.id, 'quest_whispering_aqueduct')
console.log('  ✔ Quest transitioned: discovered -> active')

// 4. Quest Completion & Rewards (Idempotency Check)
console.log('\n4. Testing Quest Completion & Idempotent Rewards...')
// Complete for the first time
const firstCompletion = completeQuest(activeQuests, 2)
assert.strictEqual(firstCompletion.rewardGiven, true, 'First completion must award rewards')
assert.strictEqual(firstCompletion.completedQuest?.id, 'quest_whispering_aqueduct')
assert.strictEqual(firstCompletion.completedQuest?.state, 'completed')
assert.strictEqual(firstCompletion.completedQuest?.rewards.xp, 500)
assert(firstCompletion.completedQuest?.objectives.every((o) => o.isCompleted), 'All objectives complete')

// Check if next quest (Silent Reservoir) is automatically unlocked
const unlockedNext = firstCompletion.updatedQuests.find((q) => q.locationId === 3)
assert.strictEqual(unlockedNext?.state, 'available', 'Next quest automatically became available')
console.log('  ✔ First completion awarded 500 XP and unlocked next quest')

// CRITICAL TEST: Attempt to complete the SAME quest a second time
console.log('  Testing prevention of duplicate reward collection...')
const secondCompletion = completeQuest(firstCompletion.updatedQuests, 2)
assert.strictEqual(secondCompletion.rewardGiven, false, 'Second completion MUST NOT grant rewards')
assert.strictEqual(secondCompletion.completedQuest?.state, 'completed')
console.log('  ✔ Duplicate reward prevention confirmed: rewardGiven is false on replay')

// 5. Active Directive Distance Calculation
console.log('\n5. Testing Active Objective Distance Tracker...')
const playerPos = { x: 500, y: 500 }
const dist = getDistanceToQuest(playerPos.x, playerPos.y, quests[0], DISCOVERY_SITES_PHASE1)
// Site 1 is at (780, 380). Distance from (500, 500):
// dx = 280, dy = -120 -> dist = sqrt(280^2 + 120^2) = sqrt(78400 + 14400) = sqrt(92800) ~ 305
assert(typeof dist === 'number')
assert.strictEqual(dist, 305)
console.log(`  ✔ Distance tracking verified: ${dist}m from player to Sunken Gate`)

// 6. Persistent Save System Tests
console.log('\n6. Testing Persistent Save System & Validation...')

// Mock browser localStorage for node environment
const storage = new Map()
globalThis.window = {
  localStorage: {
    getItem: (key) => storage.get(key) ?? null,
    setItem: (key, val) => storage.set(key, String(val)),
    removeItem: (key) => storage.delete(key),
  },
}

const mockSaveData = {
  version: SAVE_VERSION,
  timestamp: Date.now(),
  player: {
    x: 620,
    y: 580,
    stamina: 85,
    xp: 500,
    level: 2,
    relics: ['Prism of Still Waters'],
  },
  quests: {
    states: {
      quest_sunken_gate: 'available',
      quest_whispering_aqueduct: 'completed',
      quest_silent_reservoir: 'available',
    },
    activeQuestId: 'quest_silent_reservoir',
    completedQuestIds: ['site_whispering_aqueduct'],
  },
  discoveredSiteIds: ['site_sunken_gate', 'site_whispering_aqueduct'],
  unlockedLocationIds: [1, 2, 3],
}

// Validation test
assert.strictEqual(isValidSaveData(mockSaveData), true, 'Valid save data passes validation')
assert.strictEqual(isValidSaveData(null), false, 'Null data rejected')
assert.strictEqual(isValidSaveData({ version: 'bad' }), false, 'Malformed data rejected')
assert.strictEqual(isValidSaveData({ version: 2, player: {} }), false, 'Incomplete data rejected')
console.log('  ✔ Save data schema validation verified')

// Save roundtrip
const saveSuccess = saveGame(mockSaveData)
assert.strictEqual(saveSuccess, true, 'Saved game state successfully')

const loadedData = loadGame()
assert(loadedData !== null, 'Loaded game data must not be null')
assert.strictEqual(loadedData.player.x, 620)
assert.strictEqual(loadedData.player.xp, 500)
assert.strictEqual(loadedData.player.level, 2)
assert.deepStrictEqual(loadedData.player.relics, ['Prism of Still Waters'])
assert.strictEqual(loadedData.quests.states.quest_whispering_aqueduct, 'completed')
assert.strictEqual(loadedData.quests.activeQuestId, 'quest_silent_reservoir')
console.log('  ✔ Save/load round-trip verified: all state preserved accurately')

// Hydrate quests from loaded save
const hydratedQuests = createInitialQuests(loadedData.quests.states)
const hydAqueduct = hydratedQuests.find((q) => q.id === 'quest_whispering_aqueduct')
assert.strictEqual(hydAqueduct?.state, 'completed', 'Hydrated quest reflects completed status')
assert.strictEqual(hydAqueduct?.objectives.every((o) => o.isCompleted), true)
console.log('  ✔ Quest system hydration from save data verified')

// Corrupted save fallback test
globalThis.window.localStorage.setItem('tideline_forest_save_v2', '{corrupted_json:::')
const corruptLoaded = loadGame()
assert.strictEqual(corruptLoaded, null, 'Corrupt save handled gracefully with null fallback')
console.log('  ✔ Corrupted save handled safely without throwing')

console.log('\n🎉 ALL PHASE 2 INTEGRATION TESTS PASSED!')
