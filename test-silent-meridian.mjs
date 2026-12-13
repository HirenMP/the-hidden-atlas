import assert from 'node:assert/strict'
import { getTerrainHeight3D } from './src/game/engine/WorldCoords.ts'
import {
  BOARD_MAX, BOARD_MIN, INITIAL_ALIGNMENT, SURVEY_CHART_ID,
  inSurveyRange, isSurveyAvailable, sanitizeSurveyAlignment, stepDetent, traceSurveyBeam,
} from './src/game/observatory/silentMeridian.ts'
import { loadGame, saveGame, SAVE_KEY, SAVE_VERSION } from './src/game/save/saveManager.ts'
import { createInitialQuests } from './src/game/quests/questManager.ts'
import { createInitialStoryState, reconcileStoryWithPhase4Progress, unlockCodexEntry } from './src/game/story/storyManager.ts'

const solutions = []
for (let mirrorA = 0; mirrorA < 8; mirrorA++) {
  for (let mirrorB = 0; mirrorB < 8; mirrorB++) {
    const result = traceSurveyBeam({ mirrorA, mirrorB })
    assert.ok(result.segments.length <= 3)
    for (const [i, segment] of result.segments.entries()) {
      assert.ok(Math.hypot(segment.to[0] - segment.from[0], segment.to[1] - segment.from[1]) > 0)
      assert.ok(segment.to.every((value, axis) => value >= BOARD_MIN[axis] - 1e-6 && value <= BOARD_MAX[axis] + 1e-6))
      if (i > 0) assert.deepEqual(segment.from, result.segments[i - 1].to)
    }
    if (result.solved) solutions.push([mirrorA, mirrorB])
  }
}
assert.deepEqual(solutions, [[6, 7]])
const solution = traceSurveyBeam({ mirrorA: 6, mirrorB: 7 })
assert.deepEqual(solution.segments.map(({ hit }) => hit), ['mirrorA', 'mirrorB', 'receiver'])
assert.ok(solution.segments[2].to.every((value, i) => Math.abs(value - [1, 4][i]) < 1e-6))
assert.ok(Math.abs(Math.atan2(...solution.segments[2].to.map((v, i) => v - solution.segments[2].from[i])) - Math.PI / 4) < 1e-6)
assert.equal(traceSurveyBeam(INITIAL_ALIGNMENT).solved, false)
assert.equal(traceSurveyBeam({ mirrorA: 6, mirrorB: 0 }).reachedMirrorB, true)
assert.deepEqual(traceSurveyBeam({ mirrorA: 4, mirrorB: 0 }).segments.map(s => s.hit), ['mirrorA'])
assert.deepEqual(traceSurveyBeam({ mirrorA: 6, mirrorB: 4 }).segments.map(s => s.hit), ['mirrorA', 'mirrorB', 'mirrorA'])
assert.equal(stepDetent(0, -1), 7)
assert.equal(stepDetent(7, 1), 0)

const deckY = getTerrainHeight3D(0, -244) + 0.12
for (const [dx, dz, dy, expected] of [
  [1.64, 0, 0, true], [1.65, 0, 0, true], [1.66, 0, 0, false],
  [0, 1.65, 0.55, true], [0, -1.66, 0, false], [-0.01, 1, 0, false],
  [1, 0, 0.56, false], [1, 0, -0.56, false],
]) {
  assert.equal(inSurveyRange({ x: -4.25 + dx, y: deckY + dy, z: -243 + dz }), expected)
}

const initial = createInitialStoryState()
assert.equal(isSurveyAvailable(initial), false)
const completedSiteIds = ['site_sunken_gate', 'site_whispering_aqueduct']
const relics = ['Verdant Sluice Talisman', 'Prism of Still Waters']
const inferred = reconcileStoryWithPhase4Progress(initial, completedSiteIds, relics, [])
assert.equal(inferred.currentChapterId, 'chapter_2')
assert.equal(isSurveyAvailable(inferred), true)
const active = { ...inferred, currentChapterId: 'chapter_3', chapters: { ...inferred.chapters, chapter_3: 'in_progress' } }
const visited = unlockCodexEntry(active, 'codex_celestial_observatory')
const recorded = unlockCodexEntry(visited, SURVEY_CHART_ID)
assert.deepEqual(recorded, { ...active, unlockedCodexIds: [
  ...active.unlockedCodexIds, 'codex_celestial_observatory', SURVEY_CHART_ID,
] })
assert.equal(unlockCodexEntry(recorded, SURVEY_CHART_ID), recorded)
assert.deepEqual(reconcileStoryWithPhase4Progress(recorded, completedSiteIds, relics, []), recorded)

const data = new Map()
globalThis.window = { localStorage: {
  getItem: key => data.get(key) ?? null,
  setItem: (key, value) => data.set(key, value),
} }
const fixture = {
  player: { x: 1178, y: -536, xp: 600, level: 3, stamina: 100, relics },
  quests: { states: {}, activeQuestId: 'quest_silent_reservoir', completedQuestIds: completedSiteIds },
  discoveredSiteIds: [],
  unlockedLocationIds: [1, 2, 3],
}
for (const version of [1, 2, 3, 4]) {
  data.set(SAVE_KEY, JSON.stringify({ ...fixture, version }))
  const save = loadGame()
  assert.equal(save.version, SAVE_VERSION)
  assert.equal(save.silentMeridian, undefined)
  for (const key of Object.keys(fixture)) assert.deepEqual(save[key], fixture[key])
}
for (const bad of [null, [6, 7], { mirrorA: 6 }, { mirrorA: 8, mirrorB: 7 }, { mirrorA: 6, mirrorB: '7' }, { mirrorA: -1, mirrorB: 7 }, { mirrorA: 6.5, mirrorB: 7 }]) {
  assert.equal(sanitizeSurveyAlignment(bad), undefined)
  data.set(SAVE_KEY, JSON.stringify({ ...fixture, version: 4, silentMeridian: bad, story: recorded }))
  const save = loadGame()
  assert.equal(save.silentMeridian, undefined)
  assert.deepEqual(save.story, recorded)
}
for (const alignment of [{ mirrorA: 6, mirrorB: 0 }, { mirrorA: 6, mirrorB: 7 }]) {
  assert.ok(saveGame({ ...fixture, silentMeridian: alignment, story: visited }))
  const save = loadGame()
  assert.deepEqual(save.silentMeridian, alignment)
  assert.equal(save.story.unlockedCodexIds.includes(SURVEY_CHART_ID), false)
}
console.log('PASS all 64 alignments, finite beams, range boundaries, neutral/idempotent unlocks, Chapter 3 pointer and v1–v4 saves')

function loadReconciledStory(save) {
  data.set(SAVE_KEY, JSON.stringify(save))
  const loaded = loadGame()
  return reconcileStoryWithPhase4Progress(
    loaded.story,
    loaded.quests.completedQuestIds,
    loaded.player.relics,
    createInitialQuests(loaded.quests.states),
  )
}

const chapterPointerCases = [
  { label: 'missing pointer', pointer: undefined, expected: 'chapter_2' },
  { label: 'invalid pointer', pointer: 'unknown_chapter', expected: 'chapter_2' },
  { label: 'saved Chapter 2', pointer: 'chapter_2', expected: 'chapter_2' },
  { label: 'saved Chapter 3', pointer: 'chapter_3', expected: 'chapter_3' },
]
for (const version of [1, 2, 3, 4]) {
  assert.equal(loadReconciledStory({ ...fixture, version }).currentChapterId, 'chapter_2', `v${version} missing story`)
  for (const story of [visited, recorded]) {
    for (const { label, pointer, expected } of chapterPointerCases) {
      const hydrated = loadReconciledStory({
        ...fixture,
        version,
        story: { ...story, currentChapterId: pointer },
      })
      assert.equal(hydrated.currentChapterId, expected, `v${version} ${label}`)
      assert.deepEqual(hydrated.chapters, story.chapters)
      assert.deepEqual(hydrated.unlockedCodexIds, story.unlockedCodexIds)
      assert.equal(isSurveyAvailable(hydrated), true)
    }
  }
}

const prologueFixture = {
  ...fixture,
  version: 4,
  player: { ...fixture.player, xp: 0, level: 1, relics: [] },
  quests: { states: {}, activeQuestId: null, completedQuestIds: [] },
  unlockedLocationIds: [1],
}
for (const story of [initial, unlockCodexEntry(initial, SURVEY_CHART_ID)]) {
  for (const currentChapterId of ['prologue', undefined, 'unknown_chapter']) {
    const hydrated = loadReconciledStory({ ...prologueFixture, story: { ...story, currentChapterId } })
    assert.deepEqual(hydrated, story)
    assert.equal(isSurveyAvailable(hydrated), false)
  }
}
console.log('PASS chapter-pointer recovery for v1–v4, valid saved chapters and Prologue with or without the survey discovery')
