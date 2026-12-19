// Discovery experience in Chromium against the production preview (2D renderer).
// Fixtures are rebuilt by the game's own restore logic (test-investigation-fixtures.mjs); the
// notices are raised by real gameplay: the crossing-return match in the Sanctuary and the Silent
// Reservoir puzzle. Set TIDELINE_TEST_URL; CAPTURES=dir writes screenshots.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { DISCOVERY_SITES_PHASE1 } from './src/game/engine/forestMap.ts'
import { puzzleLevels } from './src/game/puzzleLevels.ts'
import { simulateWater } from './src/game/puzzleLogic.ts'
import { SAVE_KEY } from './src/game/save/saveManager.ts'
import { CODEX_ENTRIES } from './src/game/story/storyData.ts'
import { createInitialStoryState, unlockCodexEntry } from './src/game/story/storyManager.ts'
import { SURVEY_CHART_ID } from './src/game/observatory/silentMeridian.ts'
import { catalogue } from './src/components/journal/catalogue.ts'
import { completed, completedV4, partial, settle, titleOf, url } from './test-investigation-fixtures.mjs'

const captures = process.env.CAPTURES
const browser = await chromium.launch({
  executablePath: process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const results = []
const pass = (msg) => { results.push(msg); console.log('PASS', msg) }
const only = process.env.ONLY?.split(',')
const run = async (name, fn) => { if (!only || only.includes(name)) await fn() }

async function setup(save, { viewport = { width: 1280, height: 800 }, touch = false, reducedMotion = 'no-preference' } = {}) {
  const context = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, reducedMotion, deviceScaleFactor: captures ? 2 : 1 })
  const page = await context.newPage()
  page.setDefaultTimeout(40_000)
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  await page.addInitScript(({ key, raw }) => {
    if (raw && localStorage.getItem(key) === null) localStorage.setItem(key, raw)
    localStorage.setItem('tideline_renderer_mode', '2d')
    localStorage.setItem('tideline_graphics_prefs_v1', JSON.stringify({ quality: 'low', autoDetectDone: true }))
  }, { key: SAVE_KEY, raw: save ? JSON.stringify(save) : null })
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  return { context, page }
}
const stored = (page) => page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)
const read = async (page) => JSON.parse(await stored(page))
const journal = (page) => page.locator('dialog.hj-dialog[open]')
const inspector = (page) => journal(page).locator('article.dx')
const notice = (page) => page.locator('aside.dx-notice')
const shot = async (page, name) => {
  if (!captures) return
  await page.waitForTimeout(400) // let entry animations settle so the capture shows the resting state
  await page.screenshot({ path: `${captures}/${name}.png` })
}
async function homeJournal(page) {
  await page.getByRole('dialog', { name: 'Adventure Home' }).waitFor()
  await page.getByRole('button', { name: /^03\s*Journal|Journal/ }).first().click()
  await journal(page).waitFor()
  return journal(page)
}
async function continueGame(page) {
  await page.getByRole('button', { name: /Continue Adventure|Start Expedition/ }).first().click()
}
async function inspectFromTab(j, tab, title) {
  await j.getByRole('tab', { name: tab }).click()
  await j.getByRole('button', { name: `Inspect: ${title}`, exact: true }).click()
  await j.locator('article.dx h2', { hasText: title }).waitFor()
}
async function sizes(locator) {
  return locator.evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => {
    const r = e.getBoundingClientRect()
    return { name: e.textContent.trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }
  }))
}
const steps = ['1 Observation', /^2 Inspection/, '3 Interpretation', '4 Journal record', '5 Further investigation']
async function assertSteps(j) {
  const heads = await j.locator('article.dx .dx-step > h3').allTextContents()
  assert.equal(heads.length, 5)
  steps.forEach((s, i) => (typeof s === 'string' ? assert.equal(heads[i].replace(/(\d)/, '$1 ').replace(/\s+/g, ' ').trim(), s) : assert.match(heads[i], s)))
}

// Reservoir fixture (chapter 2 complete, standing at the Silent Reservoir), from the continuity suite.
const reservoirSite = DISCOVERY_SITES_PHASE1.find((s) => s.id === 'site_silent_reservoir').worldPosition
const reservoirFixture = {
  version: 4, timestamp: 1, activeScreen: 'world',
  player: { ...reservoirSite, stamina: 100, xp: 800, level: 3, relics: ['Verdant Sluice Talisman', 'Prism of Still Waters'] },
  quests: { states: { quest_sunken_gate: 'completed', quest_whispering_aqueduct: 'completed' }, activeQuestId: null,
    completedQuestIds: ['site_sunken_gate', 'site_whispering_aqueduct'] },
  unlockedLocationIds: [1, 2], discoveredSiteIds: ['site_sunken_gate'],
  story: unlockCodexEntry(createInitialStoryState(), SURVEY_CHART_ID),
}
async function rotateToSolution(page, boardId) {
  const authored = puzzleLevels.find((level) => level.id === boardId)
  const level = structuredClone(authored)
  const movable = level.tiles.filter(({ tile }) => !tile.fixed && tile.kind !== 'empty')
  const find = (i) => {
    if (i === movable.length) return simulateWater(level).success
    for (let r = 0; r < 4; r++) { movable[i].tile.rotation = r; if (find(i + 1)) return true }
    return false
  }
  assert.ok(find(0))
  const tiles = page.locator('.puzzle-board .puzzle-tile')
  for (const { row, col, tile } of movable) {
    const index = row * level.cols + col
    const turns = (tile.rotation - authored.tiles[index].tile.rotation + 4) % 4
    for (let i = 0; i < turns; i++) await tiles.nth(index).click()
  }
}
// Chapter 5, standing at the record gallery with the crossing return not yet matched.
const galleryFixture = (() => {
  const s = structuredClone(completedV4)
  delete s.silentMeridian
  s.sanctuary = { version: 1, entered: true, allocations: true, crossingReturn: false, completed: false,
    rotations: {}, room: 'sanctuary', checkpoint: 'gallery', floodMarks: false }
  const out = settle(s)
  out.version = 5
  return out
})()

try {
  // B1. Fresh expedition: the only record is the default one; inspection is reachable and inert.
  await run('fresh', async () => {
    const { context, page } = await setup(null)
    const j = await homeJournal(page)
    const latest = j.locator('.dx-latest li')
    assert.equal(await latest.count(), 1)
    assert.match(await latest.innerText(), /The Founding of the Aqualiths/i)
    await j.getByRole('button', { name: 'Inspect: The Founding of the Aqualiths' }).click()
    await inspector(page).waitFor()
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'dx-title')
    await assertSteps(j)
    const head = await j.locator('.dx-head').innerText()
    assert.match(head, /HA-HIS-003/i)
    assert.match(head, /Historical account/i)
    assert.match(head, /Routine record/i)
    assert.match(head, /Compiled from/i)
    assert.match(head, /Not real-world archaeology/i)
    assert.match(await j.locator('.dx-unknown').innerText(), /primary sources/i)
    await j.getByRole('button', { name: /Back to Historical accounts/ }).click()
    await j.locator('#hj-insp-history_aqualith_founding').waitFor()
    await page.waitForFunction(() => document.activeElement?.id === 'hj-insp-history_aqualith_founding')
    await j.getByRole('tab', { name: 'Observations' }).click()
    assert.equal(await j.locator('button[id^="hj-insp-"]').count(), 0)
    assert.equal(await stored(page), null, 'reading the Journal before starting writes nothing')
    assert.deepEqual(page.errors, [])
    await context.close()
    pass('fresh expedition: one default record, five-step inspection, focus returns to Inspect, nothing written')
  })

  // B2. Completed campaign: all 58 records inspect without writing; canon and ending replay intact.
  await run('completed', async () => {
    const { context, page } = await setup(completed)
    const j = await homeJournal(page)
    const before = await stored(page)
    const save = JSON.parse(before)
    assert.equal(save.version, 6)
    assert.equal(save.player.xp, 2550)
    assert.equal(save.player.level, 9)
    assert.equal(save.player.relics.length, 5)
    assert.deepEqual(save.sanctuary.ending, { version: 1, outcome: 'living_water', presentation: 'seen' })
    assert.deepEqual(save.sanctuary.records, ['roots', 'spill', 'lower', 'cap', 'basin'])
    assert.ok(save.story.unlockedCodexIds.includes('history_crossing_record'))
    assert.deepEqual(save.silentMeridian, completed.silentMeridian)
    let inspected = 0
    for (const tab of ['Observations', 'Inscriptions', 'Relics', 'History']) {
      await j.getByRole('tab', { name: tab }).click()
      const ids = await j.locator('button[id^="hj-insp-"]').evaluateAll((els) => els.map((e) => e.id.slice(8)))
      for (const id of ids) {
        await j.locator(`#hj-insp-${id}`).click()
        await inspector(page).waitFor()
        assert.match(await j.locator('.dx-head').innerText(), new RegExp(catalogue[id]))
        await j.locator('.dx-back').click()
        await j.locator(`#hj-insp-${id}`).waitFor()
        inspected++
      }
    }
    assert.equal(inspected, completed.story.unlockedCodexIds.length)
    assert.equal(await stored(page), before, 'inspecting every record writes nothing')

    await inspectFromTab(j, 'Observations', titleOf(SURVEY_CHART_ID))
    await j.locator('.dx-fig canvas').waitFor()
    const chart = await inspector(page).innerText()
    assert.match(chart, /Major discovery/i)
    assert.match(chart, /Scientific and engineering observation/i)
    assert.match(chart, /UNRESOLVED\s*Its destination remains unknown\./i)
    assert.match(chart, /POSSIBILITY RECORDED · NOT ESTABLISHED\s*The northwest bearing may lead/i)
    assert.match(chart, /Where does the 315° survey line lead\?/i)
    await shot(page, 'discovery-desktop-survey-chart')

    await inspectFromTab(j, 'History', 'The Great Silence · The Crossing Record')
    const crossing = await inspector(page).innerText()
    for (const label of ['DIRECTLY OBSERVED', 'RECORDED BY THE WARDENS', 'THE EXPLORER’S OWN INFERENCE', 'UNRESOLVED']) {
      assert.ok(crossing.toUpperCase().includes(label), label)
    }
    assert.match(crossing, /The closing record of the Forest Basin campaign/i)
    await shot(page, 'discovery-desktop-crossing-record')

    await inspectFromTab(j, 'Inscriptions', 'The Last Closing Order')
    assert.match(await inspector(page).innerText(), /Line 1 of 3/i)
    await j.getByRole('button', { name: 'Compare with Reading the Flood Marks' }).click()
    const compare = j.locator('.dx-compare')
    await compare.waitFor()
    assert.match(await compare.innerText(), /HA-HIS-001/i)
    assert.match(await compare.innerText(), /The surviving measurements help explain/i)
    assert.equal(await j.getByRole('button', { name: 'Compare with Reading the Flood Marks' }).getAttribute('aria-expanded'), 'true')
    await j.locator('.dx-compare').getByRole('button', { name: 'Inspect Reading the Flood Marks' }).click()
    await j.locator('article.dx h2', { hasText: 'Reading the Flood Marks' }).waitFor()

    await inspectFromTab(j, 'Inscriptions', 'Crossing Allocations')
    assert.equal(await j.locator('.dx-roster tbody tr').count(), 3)

    await inspectFromTab(j, 'Relics', 'Verdant Sluice Talisman')
    assert.match(await j.locator('.dx-lens__count').innerText(), /Feature 1 of 2/i)
    await j.getByRole('button', { name: 'Next feature' }).click()
    assert.match(await j.locator('.dx-lens__count').innerText(), /Feature 2 of 2/i)
    assert.ok(await j.getByRole('button', { name: 'Next feature' }).isDisabled())
    assert.match(await j.locator('.dx-unknown').innerText(), /Dimensions, mass, material analysis/i)
    await shot(page, 'discovery-desktop-relic')
    await inspectFromTab(j, 'Relics', 'Aqualith Current Sigil (Prism of Still Waters)')
    assert.match(await inspector(page).innerText(), /Relic memory — The Rivers Beneath/i)

    await j.getByRole('tab', { name: 'Chronicle' }).click()
    await j.getByRole('button', { name: 'Replay ending' }).waitFor()
    assert.equal(await stored(page), before)
    assert.deepEqual(page.errors, [])
    await context.close()
    pass(`completed campaign: every recorded record (${completed.story.unlockedCodexIds.length}) inspected with no write; 2,550 XP, level 9, five relics, five Gallery records, Crossing Record, ending replay and the unresolved 315° bearing intact`)
  })

  // B2b. Every one of the 58 catalogue records, recorded in one expedition, inspects cleanly.
  await run('catalogue', async () => {
    const full = structuredClone(completed)
    full.story.unlockedCodexIds = [...new Set([...full.story.unlockedCodexIds, ...CODEX_ENTRIES.map((e) => e.id)])]
    const { context, page } = await setup(full)
    const j = await homeJournal(page)
    const before = await stored(page)
    const seen = new Set()
    for (const tab of ['Observations', 'Inscriptions', 'Relics', 'History']) {
      await j.getByRole('tab', { name: tab }).click()
      const ids = await j.locator('button[id^="hj-insp-"]').evaluateAll((els) => els.map((e) => e.id.slice(8)))
      for (const id of ids) {
        await j.locator(`#hj-insp-${id}`).click()
        const head = await j.locator('.dx-head').textContent()
        assert.ok(head.includes(catalogue[id]), `${id} shows ${catalogue[id]}`)
        assert.equal(await j.locator('article.dx .dx-step').count(), 5)
        seen.add(catalogue[id])
        await j.locator('.dx-back').click()
        await j.locator(`#hj-insp-${id}`).waitFor()
      }
    }
    assert.equal(seen.size, 58)
    assert.equal(await stored(page), before)
    assert.deepEqual(page.errors, [])
    await context.close()
    pass('all 58 catalogue numbers inspect with five steps and no write')
  })

  // B3. Partial expedition: locked records never reach the page, its labels or its search.
  await run('concealment', async () => {
    const { context, page } = await setup(partial)
    const j = await homeJournal(page)
    const locked = CODEX_ENTRIES.filter((e) => !partial.story.unlockedCodexIds.includes(e.id))
    const html = []
    html.push(await j.innerHTML())
    for (const tab of ['Observations', 'Inscriptions', 'Relics', 'History']) {
      await j.getByRole('tab', { name: tab }).click()
      html.push(await j.innerHTML())
      const ids = await j.locator('button[id^="hj-insp-"]').evaluateAll((els) => els.map((e) => e.id.slice(8)))
      for (const id of ids) {
        assert.ok(partial.story.unlockedCodexIds.includes(id), `${id} is offered for inspection but not recorded`)
        await j.locator(`#hj-insp-${id}`).click()
        await inspector(page).waitFor()
        for (const button of await j.locator('article.dx button[aria-expanded]').all()) await button.click()
        html.push(await j.innerHTML())
        await j.locator('.dx-back').click()
      }
    }
    const all = html.join('\n')
    for (const e of locked) {
      // Location names can coincide with recorded place names (e.g. "The Last Sanctuary"), so
      // check the parts only a recorded entry would show: its id, description and significance.
      assert.ok(!all.includes(`hj-insp-${e.id}`), `${e.id} leaked an Inspect control`)
      assert.ok(!all.includes(e.description.slice(0, 48)), `${e.id} description leaked`)
      assert.ok(!all.includes(e.historicalSignificance.slice(0, 48)), `${e.id} significance leaked`)
    }
    await j.getByRole('searchbox').fill(titleOf('codex_last_closing_order'))
    await j.getByText(/Nothing recorded matches/).waitFor()
    assert.deepEqual(page.errors, [])
    await context.close()
    pass(`partial expedition: ${locked.length} locked records stay out of the markup, labels, comparisons and search`)
  })

  // B4. Evidence Board: inspection feeds the comparison table and inquiry list, verifies nothing.
  await run('board', async () => {
    const { context, page } = await setup(partial)
    const j = await homeJournal(page)
    const before = await stored(page)
    await inspectFromTab(j, 'Inscriptions', 'Crossing Allocations')
    const text = await inspector(page).innerText()
    assert.match(text, /Did every group assigned to the high crossing arrive\?/i)
    assert.match(text, /OPEN LINE OF INQUIRY · NOT YET TESTED/i)
    const toggle = j.getByRole('button', { name: 'On table: Crossing Allocations', exact: true })
    await toggle.click()
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true')
    await j.getByRole('status').filter({ hasText: /Nothing is verified until you test a reading/ }).waitFor()
    await j.getByRole('button', { name: 'Open the workbench' }).click()
    await j.locator('.hj-wb__card', { hasText: 'Crossing Allocations' }).waitFor()
    await inspectFromTab(j, 'Inscriptions', 'Crossing Allocations')
    assert.equal(await j.getByRole('button', { name: 'On table: Crossing Allocations', exact: true }).getAttribute('aria-pressed'), 'true')
    await j.getByRole('button', { name: 'Open lines of inquiry' }).click()
    await j.getByRole('heading', { name: 'Did every group assigned to the high crossing arrive?' }).waitFor()
    assert.equal(await stored(page), before, 'placing a record on the table and opening inquiries writes nothing')
    assert.equal((await read(page)).investigation, undefined, 'no deduction or hypothesis was created')
    assert.deepEqual(page.errors, [])
    await context.close()
    pass('Evidence Board: inspection places records on the session table and opens inquiries without verifying or writing anything')
  })

  // B5. Escape precedence in 2D play: a modal Journal owns Escape even when focus has left it.
  await run('escape', async () => {
    const { context, page } = await setup(partial)
    await continueGame(page)
    await page.getByTitle('Open Explorer Field Journal [J]', { exact: true }).waitFor()
    await page.keyboard.press('j')
    await journal(page).waitFor()
    await inspectFromTab(journal(page), 'Inscriptions', 'Crossing Allocations')
    await page.keyboard.press('Tab')
    await page.evaluate(() => (document.activeElement)?.blur())
    assert.equal(await page.evaluate(() => document.activeElement === document.body), true)
    await page.keyboard.press('Escape')
    await journal(page).waitFor({ state: 'hidden' })
    assert.equal(await page.getByRole('dialog', { name: 'Expedition paused' }).count(), 0, 'Escape closed the Journal and did not open Pause')
    await page.keyboard.press('Escape')
    await page.getByRole('dialog', { name: 'Expedition paused' }).waitFor()
    await page.getByRole('button', { name: 'Resume' }).click()
    await page.getByRole('dialog', { name: 'Expedition paused' }).waitFor({ state: 'hidden' })
    assert.deepEqual(page.errors, [])
    await context.close()
    pass('Escape with focus on the page closes the open Journal instead of opening Pause; with nothing open it still pauses')
  })

  // B6. Routine notice from real play, 390 px touch, reduced motion; waits for the panel, then leaves.
  await run('routine', async () => {
    const { context, page } = await setup(galleryFixture, { viewport: { width: 390, height: 844 }, touch: true, reducedMotion: 'reduce' })
    await continueGame(page)
    const prompt = page.getByRole('button', { name: /Compare the crossing return/ })
    await prompt.waitFor()
    await prompt.tap()
    const panel = page.getByRole('dialog', { name: 'Crossing Return', exact: true })
    await panel.waitFor()
    await panel.getByLabel('21 people crossed').selectOption('Wave')
    await panel.getByLabel('14 people crossed').selectOption('Root')
    await panel.getByLabel('9 people crossed').selectOption('Steps')
    const xpBefore = (await read(page)).player.xp
    await panel.getByRole('button', { name: 'Match the ward seals' }).tap()
    await panel.getByText(/All listed groups reached/).waitFor()
    await page.waitForTimeout(700)
    assert.equal(await notice(page).count(), 0, 'no notice behind an open modal panel')
    await page.getByRole('button', { name: 'Close expedition panel' }).tap()
    await notice(page).waitFor()
    const text = await notice(page).innerText()
    assert.match(text, /Recorded in the Journal · Inscription/i)
    assert.match(text, /HA-INS-002/i)
    assert.match(text, /Seli’s Crossing Return/i)
    assert.equal(await notice(page).evaluate((n) => getComputedStyle(n).animationName), 'none')
    for (const b of await sizes(notice(page).locator('button'))) assert.ok(b.h >= 44 && b.w >= 44, JSON.stringify(b))
    const box = await notice(page).boundingBox()
    assert.ok(box.x >= 0 && box.x + box.width <= 390)
    assert.equal(await page.evaluate(() => document.activeElement?.closest('.dx-notice')), null, 'the notice does not take focus')
    await page.locator('.dx-sr').filter({ hasText: 'Recorded in the Journal: Seli’s Crossing Return.' }).waitFor()
    await shot(page, 'discovery-mobile-routine-notice')
    await notice(page).waitFor({ state: 'hidden', timeout: 12_000 })
    const save = await read(page)
    assert.equal(save.player.xp, xpBefore, 'recording the return awards no XP twice')
    assert.equal(save.story.unlockedCodexIds.filter((id) => id === 'codex_crossing_return').length, 1)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await continueGame(page)
    await page.getByRole('button', { name: /Journal/ }).first().waitFor()
    await page.waitForTimeout(1500)
    assert.equal(await notice(page).count(), 0, 'restored records never raise a notice')
    await page.getByRole('button', { name: 'Journal [J]' }).tap()
    await journal(page).waitFor()
    assert.match(await journal(page).locator('.dx-latest li').first().innerText(), /Seli’s Crossing Return/i)
    for (const b of await sizes(journal(page).locator('.dx-latest button'))) assert.ok(b.h >= 44, JSON.stringify(b))
    await journal(page).getByRole('button', { name: 'Inspect: Seli’s Crossing Return' }).tap()
    await inspector(page).waitFor()
    const pageEl = journal(page).locator('.hj-page')
    assert.ok(await pageEl.evaluate((e) => e.scrollWidth <= e.clientWidth + 1), 'no horizontal overflow at 390 px')
    const touch = await sizes(journal(page).locator('article.dx button'))
    for (const b of touch) assert.ok(b.h >= 44, JSON.stringify(b))
    await shot(page, 'discovery-mobile-inspection')
    assert.deepEqual(page.errors, [])
    await context.close()
    pass('routine notice: raised by the crossing-return match only after the panel closed, 44 px touch controls, no animation under reduced motion, auto-dismissed, never re-raised after reload; inspection fits 390 px')
  })

  // B7. Major notice from the Silent Reservoir: persists, Inspect pauses play, reward granted once.
  await run('major', async () => {
    const { context, page } = await setup(reservoirFixture)
    await continueGame(page)
    await page.getByRole('button', { name: /Investigate/i }).first().waitFor()
    await page.keyboard.press('e')
    const dossier = page.getByRole('dialog', { name: 'Mission Dossier: The Silent Reservoir' })
    await dossier.getByRole('button', { name: /Descend & Align Conduits/i }).click()
    await page.locator('.puzzle-board').waitFor()
    await rotateToSolution(page, 'silent-reservoir')
    await page.getByRole('button', { name: 'Release the Water' }).click()
    await page.getByRole('button', { name: /Move to Next Section/i }).waitFor()
    await notice(page).waitFor()
    const text = await notice(page).innerText()
    assert.match(text, /Major discovery · Scientific and engineering observation/i)
    assert.match(text, /HA-OBS-001/i)
    assert.match(text, /The Southern Overflow/i)
    assert.equal(await notice(page).evaluate((n) => getComputedStyle(n).animationName), 'dx-notice-in')
    await shot(page, 'discovery-desktop-major-notice')
    await page.waitForTimeout(9500)
    assert.equal(await notice(page).count(), 1, 'a major notice waits for the player')
    const awarded = await read(page)
    assert.equal(awarded.player.xp, 1550)
    await notice(page).getByRole('button', { name: 'Inspect' }).click()
    await inspector(page).waitFor()
    assert.equal(await page.locator('dialog[open]').count(), 1, 'Inspect opens one modal only (no Pause underneath)')
    assert.equal(await journal(page).locator('#dx-title').innerText(), 'The Southern Overflow')
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'dx-title')
    assert.match(await journal(page).locator('.dx-head').innerText(), /Result of the Silent Reservoir restoration/i)
    await shot(page, 'discovery-desktop-major-inspection')
    // J closes the inspection Journal and nothing else opens in its place.
    await page.keyboard.press('j')
    await journal(page).waitFor({ state: 'hidden' })
    await page.waitForTimeout(300)
    assert.equal(await page.locator('dialog[open]').count(), 0)
    // An ordinary autosave may refresh the timestamp; the progression it carries must be unchanged.
    const untimed = (save) => ({ ...save, timestamp: 0 })
    assert.deepEqual(untimed(await read(page)), untimed(awarded), 'inspecting changes no progression')
    // Review again from the Journal: Escape with focus on the page closes it and does not pause.
    await page.getByRole('button', { name: /Move to Next Section/i }).waitFor()
    await page.getByRole('button', { name: /Move to Next Section/i }).click()
    const save = await read(page)
    assert.equal(save.player.xp, 1550)
    assert.equal(save.player.relics.filter((r) => r === 'Core of the Deep Cistern').length, 1)
    assert.equal(save.story.unlockedCodexIds.filter((id) => id === 'codex_reservoir_southern_lead').length, 1)
    assert.equal(await notice(page).count(), 0)
    assert.deepEqual(page.errors, [])
    await context.close()
    pass('major notice: The Southern Overflow persists until chosen, Inspect opens one suspended Journal, J returns to play, and the reward stays 1,550 XP and one Core')
  })
} finally {
  await browser.close()
}
console.log(`${results.length} discovery scenarios passed`)
