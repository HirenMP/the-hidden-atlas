// Fresh-campaign acceptance attempt (overnight Stage 7; not a regression suite). It starts from an empty
// profile and plays forward through the real UI only, with no save fixtures, no storage writes and no
// route patches, until a step it cannot perform. It then prints the exact point reached and the save at
// that point. Puzzle boards are turned to an authored solution found by the game's own water simulation,
// one tile click at a time, as a player would. 2D renderer, headless Chromium.
import { chromium } from 'playwright-core'
import { puzzleLevels } from '../src/game/puzzleLevels.ts'
import { simulateWater } from '../src/game/puzzleLogic.ts'
import { SAVE_KEY } from '../src/game/save/saveManager.ts'

const url = process.env.TIDELINE_TEST_URL ?? 'http://127.0.0.1:3382/'
const shots = process.env.CAPTURES
const browser = await chromium.launch({ executablePath: process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium', args: ['--disable-gpu'] })
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
await context.addInitScript(() => localStorage.setItem('tideline_renderer_mode', '2d'))
const page = await context.newPage()
page.setDefaultTimeout(30_000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const steps = []
const save = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), SAVE_KEY)
const summary = (s) => s && ({
  xp: s.player.xp, level: s.player.level, relics: s.player.relics, chapter: s.story?.currentChapterId,
  completed: s.quests.completedQuestIds, unlocked: s.unlockedLocationIds,
})
async function step(name, run) {
  try {
    await run()
    steps.push({ step: name, ok: true, save: summary(await save()) })
    console.log(`REACHED ${name}`)
  } catch (error) {
    steps.push({ step: name, ok: false, error: String(error.message).split('\n')[0] })
    if (shots) await page.screenshot({ path: `${shots}/fresh-stop.jpg`, type: 'jpeg', quality: 70 })
    throw error
  }
}

async function solve(boardId) {
  const authored = puzzleLevels.find((level) => level.id === boardId)
  const level = structuredClone(authored)
  const movable = level.tiles.filter(({ tile }) => !tile.fixed && tile.kind !== 'empty')
  const search = (i) => {
    if (i === movable.length) return simulateWater(level).success
    for (let r = 0; r < 4; r++) { movable[i].tile.rotation = r; if (search(i + 1)) return true }
    return false
  }
  if (!search(0)) throw new Error(`no solution for ${boardId}`)
  await page.locator('.puzzle-board').waitFor()
  const tiles = page.locator('.puzzle-board .puzzle-tile')
  for (const { row, col, tile } of movable) {
    const index = row * level.cols + col
    const turns = (tile.rotation - authored.tiles[index].tile.rotation + 4) % 4
    for (let i = 0; i < turns; i++) await tiles.nth(index).click()
  }
}

// After a restoration, dismiss whatever the game presents (relic, discovery, chapter) until play resumes.
async function settle() {
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(700)
    const next = page.getByRole('button', { name: /^(Continue|Continue Expedition|Return to (the )?(Forest|Expedition)|Close|Collect|Claim|Acknowledge|Move to Next Section)/i })
    const visible = await next.first().isVisible().catch(() => false)
    if (!visible) {
      if (await page.locator('.forest-canvas').first().isVisible().catch(() => false)) return
      continue
    }
    await next.first().click().catch(() => {})
  }
}

async function launch(site, boardId) {
  // "Move to Next Section" after a restoration already opens the next dossier; follow it when it does.
  const briefing = page.getByRole('button', { name: /View Mission Briefing/i })
  if (await briefing.isVisible().catch(() => false)) {
    await briefing.click()
    await page.getByRole('button', { name: /Start Mission/i }).click()
    await solve(boardId)
    await page.getByRole('button', { name: 'Release the Water' }).click()
    return
  }
  await page.keyboard.press('m')
  const open = page.getByRole('button', { name: /Open the Forest Basin/ })
  const survey = page.getByRole('region', { name: 'Survey map of the Forest Basin' })
  await open.or(survey).first().waitFor()
  if (await open.isVisible()) await open.click()
  await survey.waitFor()
  await page.locator('.an-list--index').getByRole('button', { name: new RegExp(site, 'i') }).click()
  await page.getByRole('button', { name: /Open dossier/ }).click()
  await page.getByRole('button', { name: /View Mission Briefing/i }).click()
  await page.getByRole('button', { name: /Start Mission/i }).click()
  await solve(boardId)
  await page.getByRole('button', { name: 'Release the Water' }).click()
}

let stoppedAt = null
try {
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await step('fresh Home shows Start Expedition', () => page.getByRole('button', { name: /Start Expedition/ }).waitFor())
  await step('Start Expedition enters the forest', async () => {
    await page.getByRole('button', { name: /Start Expedition/ }).click()
    await page.locator('.forest-canvas').first().waitFor()
    await page.waitForFunction((key) => localStorage.getItem(key) !== null, SAVE_KEY)
  })
  await step('Chapter 1: Sunken Gate restored', async () => {
    await launch('Sunken Gate', 'sunken-gate')
    await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key)).quests.completedQuestIds.includes('site_sunken_gate'), SAVE_KEY)
    await settle()
  })
  await step('Chapter 2: Whispering Aqueduct restored', async () => {
    await launch('Whispering Aqueduct', 'whispering-aqueduct')
    await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key)).quests.completedQuestIds.includes('site_whispering_aqueduct'), SAVE_KEY)
    await settle()
  })
  await step('Chapter 3: Silent Reservoir restored', async () => {
    await launch('Silent Reservoir', 'silent-reservoir')
    await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key)).quests.completedQuestIds.includes('site_silent_reservoir'), SAVE_KEY)
    await settle()
  })
  await step('Chapter 4: Forbidden Threshold mission starts', async () => {
    const briefing = page.getByRole('button', { name: /View Mission Briefing/i })
    if (!(await briefing.isVisible().catch(() => false))) {
      await page.keyboard.press('m')
      const open = page.getByRole('button', { name: /Open the Forest Basin/ })
      const survey = page.getByRole('region', { name: 'Survey map of the Forest Basin' })
      await open.or(survey).first().waitFor()
      if (await open.isVisible()) await open.click()
      await page.locator('.an-list--index').getByRole('button', { name: /Forbidden Threshold/i }).click()
      await page.getByRole('button', { name: /Open dossier/ }).click()
    }
    await briefing.click()
    await page.getByRole('button', { name: /Start Mission|Follow the southern overflow/i }).click()
    await page.locator('.forest-canvas').first().waitFor()
    if (shots) await page.screenshot({ path: `${shots}/fresh-chapter4.jpg`, type: 'jpeg', quality: 70 })
  })
  stoppedAt = 'Chapter 4 route begun in the field; the Threshold, Observatory and Last Sanctuary are physical walking and mechanism routes this script does not drive'
} catch (error) {
  stoppedAt = `${steps.at(-1).step}: ${steps.at(-1).error ?? error.message}`
} finally {
  console.log(JSON.stringify({ stoppedAt, errors, steps }, null, 2))
  await browser.close()
}
