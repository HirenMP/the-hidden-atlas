import assert from 'node:assert/strict'
import { puzzleLevels } from './src/game/puzzleLevels.ts'
import { getTileConnections, simulateWater } from './src/game/puzzleLogic.ts'
import { SURVEY_CHART_ID } from './src/game/observatory/silentMeridian.ts'
import { loadGame, saveGame, SAVE_KEY, SAVE_VERSION } from './src/game/save/saveManager.ts'
import {
  completeReservoir, getCampaignLockReason, reconcileReservoirStory, restoreCampaignProgress,
} from './src/game/story/campaignProgress.ts'
import { createInitialStoryState, triggerStoryEvent, unlockCodexEntry } from './src/game/story/storyManager.ts'
import { createInitialAqueductSaveData } from './src/game/temple/aqueductTypes.ts'

const gate = 'site_sunken_gate'
const aqueduct = 'site_whispering_aqueduct'
const reservoir = 'site_silent_reservoir'
const reservoirQuest = 'quest_silent_reservoir'
const core = 'Core of the Deep Cistern'
const prism = 'Prism of Still Waters'
const initial = createInitialStoryState()
const stored = new Map()
globalThis.window = { localStorage: {
  getItem: (key) => stored.get(key) ?? null,
  setItem: (key, value) => stored.set(key, value),
} }

function fixture(version, player, quests, story) {
  return {
    version,
    timestamp: 1,
    player: { x: 750, y: 2280, stamina: 85, xp: 300, level: 2, relics: ['Verdant Sluice Talisman'], ...player },
    quests: { states: {}, activeQuestId: null, completedQuestIds: [gate], ...quests },
    discoveredSiteIds: [gate],
    unlockedLocationIds: [1, 2, 3, 4],
    story,
  }
}

function hydrate(save) {
  stored.set(SAVE_KEY, JSON.stringify(save))
  const loaded = loadGame()
  assert.equal(loaded.version, SAVE_VERSION)
  assert.equal(stored.get(SAVE_KEY), JSON.stringify(save))
  return restoreCampaignProgress(loaded)
}

for (const version of [1, 2, 3, 4]) {
  const early = fixture(version)
  const incomplete = hydrate({ ...early, activeScreen: 'puzzle' })
  const earlyPlayer = { ...early.player, facing: 'south', completedSiteIds: incomplete.completedSiteIds }
  assert.equal(loadGame().activeScreen, 'world')
  assert.match(getCampaignLockReason(3, incomplete.story), /Whispering Aqueduct/)
  assert.match(getCampaignLockReason(4, incomplete.story), /Silent Reservoir/)
  assert.equal(completeReservoir(incomplete.story, incomplete.quests, earlyPlayer), null)
  assert.equal(triggerStoryEvent(incomplete.story, 'reservoir_entered').nextState, incomplete.story)
  assert.equal(triggerStoryEvent(incomplete.story, 'reservoir_restored').nextState, incomplete.story)
  assert.equal(incomplete.story.currentChapterId, 'chapter_1')

  const aqueductSanctum = {
    ...createInitialAqueductSaveData(),
    entered: true,
    stage: 'relic_sanctum',
    checkpointId: 'relic_sanctum',
    westValves: [1, 2, 1],
    eastPressures: [2, 3, 1],
    westRestored: true,
    eastRestored: true,
    masterPuzzleSolved: true,
    masterActivated: true,
    sanctumGateOpen: true,
  }
  const unclaimed = hydrate({ ...early, activeScreen: 'aqueduct_temple', aqueductTemple: aqueductSanctum })
  assert.ok(getCampaignLockReason(3, unclaimed.story))
  assert.equal(loadGame().activeScreen, 'aqueduct_temple')

  const evidence = [
    fixture(version, {}, { completedQuestIds: [gate, aqueduct] }),
    fixture(version, {}, { completedQuestIds: [gate, 'quest_whispering_aqueduct'] }),
    fixture(version, {}, { states: { quest_whispering_aqueduct: 'completed' } }),
    fixture(version, { relics: [prism] }),
    fixture(version, {}, {}, { ...initial, currentChapterId: 'chapter_2',
      chapters: { ...initial.chapters, chapter_2: 'completed' } }),
    { ...early, activeScreen: 'aqueduct_temple',
      aqueductTemple: { ...aqueductSanctum, stage: 'completed', relicCollected: true } },
  ]
  for (const save of evidence) {
    const ready = hydrate(save)
    assert.equal(getCampaignLockReason(3, ready.story), null)
    assert.equal(ready.story.currentChapterId, 'chapter_2')
    assert.equal(ready.story.chapters.chapter_3, 'available')
    assert.equal(ready.quests.find((quest) => quest.id === reservoirQuest).state, 'available')
  }

  const post = fixture(version, { xp: 800, level: 3, relics: [...early.player.relics, prism] },
    { completedQuestIds: [gate, aqueduct] })
  const ready = hydrate(post)
  for (const recorded of [false, true]) {
    const story = recorded ? unlockCodexEntry(ready.story, SURVEY_CHART_ID) : ready.story
    const entered = triggerStoryEvent(story, 'reservoir_entered').nextState
    assert.equal(entered.currentChapterId, 'chapter_3')
    assert.equal(entered.chapters.chapter_3, 'in_progress')
    const interrupted = hydrate({ ...post, story: entered, activeScreen: 'puzzle' })
    assert.equal(interrupted.story.currentChapterId, 'chapter_3')
    assert.equal(getCampaignLockReason(3, interrupted.story), null)

    const win = completeReservoir(interrupted.story, interrupted.quests,
      { ...post.player, facing: 'south', completedSiteIds: interrupted.completedSiteIds })
    assert.ok(win?.reward)
    assert.equal(win.reward.xp, 750)
    assert.equal(win.player.xp, 1550)
    assert.equal(win.player.relics.filter((name) => name === core).length, 1)
    assert.equal(win.player.completedSiteIds.filter((site) => site === reservoir).length, 1)
    assert.equal(win.story.currentChapterId, 'chapter_4')
    assert.equal(win.story.chapters.chapter_3, 'completed')
    assert.equal(win.story.chapters.chapter_4, 'available')
    assert.equal(getCampaignLockReason(4, win.story), null)
    assert.equal(win.story.unlockedCodexIds.includes(SURVEY_CHART_ID), recorded)
    assert.equal(triggerStoryEvent(win.story, 'reservoir_restored').nextState, win.story)
    assert.equal(triggerStoryEvent(win.story, 'reservoir_entered').nextState, win.story)
    assert.equal(triggerStoryEvent(win.story, 'aqueduct_entered').nextState.currentChapterId, 'chapter_4')
    assert.equal(triggerStoryEvent(win.story, 'ancient_site_discovered', { codexId: 'codex_sunken_gate_site' }).nextState.currentChapterId, 'chapter_4')

    for (const codexId of ['codex_hollow_peak', 'codex_crown_of_cloudspire', SURVEY_CHART_ID]) {
      const optional = triggerStoryEvent(win.story, 'ancient_site_discovered', { codexId }).nextState
      assert.deepEqual(optional, unlockCodexEntry(win.story, codexId))
      assert.equal(optional.currentChapterId, 'chapter_4')
    }

    const afterWin = {
      ...post,
      player: win.player,
      story: win.story,
      quests: { states: Object.fromEntries(win.quests.map((q) => [q.id, q.state])),
        activeQuestId: null, completedQuestIds: win.player.completedSiteIds },
    }
    assert.ok(saveGame(afterWin))
    const loaded = loadGame()
    const restored = restoreCampaignProgress(loaded)
    assert.deepEqual(restored.story, win.story)
    const repeated = completeReservoir(restored.story, restored.quests,
      { ...loaded.player, completedSiteIds: restored.completedSiteIds })
    assert.equal(repeated.reward, null)
    assert.deepEqual(repeated.player, win.player)
    assert.deepEqual(repeated.story, win.story)
    const rawLegacy = hydrate(afterWin)
    assert.equal(rawLegacy.story.currentChapterId, 'chapter_4')
    for (const pointer of [undefined, 'invalid']) {
      const repaired = hydrate({ ...afterWin, story: { ...win.story, currentChapterId: pointer } })
      assert.equal(repaired.story.currentChapterId, 'chapter_4')
    }
    const laterChapter = hydrate({ ...afterWin, story: { ...win.story, currentChapterId: 'chapter_5' } })
    assert.equal(laterChapter.story.currentChapterId, 'chapter_5')
  }

  for (const prior of [
    fixture(version, { xp: 1050, relics: [...early.player.relics, core] }),
    fixture(version, { xp: 1050 }, { completedQuestIds: [gate, reservoir] }),
    fixture(version, { xp: 1050 }, { completedQuestIds: [gate, reservoirQuest] }),
    fixture(version, { xp: 1050 }, { states: { [reservoirQuest]: 'completed' } }),
  ]) {
    const outOfOrder = hydrate(prior)
    assert.equal(outOfOrder.story.chapters.chapter_3, 'locked')
    assert.ok(getCampaignLockReason(3, outOfOrder.story))
    assert.ok(outOfOrder.completedSiteIds.includes(reservoir))
    const eligible = reconcileReservoirStory(ready.story, outOfOrder.quests, outOfOrder.completedSiteIds, prior.player.relics)
    assert.equal(eligible.currentChapterId, 'chapter_4')
    const replay = completeReservoir(eligible, outOfOrder.quests, {
      ...prior.player, completedSiteIds: outOfOrder.completedSiteIds,
    })
    assert.equal(replay.reward, null)
    assert.equal(replay.player.xp, prior.player.xp)
    assert.deepEqual(replay.player.relics, prior.player.relics)
  }
}
console.log('PASS v1–v4 campaign access, legacy recovery, optional discoveries, handoff and exactly-once completion')

const sanctuary = structuredClone(puzzleLevels.find((level) => level.id === 'primordial-sanctuary'))
const target = sanctuary.tiles.find((cell) => cell.row === sanctuary.destination.row && cell.col === sanctuary.destination.col)
assert.equal(target.tile.fixed, true)
assert.deepEqual(getTileConnections(target.tile), ['west'])

const movable = sanctuary.tiles.filter(({ tile }) => tile.kind !== 'empty' && !tile.fixed)
function countSolutions(index) {
  if (index === movable.length) return Number(simulateWater(sanctuary).success)
  let count = 0
  for (let rotation = 0; rotation < 4; rotation++) {
    movable[index].tile.rotation = rotation
    count += countSolutions(index + 1)
  }
  return count
}
const solutions = countSolutions(0)
assert.equal(movable.length, 7)
assert.equal(4 ** movable.length, 16_384)
assert.equal(solutions, 8)
console.log(`PASS Primordial Sanctuary: ${solutions} solutions in ${4 ** movable.length} permitted rotations`)
