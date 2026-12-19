// First entry into the 3D forest (not a test). Median of N fresh profiles: time from pressing
// "Switch to 3D Forest" in the 2D forest until the 3D canvas is mounted and its loading badge is gone.
// SwiftShader software rendering on a local server — relative before/after numbers only, never a GPU or
// field figure. THROTTLE_KBPS / THROTTLE_RTT_MS emulate a slower link, as in measure-startup.mjs.
import { chromium } from 'playwright-core'
import { SAVE_KEY, SAVE_VERSION } from '../src/game/save/saveManager.ts'
import { createInitialStoryState } from '../src/game/story/storyManager.ts'

const url = process.env.TIDELINE_TEST_URL ?? 'http://127.0.0.1:3382/'
const runs = Number(process.argv[2] ?? 3)
const story = createInitialStoryState()
const fixture = {
  version: SAVE_VERSION, timestamp: 1, activeScreen: 'world',
  player: { x: 1180, y: 1180, xp: 0, level: 1, stamina: 100, relics: [] },
  quests: { activeQuestId: 'quest_sunken_gate', completedQuestIds: [], states: { quest_sunken_gate: 'active' } },
  discoveredSiteIds: [], unlockedLocationIds: [1],
  story: { ...story, openingCinematicCompleted: true, viewedCinematics: ['opening_prologue'] },
}
const browser = await chromium.launch({
  executablePath: process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const rows = []
for (let i = 0; i < runs; i++) {
  const context = await browser.newContext({ viewport: { width: 1180, height: 757 }, reducedMotion: 'reduce' })
  const page = await context.newPage()
  page.setDefaultTimeout(120_000)
  await page.addInitScript(({ key, fixture }) => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem(key, JSON.stringify(fixture))
      localStorage.setItem('tideline_renderer_mode', '2d')
      sessionStorage.setItem('seeded', '1')
    }
    localStorage.setItem('tideline_graphics_prefs_v1', JSON.stringify({ quality: 'low', autoDetectDone: true }))
  }, { key: SAVE_KEY, fixture })
  if (process.env.THROTTLE_KBPS) {
    const cdp = await context.newCDPSession(page)
    const bps = Number(process.env.THROTTLE_KBPS) * 1024 / 8
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: Number(process.env.THROTTLE_RTT_MS ?? 40), downloadThroughput: bps, uploadThroughput: bps })
  }
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: /Continue Adventure/ }).click()
  await page.locator('.forest-world-container > canvas.forest-canvas').waitFor()
  const t0 = Date.now()
  await page.getByRole('button', { name: 'Switch to 3D Forest' }).click()
  await page.locator('.forest-3d-container .forest-canvas canvas').waitFor()
  const mounted = Date.now() - t0
  await page.locator('.world-loading-badge').waitFor({ state: 'hidden' })
  rows.push({ mounted, ready: Date.now() - t0 })
  await context.close()
}
await browser.close()
const med = (k) => rows.map((r) => r[k]).sort((a, b) => a - b)[Math.floor(rows.length / 2)]
console.log(JSON.stringify({ runs, throttleKbps: Number(process.env.THROTTLE_KBPS ?? 0), canvasMountedMs: med('mounted'), sceneReadyMs: med('ready'), all: rows }))
