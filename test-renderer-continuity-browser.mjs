// Forest renderer continuity (overnight Stage 4). A 2D → 3D → 2D round trip keeps the player where they
// were, keeps progress and records, leaves one renderer and one exclusive writer, and does not carry a
// key held during the switch into the new renderer. Software rendering (SwiftShader) only.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { SAVE_KEY, SAVE_VERSION } from './src/game/save/saveManager.ts'
import { createInitialStoryState } from './src/game/story/storyManager.ts'

const url = process.env.TIDELINE_TEST_URL ?? 'http://127.0.0.1:3382/'
const forest = '.forest-3d-container .forest-canvas canvas'
const flat = '.forest-world-container > canvas.forest-canvas'
const story = createInitialStoryState()
const fixture = {
  version: SAVE_VERSION, timestamp: 1, activeScreen: 'world',
  player: { x: 1180, y: 1180, xp: 300, level: 2, stamina: 100, relics: ['Verdant Sluice Talisman'] },
  quests: { activeQuestId: 'quest_whispering_aqueduct', completedQuestIds: ['site_sunken_gate'],
    states: { quest_sunken_gate: 'completed', quest_whispering_aqueduct: 'active' } },
  discoveredSiteIds: ['site_sunken_gate'], unlockedLocationIds: [1, 2],
  story: { ...story, openingCinematicCompleted: true, viewedCinematics: ['opening_prologue'], currentChapterId: 'chapter_2',
    chapters: { ...story.chapters, prologue: 'completed', chapter_1: 'completed', chapter_2: 'in_progress' } },
  worldExpansion: { currentRegionId: 'verdant_woods', discoveredRegions: ['verdant_woods'], discoveredViewpoints: [],
    customWaypoints: [{ id: 'wp_test', label: 'Test mark', x3d: -20, z3d: 10 }], exploredChunks: [] },
}

const browser = await chromium.launch({
  executablePath: process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const context = await browser.newContext({ viewport: { width: 1180, height: 757 }, reducedMotion: 'reduce' })
const page = await context.newPage()
page.setDefaultTimeout(55_000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
await page.addInitScript(({ key, fixture }) => {
  if (!sessionStorage.getItem('continuity')) {
    localStorage.setItem(key, JSON.stringify(fixture))
    localStorage.setItem('tideline_renderer_mode', '2d')
    sessionStorage.setItem('continuity', '1')
  }
  localStorage.setItem('tideline_graphics_prefs_v1', JSON.stringify({ quality: 'low', autoDetectDone: true }))
  localStorage.setItem('tideline_audio_prefs_v1', JSON.stringify({ reducedMotion: true }))
}, { key: SAVE_KEY, fixture })

const read = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SAVE_KEY)
const writers = () => page.evaluate(async (key) =>
  (await navigator.locks.query()).held.filter((l) => l.name === key + ':writer').map((l) => l.mode), SAVE_KEY)
// Everything a switch must not touch. Position is compared separately with a tolerance.
const durable = (s) => JSON.stringify({
  xp: s.player.xp, level: s.player.level, relics: s.player.relics, quests: s.quests, sites: s.discoveredSiteIds,
  unlocked: s.unlockedLocationIds, chapters: s.story.chapters, codex: s.story.unlockedCodexIds,
  waypoints: s.worldExpansion?.customWaypoints, investigation: s.investigation ?? null,
})
const settled = async (previous) => {
  await page.waitForFunction(({ key, stamp }) => JSON.parse(localStorage.getItem(key)).timestamp !== stamp,
    { key: SAVE_KEY, stamp: previous.timestamp })
  await page.waitForTimeout(900)
  return read()
}
const switchTo = async (mode) => {
  if (mode === '3d') return page.getByRole('button', { name: 'Switch to 3D Forest' }).click()
  await page.keyboard.press('g')
  const settings = page.getByRole('dialog', { name: 'Settings' })
  await settings.getByRole('button', { name: new RegExp(`^${mode}$`, 'i') }).click()
  if (await settings.isVisible()) await page.keyboard.press('Escape')
}

try {
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: /Continue Adventure/ }).click()
  await page.locator(flat).waitFor()
  const start = await settled(fixture)
  const base = durable(start)

  // Hold a movement key through the switch: the new renderer must start with no input held.
  await page.keyboard.down('d')
  await page.waitForTimeout(250)
  await switchTo('3d')
  await page.keyboard.up('d')
  await page.locator(forest).waitFor()
  await page.locator('.world-loading-badge').waitFor({ state: 'hidden' })
  assert.equal(await page.locator(flat).count(), 0, 'one renderer after switching to 3D')
  assert.equal(await page.locator(forest).count(), 1)
  const in3d = await settled(start)
  assert.equal(durable(in3d), base, 'progress and records unchanged by 2D → 3D')
  assert.deepEqual(await writers(), ['exclusive'])
  // The 2D hold moved the player a little before the switch; the 3D spawn keeps that place.
  assert.ok(Math.hypot(in3d.player.x - start.player.x, in3d.player.y - start.player.y) < 90, '3D keeps the 2D position')
  await page.waitForTimeout(1500)
  const still = await read()
  assert.ok(Math.hypot(still.player.x - in3d.player.x, still.player.y - in3d.player.y) < 4, 'no held input carried into 3D')

  await switchTo('2d')
  await page.locator(flat).waitFor()
  assert.equal(await page.locator(forest).count(), 0, 'one renderer after switching back to 2D')
  const back = await settled(still)
  assert.equal(durable(back), base, 'progress and records unchanged by 3D → 2D')
  assert.ok(Math.hypot(back.player.x - still.player.x, back.player.y - still.player.y) < 30, '2D keeps the 3D position')
  assert.deepEqual(await writers(), ['exclusive'])
  assert.equal(back.version, SAVE_VERSION)
  assert.deepEqual(errors, [])
  console.log('PASS forest 2D → 3D → 2D keeps position, progress, records and waypoints; one renderer, one exclusive writer, no carried input')
} finally {
  await browser.close()
}
