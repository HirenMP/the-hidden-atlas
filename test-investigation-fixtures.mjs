// Shared fixtures and page helpers for the investigation browser suites.
// Campaign states are rebuilt by the game's own restore logic, not hand-written.
import assert from 'node:assert/strict'
import { SAVE_KEY } from './src/game/save/saveManager.ts'
import { restoreCampaignProgress } from './src/game/story/campaignProgress.ts'
import { SURVEY_CHART_ID } from './src/game/observatory/silentMeridian.ts'
import { CODEX_ENTRIES } from './src/game/story/storyData.ts'

export const url = process.env.TIDELINE_TEST_URL
assert.ok(url && new URL(url).hostname === '127.0.0.1', 'set TIDELINE_TEST_URL to the local preview')

// ---- fixtures: real campaign states derived by the game's own restore logic --------------------
export const completedV4 = {
  version: 4, timestamp: 17, activeScreen: 'world',
  player: { x: 545, y: 460, xp: 2550, level: 9, stamina: 95,
    relics: ['Verdant Sluice Talisman', 'Prism of Still Waters', 'Core of the Deep Cistern', "Tributary Warden's Seal", 'Sanctuary Counterseal'] },
  quests: { states: {}, completedQuestIds: ['site_sunken_gate', 'site_whispering_aqueduct', 'site_silent_reservoir'], activeQuestId: null },
  discoveredSiteIds: ['site_sunken_gate'], unlockedLocationIds: [1, 2, 3, 4, 5, 6],
  threshold: { version: 1, entered: true, rootFeed: true, emergencySpill: true, completed: true, inRoute: true,
    checkpoint: 'sanctuary', rotations: { ps01: 2, ps11: 0, ps21: 0, ps22: 1, ps23: 2, ps33: 0, ps43: 0 } },
  sanctuary: { version: 1, entered: true, allocations: true, crossingReturn: true, completed: true,
    rotations: { sc30: 1, sc31: 1, sc32: 3, sc22: 0, sc12: 1, sc13: 1, sc14: 3, sc21: 0 },
    records: ['roots', 'spill', 'lower', 'cap', 'basin'], room: 'surface', checkpoint: 'entry', floodMarks: true,
    basin: { solved: true, rotations: { b11: 1, b12: 3, b21: 0, b22: 2, b23: 1, b32: 0, b33: 2 } },
    ending: { version: 1, outcome: 'living_water', presentation: 'seen' } },
  silentMeridian: { mirrorA: 6, mirrorB: 7 },
}
export function settle(save) {
  const c = restoreCampaignProgress(save)
  save.story = c.story
  save.quests.completedQuestIds = c.completedSiteIds
  save.quests.states = Object.fromEntries(c.quests.map((q) => [q.id, q.state]))
  return save
}
export const completed = settle(structuredClone(completedV4))
completed.story.unlockedCodexIds = [...completed.story.unlockedCodexIds, SURVEY_CHART_ID]
completed.version = 5
// Partial: Chapter 5 in progress — allocations and return read, flood marks and Gallery not yet.
export const partial = settle((() => {
  const s = structuredClone(completedV4)
  delete s.silentMeridian
  s.sanctuary = { version: 1, entered: true, allocations: true, crossingReturn: true, completed: false,
    rotations: {}, records: [], room: 'surface', checkpoint: 'entry', floodMarks: false }
  return s
})())
partial.version = 5
export const titleOf = (id) => CODEX_ENTRIES.find((e) => e.id === id).title
export const lockedForPartial = CODEX_ENTRIES.filter((e) => !partial.story.unlockedCodexIds.includes(e.id))
assert.ok(lockedForPartial.length > 10)
assert.ok(partial.story.unlockedCodexIds.includes('codex_crossing_allocations'))
assert.ok(partial.story.unlockedCodexIds.includes('codex_crossing_return'))
assert.ok(!partial.story.unlockedCodexIds.includes('codex_last_closing_order'))

// ---- helpers ----------------------------------------------------------------------------------
export async function open(context, save, init = {}, renderer = '2d') {
  await context.addInitScript(({ key, raw, renderer }) => {
    localStorage.setItem('tideline_renderer_mode', renderer)
    if (raw !== null && localStorage.getItem(key) === null) localStorage.setItem(key, raw)
  }, { key: SAVE_KEY, raw: save === null ? null : typeof save === 'string' ? save : JSON.stringify(save), renderer })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.errors = errors
  await page.goto(url, { waitUntil: 'domcontentloaded', ...init })
  return page
}
export const stored = (page) => page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)
export const parsed = async (page) => JSON.parse(await stored(page))
export const journal = (page) => page.locator('dialog.hj-dialog[open]')
export async function openHomeBoard(page) {
  await page.getByRole('dialog', { name: 'Adventure Home' }).waitFor()
  await page.getByRole('button', { name: /^03\s*Journal|Journal/ }).first().click()
  await journal(page).waitFor()
  await journal(page).getByRole('tab', { name: 'Evidence' }).click()
  await journal(page).locator('.hj-evidence').waitFor()
  return journal(page)
}
export const view = (j, name) => j.getByRole('group', { name: 'Evidence board views' }).getByRole('button', { name: new RegExp(`^${name}`) }).click()
export const pin = (j, title) => j.getByRole('button', { name: `On table: ${title}`, exact: true })
