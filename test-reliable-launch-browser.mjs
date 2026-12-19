import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { SAVE_KEY, SAVE_VERSION } from './src/game/save/saveManager.ts'
import { SURVEY_CHART_ID } from './src/game/observatory/silentMeridian.ts'
import { createInitialStoryState, unlockCodexEntry } from './src/game/story/storyManager.ts'
import { restoreCampaignProgress } from './src/game/story/campaignProgress.ts'
import { createInitialAqueductSaveData } from './src/game/temple/aqueductTypes.ts'

const url = process.env.TIDELINE_TEST_URL ?? 'http://127.0.0.1:3021/'
const executablePath = process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium'
const swiftShader = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
const forest = '.forest-3d-container .forest-canvas canvas'
const flat = '.forest-world-container > canvas.forest-canvas'
const completed = ['site_sunken_gate', 'site_whispering_aqueduct', 'site_silent_reservoir']
const baseStory = unlockCodexEntry(createInitialStoryState(), SURVEY_CHART_ID)
const save = {
  version: SAVE_VERSION, timestamp: 1, activeScreen: 'world',
  player: { x: 920, y: 1680, xp: 1550, level: 6, stamina: 100,
    relics: ['Verdant Sluice Talisman', 'Prism of Still Waters', 'Core of the Deep Cistern'] },
  quests: { activeQuestId: null, completedQuestIds: completed,
    states: { quest_sunken_gate: 'completed', quest_whispering_aqueduct: 'completed', quest_silent_reservoir: 'completed' } },
  discoveredSiteIds: completed, unlockedLocationIds: [1, 2, 3, 4],
  story: { ...baseStory, currentChapterId: 'chapter_4', triggeredEvents: ['reservoir_restored'],
    chapters: { ...baseStory.chapters, prologue: 'completed', chapter_1: 'completed', chapter_2: 'completed',
      chapter_3: 'completed', chapter_4: 'available' } },
}

async function withPage(browser, options, run) {
  const { fixture = save, mode = '3d', fault, assetFailure = false, touch = false,
    viewport = { width: 1180, height: 757 } } = options
  const context = await browser.newContext({ viewport, hasTouch: touch, reducedMotion: 'reduce' })
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(30_000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    if (assetFailure) await page.route('**/arch.glb', route => route.abort(), { times: 1 })
    await page.addInitScript(({ key, fixture, mode, fault }) => {
      if (fixture) localStorage.setItem(key, JSON.stringify(fixture))
      localStorage.setItem('tideline_renderer_mode', mode)
      localStorage.setItem('tideline_graphics_prefs_v1', JSON.stringify({ quality: 'low', autoDetectDone: true }))
      localStorage.setItem('tideline_audio_prefs_v1', JSON.stringify({ reducedMotion: true }))
      const original = HTMLCanvasElement.prototype.getContext
      window.m1Contexts = 0
      if (fault === 'unsupported') Object.defineProperty(window, 'WebGL2RenderingContext', { value: undefined })
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        // Only fault the actual game canvas. Settings probes use detached canvases.
        if (kind !== 'webgl2' || !this.isConnected) return original.call(this, kind, ...args)
        const attempt = ++window.m1Contexts
        if (fault === 'context' && attempt === 1) return null
        const context = original.call(this, kind, ...args)
        if (fault === 'renderer' && attempt === 1 && context) {
          Object.defineProperty(context, 'getContextAttributes', {
            value: () => { throw new Error('Injected renderer initialization failure') },
          })
        }
        return context
      }
    }, { key: SAVE_KEY, fixture, mode, fault })
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
    await run(page)
    assert.deepEqual(errors, [], 'The game reported an uncaught page error')
  } finally {
    await context.close()
  }
}

const journal = page => page.getByRole('dialog', { name: 'Expedition Field Journal', exact: true })
const mapButton = page => page.getByTitle('Open Forest Expedition Map [M]', { exact: true })
const journalButton = page => page.getByTitle('Open Explorer Field Journal [J]', { exact: true })
const dossier = page => page.getByRole('dialog', { name: 'Mission Dossier: The Silent Reservoir' })
const investigate = page => page.getByRole('button', { name: /Investigate Ruin/i })

async function verifySave(page) {
  const { stored, held } = await page.evaluate(async key => ({
    stored: JSON.parse(localStorage.getItem(key)),
    held: (await navigator.locks.query()).held.filter(lock => lock.name === key + ':writer').length,
  }), SAVE_KEY)
  assert.equal(held, 1)
  assert.equal(stored.player.xp, save.player.xp)
  assert.deepEqual(stored.player.relics, save.player.relics)
  assert.deepEqual(stored.quests.completedQuestIds, completed)
  assert.equal(stored.story.currentChapterId, 'chapter_4')
  assert.equal(stored.story.chapters.chapter_3, 'completed')
  assert.equal(stored.story.unlockedCodexIds.filter(id => id === SURVEY_CHART_ID).length, 1)
}

async function atReadyForest(page) {
  await page.locator(forest).waitFor({ timeout: 55_000 })
  await page.locator('.world-loading-badge').waitFor({ state: 'hidden', timeout: 55_000 })
  assert.ok(await page.locator(forest).evaluate(canvas => Boolean(canvas.getContext('webgl2'))))
  assert.equal(await page.locator(flat).count(), 0)
}

async function hit(page, locator, touch = false) {
  // Never use locator.click/tap here. Their implicit scrolling masked the clipped dossier.
  await locator.waitFor()
  const point = await locator.evaluate(element => {
    const { x, y, width, height } = element.getBoundingClientRect()
    const cx = x + width / 2
    const cy = y + height / 2
    const target = document.elementFromPoint(cx, cy)
    return { x: cx, y: cy, isTarget: element.contains(target),
      actual: target?.getAttribute('title') ?? target?.className,
      inViewport: x >= 0 && y >= 0 && x + width <= innerWidth + 1 && y + height <= innerHeight + 1 }
  })
  assert.ok(point.inViewport && point.isTarget, `Cannot hit ${locator} at ${point.x},${point.y}, target: ${point.actual}`)
  if (touch) await page.touchscreen.tap(point.x, point.y)
  else await page.mouse.click(point.x, point.y)
}

async function verifyDossier(page) {
  await dossier(page).waitFor()
  const layout = await dossier(page).evaluate(dialog => {
    const rect = dialog.getBoundingClientRect()
    const body = dialog.querySelector('.dossier-body')
    return { inViewport: rect.top >= 0 && rect.bottom <= innerHeight && rect.left >= 0 && rect.right <= innerWidth,
      modal: dialog.matches(':modal'), focus: dialog.contains(document.activeElement),
      innerScroll: body.scrollHeight > body.clientHeight, pageScroll: window.scrollY,
      worldScroll: dialog.closest('.forest-world-container').scrollTop }
  })
  assert.ok(layout.inViewport && layout.modal && layout.focus)
  assert.equal(layout.pageScroll, 0)
  assert.equal(layout.worldScroll, 0)
  return layout
}

const disabled = await chromium.launch({ executablePath, args: ['--disable-webgl'] })
try {
  await withPage(disabled, { fixture: null }, async page => {
    await page.locator(flat).waitFor()
    await page.getByText(/WebGL 2.*Playing in 2D/).waitFor()
    await journalButton(page).waitFor()
    assert.equal(await page.locator(forest).count(), 0)
    console.log('PASS native WebGL-disabled Chromium starts a playable 2D game')
  })
} finally {
  await disabled.close()
}

const browser = await chromium.launch({ executablePath, args: swiftShader })
try {
  await withPage(browser, { mode: '2d', touch: true, viewport: { width: 350, height: 440 } }, async page => {
    await hit(page, investigate(page), true)
    const layout = await verifyDossier(page)
    assert.ok(layout.innerScroll, 'Short viewport leaves a scrollable dossier body')
    await hit(page, dossier(page).getByRole('button', { name: /Re-examine Conduit Matrix/i }), true)
    await page.locator('.puzzle-board').waitFor()
    await page.getByRole('button', { name: /Forest Wilderness/i }).click()
    await hit(page, investigate(page), true)
    await hit(page, dossier(page).getByRole('button', { name: 'Close dossier' }), true)
    await hit(page, page.getByTitle('Toggle Virtual Touch Controls'), true)
    await hit(page, page.getByRole('button', { name: /Act \[E\]/ }), true)
    await verifyDossier(page)
    await hit(page, dossier(page).getByRole('button', { name: 'Close dossier' }), true)
    await hit(page, journalButton(page), true)
    await hit(page, journal(page).getByRole('button', { name: 'Close journal' }), true)
    await journal(page).waitFor({ state: 'hidden' })
    await hit(page, mapButton(page), true)
    await page.getByRole('heading', { name: 'The Hidden Atlas', exact: true }).waitFor()
    console.log('PASS short touch viewport: visible and scrollable dossier, Journal, and unobstructed Map target')
  })

  await withPage(browser, { mode: '2d' }, async page => {
    const prompt = investigate(page)
    await prompt.focus()
    await page.keyboard.press('e')
    await verifyDossier(page)
    const coordinates = page.locator('.gps-readout').first()
    const before = await coordinates.innerText()
    await page.keyboard.down('w')
    await page.keyboard.press('j')
    await hit(page, dossier(page).getByRole('button', { name: 'Close dossier' }))
    assert.equal(await journal(page).count(), 0)
    assert.equal(await coordinates.innerText(), before)
    await page.keyboard.up('w')
    assert.ok(await prompt.evaluate(button => document.activeElement === button))
    await page.keyboard.press('e')
    await page.keyboard.press('Escape')
    await dossier(page).waitFor({ state: 'hidden' })
    await page.keyboard.down('w')
    await page.waitForFunction(previous => document.querySelector('.gps-readout').innerText !== previous, before)
    await page.keyboard.up('w')
    console.log('PASS keyboard focus restoration, Escape, exclusive input and movement after closing the dossier')
  })

  await withPage(browser, { fault: 'unsupported' }, async page => {
    await page.getByText(/does not support WebGL 2/).waitFor()
    assert.equal(await page.evaluate(() => window.m1Contexts), 0)
    assert.equal(await page.getByRole('button', { name: 'Retry 3D' }).count(), 0)
    await verifySave(page)
    console.log('PASS a missing WebGL 2 API skips game context allocation entirely')
  })

  for (const [fault, message] of [['context', /could not create a WebGL 2 context/], ['renderer', /3D scene could not finish loading/]]) {
    await withPage(browser, { fault }, async page => {
      await page.getByText(message).waitFor()
      await page.locator(flat).waitFor()
      await verifySave(page)
      if (fault === 'context') {
        await hit(page, page.getByRole('button', { name: 'Retry 3D', exact: true }))
        await atReadyForest(page)
        await verifySave(page)
      }
      console.log(`PASS ${fault} failure uses a distinct recovery state and preserves the save`)
    })
  }

  const checkpoint = {
    ...createInitialAqueductSaveData(), entered: true, stage: 'western_valves',
    checkpointId: 'west_chamber', westValves: [1, 0, 0], hintLevel: 1,
  }
  const aqueductSave = {
    ...save, activeScreen: 'aqueduct_temple', aqueductTemple: checkpoint,
    player: { ...save.player, xp: 300, level: 2, relics: save.player.relics.slice(0, 1) },
    quests: { activeQuestId: 'quest_whispering_aqueduct', completedQuestIds: completed.slice(0, 1),
      states: { quest_sunken_gate: 'completed', quest_whispering_aqueduct: 'active' } },
    discoveredSiteIds: completed.slice(0, 2), unlockedLocationIds: [1, 2],
    story: { ...createInitialStoryState(), currentChapterId: 'chapter_2', triggeredEvents: ['aqueduct_entered'],
      chapters: { ...createInitialStoryState().chapters, prologue: 'completed', chapter_1: 'completed',
        chapter_2: 'in_progress' } },
  }
  await withPage(browser, { fixture: aqueductSave, assetFailure: true }, async page => {
    await page.getByText(/3D scene could not finish loading.*Retry 3D to resume the underground expedition/).waitFor()
    await page.waitForFunction(key => JSON.parse(localStorage.getItem(key)).timestamp > 1, SAVE_KEY)
    const durable = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_KEY)
    const inFallback = await durable()
    assert.equal(inFallback.activeScreen, 'aqueduct_temple')
    assert.equal(inFallback.story.currentChapterId, restoreCampaignProgress(aqueductSave).story.currentChapterId)
    assert.deepEqual(inFallback.aqueductTemple, checkpoint)
    await hit(page, page.getByRole('button', { name: 'Retry 3D', exact: true }))
    await page.getByRole('region', { name: 'The Whispering Aqueduct' }).waitFor()
    await page.locator('.world-loading-badge').waitFor({ state: 'hidden', timeout: 55_000 })
    assert.equal(await page.locator(flat).count(), 0)
    assert.equal(await page.locator(forest).count(), 0)
    assert.deepEqual((await durable()).aqueductTemple, checkpoint)
    await page.keyboard.press('g')
    await page.getByRole('button', { name: /^2d$/i }).click()
    await page.getByText(/Switch to 3D to resume it/).waitFor()
    assert.deepEqual((await durable()).aqueductTemple, checkpoint)
    console.log('PASS an interrupted asset load preserves the Aqueduct checkpoint, retry resumes it, and its Settings can switch to 2D')
  })

  await withPage(browser, { fixture: { ...aqueductSave, activeScreen: 'world' }, mode: '2d' }, async page => {
    await hit(page, investigate(page))
    await verifyDossier(page)
    await dossier(page).getByText(/Complete the Whispering Aqueduct/).waitFor()
    assert.ok(await dossier(page).getByRole('button', { name: /Expedition locked/i }).isDisabled())
    console.log('PASS the visible pre-Aqueduct dossier explains and enforces the existing lock')
  })

  await withPage(browser, {}, async page => {
    await atReadyForest(page)
    await hit(page, investigate(page))
    await verifyDossier(page)
    await hit(page, dossier(page).getByRole('button', { name: 'Close dossier' }))
    await hit(page, mapButton(page))
    const overlay = page.getByRole('dialog', { name: 'Archaeological World Map' })
    await overlay.waitFor()
    await page.keyboard.press('Escape')
    await overlay.waitFor({ state: 'hidden' })
    await hit(page, journalButton(page))
    await journal(page).waitFor()
    await page.keyboard.press('j')
    await journal(page).waitFor({ state: 'hidden' })

    await page.keyboard.press('g')
    const settings = page.getByRole('dialog', { name: 'Settings' })
    await settings.getByRole('button', { name: /^2d$/i }).click()
    await page.locator(flat).waitFor()
    assert.equal(await page.locator(forest).count(), 0)
    await verifySave(page)
    await hit(page, page.getByRole('button', { name: 'Switch to 3D Forest' }))
    await atReadyForest(page)
    await page.locator(forest).evaluate(canvas => {
      canvas.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()
    })
    await page.getByText(/lost the 3D graphics context/).waitFor()
    await page.locator(flat).waitFor()
    assert.equal(await page.locator(forest).count(), 0)
    await verifySave(page)
    console.log('PASS supported 3D, dossier and modal navigation, 3D to 2D to 3D, and real context-loss fallback')
  })

} finally {
  await browser.close()
}
