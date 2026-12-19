// Evidence board end-to-end against a served build (TIDELINE_TEST_URL, trailing slash).
// 2D renderer throughout: the board is DOM-only and must not depend on WebGL.
// CAPTURES (optional) names a directory for desktop and mobile screenshots.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { SAVE_KEY, SAVE_VERSION } from './src/game/save/saveManager.ts'
import { restoreCampaignProgress } from './src/game/story/campaignProgress.ts'
import { SURVEY_CHART_ID } from './src/game/observatory/silentMeridian.ts'
import { CODEX_ENTRIES } from './src/game/story/storyData.ts'
import { createInitialStoryState } from './src/game/story/storyManager.ts'

const url = process.env.TIDELINE_TEST_URL
assert.ok(url && new URL(url).hostname === '127.0.0.1', 'set TIDELINE_TEST_URL to the local preview')
const captures = process.env.CAPTURES
if (captures) mkdirSync(captures, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium', args: ['--disable-gpu'] })

// ---- fixtures: real campaign states derived by the game's own restore logic --------------------
const completedV4 = {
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
function settle(save) {
  const c = restoreCampaignProgress(save)
  save.story = c.story
  save.quests.completedQuestIds = c.completedSiteIds
  save.quests.states = Object.fromEntries(c.quests.map((q) => [q.id, q.state]))
  return save
}
const completed = settle(structuredClone(completedV4))
completed.story.unlockedCodexIds = [...completed.story.unlockedCodexIds, SURVEY_CHART_ID]
completed.version = 5
// Partial: Chapter 5 in progress — allocations and return read, flood marks and Gallery not yet.
const partial = settle((() => {
  const s = structuredClone(completedV4)
  delete s.silentMeridian
  s.sanctuary = { version: 1, entered: true, allocations: true, crossingReturn: true, completed: false,
    rotations: {}, records: [], room: 'surface', checkpoint: 'entry', floodMarks: false }
  return s
})())
partial.version = 5
const titleOf = (id) => CODEX_ENTRIES.find((e) => e.id === id).title
const lockedForPartial = CODEX_ENTRIES.filter((e) => !partial.story.unlockedCodexIds.includes(e.id))
assert.ok(lockedForPartial.length > 10)
assert.ok(partial.story.unlockedCodexIds.includes('codex_crossing_allocations'))
assert.ok(partial.story.unlockedCodexIds.includes('codex_crossing_return'))
assert.ok(!partial.story.unlockedCodexIds.includes('codex_last_closing_order'))

// ---- helpers ----------------------------------------------------------------------------------
async function open(context, save, init = {}) {
  await context.addInitScript(({ key, raw }) => {
    localStorage.setItem('tideline_renderer_mode', '2d')
    if (raw !== null && localStorage.getItem(key) === null) localStorage.setItem(key, raw)
  }, { key: SAVE_KEY, raw: save === null ? null : typeof save === 'string' ? save : JSON.stringify(save) })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.errors = errors
  await page.goto(url, { waitUntil: 'domcontentloaded', ...init })
  return page
}
const stored = (page) => page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)
const parsed = async (page) => JSON.parse(await stored(page))
const journal = (page) => page.locator('dialog.hj-dialog[open]')
async function openHomeBoard(page) {
  await page.getByRole('dialog', { name: 'Adventure Home' }).waitFor()
  await page.getByRole('button', { name: /^03\s*Journal|Journal/ }).first().click()
  await journal(page).waitFor()
  await journal(page).getByRole('tab', { name: 'Evidence' }).click()
  await journal(page).locator('.hj-evidence').waitFor()
  return journal(page)
}
const view = (j, name) => j.getByRole('group', { name: 'Evidence board views' }).getByRole('button', { name: new RegExp(`^${name}`) }).click()
const shot = async (page, name) => { if (captures) await page.screenshot({ path: `${captures}/${name}.png` }) }
const pin = (j, title) => j.getByRole('button', { name: `Place ${title} on the comparison table` })

const results = []
const pass = (msg) => { results.push(msg); console.log('PASS', msg) }

try {
  // 1. Fresh game: board read-only, no records, every line of inquiry concealed, no save written.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const page = await open(ctx, null)
    const j = await openHomeBoard(page)
    const text = await j.locator('.hj-evidence').innerText()
    assert.match(text, /Read-only here/)
    // Only the records a new expedition starts with; every other title stays hidden.
    const initial = createInitialStoryState().unlockedCodexIds
    assert.equal(await j.locator('.hj-wb__item').count(), initial.filter((id) => id !== SURVEY_CHART_ID).length)
    for (const e of CODEX_ENTRIES) if (!initial.includes(e.id)) assert.ok(!text.includes(e.title), e.title)
    assert.ok(await j.getByRole('button', { name: 'Record hypothesis' }).isDisabled())
    assert.ok(await j.getByLabel('Your hypothesis').isDisabled())
    await view(j, 'Lines of inquiry')
    const inquiry = await j.locator('.hj-evidence').innerText()
    assert.match(inquiry, /No line of inquiry is open yet/)
    assert.match(inquiry, /5 further lines of inquiry open as you record more evidence/)
    for (const d of ['Did every group', 'Where does the 315']) assert.ok(!inquiry.includes(d))
    await page.keyboard.press('Escape')
    await journal(page).waitFor({ state: 'hidden' })
    assert.equal(await stored(page), null, 'Home Journal on a fresh slot creates no save')
    assert.deepEqual(page.errors, [])
    await ctx.close()
    pass('fresh game: read-only board, inquiries concealed, no save created')
  }

  // 2. Partial campaign (legacy v5 envelope): migration, concealment, keyboard-only work, persistence.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, reducedMotion: 'reduce' })
    const page = await open(ctx, partial)
    await page.getByRole('dialog', { name: 'Adventure Home' }).waitFor()
    const migrated = await parsed(page)
    assert.equal(migrated.version, SAVE_VERSION)
    assert.equal('investigation' in migrated, false, 'migration adds no investigation field')
    const j = await openHomeBoard(page)
    assert.match(await j.locator('.hj-board-status').innerText(), /saved with this expedition/)

    // Locked records are absent from the shelf, its search, button names and aria labels.
    const shelf = await j.locator('.hj-wb__shelf').innerText()
    const labels = await j.locator('[aria-label]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')).join('\n'))
    for (const e of lockedForPartial) {
      assert.ok(!shelf.includes(e.title), `locked title on shelf: ${e.title}`)
      assert.ok(!labels.includes(e.title), `locked title in aria-label: ${e.title}`)
    }
    await j.getByLabel('Find a record').fill(titleOf('codex_last_closing_order'))
    assert.match(await j.locator('.hj-wb__shelf').innerText(), /No recorded evidence matches/)
    await j.getByLabel('Find a record').press('Escape') // clears first, like the Journal's own search
    assert.equal(await j.getByLabel('Find a record').inputValue(), '')
    assert.ok(await journal(page).isVisible())
    await view(j, 'Lines of inquiry')
    const inq = await j.locator('.hj-evidence').innerText()
    assert.match(inq, /Did every group assigned to the high crossing arrive\?/)
    assert.match(inq, /Did the wardens have to reopen the damaged return/) // Chapter 4 records are held
    assert.match(inq, /3 further lines of inquiry open/)
    for (const hidden of ['central return kept shut', 'safe outlets', '315']) assert.ok(!inq.includes(hidden), hidden)
    pass('partial campaign: v5 migrated to v6 untouched; locked records concealed on shelf, search, labels and inquiries')

    // Keyboard only from here: Tab to controls, Space/Enter to press, typing for text.
    await view(j, 'Workbench')
    const tabTo = async (name) => {
      for (let i = 0; i < 80; i++) {
        await page.keyboard.press('Tab')
        const label = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent ?? '')
        if (name.test(label)) return
      }
      assert.fail(`keyboard focus never reached ${name}`)
    }
    await j.locator('.hj-book').focus()
    await tabTo(/^Place .*Allocations.* on the comparison table$/i)
    await page.keyboard.press('Space')
    await tabTo(/^Place .*Return.* on the comparison table$/i)
    await page.keyboard.press('Space')
    assert.equal(await j.locator('.hj-wb__card').count(), 2)
    const connect = await j.locator('section', { has: page.getByRole('heading', { name: 'Connect two records' }) }).innerText()
    assert.match(connect, /already state this connection/)
    assert.match(await j.locator('.hj-wb__between').innerText(), /Stated by the records/i)

    // Hypothesis typed and recorded by keyboard; Escape with a draft keeps the Journal open.
    await j.getByLabel('Your hypothesis').focus()
    await page.keyboard.type('The wards left the crossing together.')
    await page.keyboard.press('Escape')
    assert.ok(await journal(page).isVisible(), 'Escape in a draft must not close the Journal')
    assert.equal(await j.getByLabel('Your hypothesis').inputValue(), 'The wards left the crossing together.')
    await j.getByLabel('Your hypothesis').focus()
    await tabTo(/^Record hypothesis$/)
    await page.keyboard.press('Enter')
    await j.locator('.hj-board-notice', { hasText: 'Hypothesis recorded as unverified.' }).waitFor()
    let save = await parsed(page)
    assert.deepEqual(save.investigation.hypotheses, [{ id: 1, text: 'The wards left the crossing together.',
      cites: ['codex_crossing_allocations', 'codex_crossing_return'], status: 'open' }])
    pass('keyboard-only: pin by Tab+Space, canon pair recognised, Escape keeps the draft, hypothesis saved immediately')

    // A player proposal between two records the text does not link; duplicates are not offered.
    await j.getByRole('button', { name: `Remove ${titleOf('codex_crossing_allocations')} from the comparison table` }).first().click()
    const third = partial.story.unlockedCodexIds.find((id) => !['codex_crossing_allocations', 'codex_crossing_return'].includes(id) && CODEX_ENTRIES.some((e) => e.id === id))
    await pin(j, titleOf(third)).click()
    await j.getByRole('textbox', { name: /be connected\?/ }).fill('Both are part of the same journey.')
    await j.getByRole('button', { name: 'Propose connection' }).click()
    await j.locator('.hj-board-notice', { hasText: 'not an established fact' }).waitFor()
    assert.equal(await j.getByRole('button', { name: 'Propose connection' }).count(), 0, 'no duplicate proposal for the same pair')
    assert.match(await j.locator('.hj-wb__between').innerText(), /Your proposal[\s\S]*Not established by the records/i)

    // Lines of inquiry: unsupported reading, missing evidence, then verified with both records cited.
    await view(j, 'Lines of inquiry')
    const card = j.locator('article.hj-inq').first()
    await card.getByLabel(/One ward is missing/).check()
    await card.getByRole('button', { name: 'Test this reading' }).click()
    assert.match(await card.locator('.hj-inq__feedback').innerText(), /Not supported\.[\s\S]*All three ward seals received/)
    await card.getByLabel(/All three wards listed at dawn/).check()
    await card.getByRole('button', { name: 'Test this reading' }).click()
    assert.match(await card.locator('.hj-inq__feedback').innerText(), /Not yet shown\./)
    save = await parsed(page)
    assert.deepEqual(save.investigation.deductions, [])
    await card.getByRole('button', { name: 'Go to the workbench' }).click()
    await pin(j, titleOf('codex_crossing_allocations')).click()
    await view(j, 'Lines of inquiry')
    await card.getByLabel(/All three wards listed at dawn/).check()
    await card.getByRole('button', { name: 'Test this reading' }).click()
    await j.locator('.hj-board-notice', { hasText: 'Verified. The cited records state this.' }).waitFor()
    const done = await card.innerText()
    assert.match(done, /Established by the records/i)
    assert.match(done, /HA-INS-001/)
    assert.match(done, /HA-INS-002/)
    assert.match(done, /“All three ward seals received.”/)
    assert.match(done, /Still open\./)
    await shot(page, 'desktop-inquiry-verified')
    save = await parsed(page)
    assert.deepEqual(save.investigation.deductions, ['crossing_arrivals'])
    assert.deepEqual(save.player, migrated.player, 'no XP, level or relic change')
    assert.deepEqual(save.quests, migrated.quests)
    assert.deepEqual(save.story, migrated.story)
    pass('inquiry: unsupported and missing-evidence feedback, verified deduction with catalogue-numbered quotes, rewards unchanged')

    await view(j, 'Workbench')
    await shot(page, 'desktop-workbench')
    await view(j, 'Case file')
    const caseFile = await j.locator('.hj-evidence').innerText()
    assert.match(caseFile, /Your deduction · verified/i)
    assert.match(caseFile, /Your hypothesis · unverified/i)
    assert.match(caseFile, /Your proposal · not established/i)
    await j.locator('.hj-page').evaluate((el) => {
      const target = el.querySelector('#hj-ev-hyp').getBoundingClientRect().top
      el.scrollTop += target - el.getBoundingClientRect().top - 24
    })
    await shot(page, 'desktop-casefile')

    // Revise and set aside, then reload: everything returns from the save.
    await j.getByRole('button', { name: 'Revise' }).click()
    await j.getByLabel('Revise your hypothesis').fill('The wards left the crossing, perhaps together.')
    await j.getByRole('button', { name: 'Save', exact: true }).click()
    await j.getByRole('button', { name: 'Set aside' }).click()
    await page.reload({ waitUntil: 'domcontentloaded' })
    const j2 = await openHomeBoard(page)
    await view(j2, 'Case file')
    const reloaded = await j2.locator('.hj-evidence').innerText()
    assert.match(reloaded, /The wards left the crossing, perhaps together\./)
    assert.match(reloaded, /set aside/i)
    assert.match(reloaded, /All three wards named in the dawn allocations reached the high crossing\./)
    assert.match(reloaded, /Both are part of the same journey\./)
    assert.deepEqual(page.errors, [])
    pass('revise, set aside and reload: hypotheses, proposals and deductions restored from the v6 save')

    // Home ↔ Journal ↔ expedition, then Pause ↔ Journal: the board is the same in both places.
    await page.keyboard.press('Escape')
    await journal(page).waitFor({ state: 'hidden' })
    await page.getByRole('button', { name: /Continue Adventure/ }).click()
    await page.locator('.forest-canvas').waitFor()
    await page.keyboard.press('p')
    await page.getByRole('heading', { name: 'Expedition paused' }).waitFor()
    await page.getByRole('button', { name: 'Explorer Journal' }).click()
    await journal(page).getByRole('tab', { name: 'Evidence' }).click()
    await view(journal(page), 'Case file')
    await journal(page).getByRole('button', { name: 'Reopen' }).click()
    await journal(page).locator('.hj-board-notice', { hasText: 'Hypothesis reopened.' }).waitFor()
    assert.equal((await parsed(page)).investigation.hypotheses[0].status, 'open')
    await page.keyboard.press('Escape')
    await journal(page).waitFor({ state: 'hidden' })
    await page.getByRole('button', { name: 'Resume' }).click()
    await page.getByRole('heading', { name: 'Expedition paused' }).waitFor({ state: 'hidden' })
    await page.waitForTimeout(500)
    assert.equal((await parsed(page)).investigation.hypotheses[0].status, 'open', 'autosave keeps the notes')
    assert.deepEqual(page.errors, [])
    await ctx.close()
    pass('Home → Journal → expedition → Pause → Journal → Resume keeps one consistent, saved board')
  }

  // 3. Completed campaign: all five inquiries; the 315° bearing verifies only as unresolved.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 } })
    const page = await open(ctx, completed)
    const before = await (async () => { await page.getByRole('dialog', { name: 'Adventure Home' }).waitFor(); return parsed(page) })()
    const j = await openHomeBoard(page)
    await view(j, 'Lines of inquiry')
    assert.equal(await j.locator('article.hj-inq').count(), 5)
    assert.ok(!(await j.locator('.hj-evidence').innerText()).includes('further line'))
    const meridian = j.locator('article.hj-inq', { hasText: 'Where does the 315° survey line lead?' })
    await meridian.getByLabel(/To the Skyfall Gauge/).check()
    await view(j, 'Workbench')
    await pin(j, titleOf(SURVEY_CHART_ID)).click()
    await view(j, 'Lines of inquiry')
    await meridian.getByLabel(/To the Skyfall Gauge/).check()
    await meridian.getByRole('button', { name: 'Test this reading' }).click()
    assert.match(await meridian.locator('.hj-inq__feedback').innerText(), /Not supported\.[\s\S]*endpoint is blank/)
    await meridian.getByLabel(/The records do not say/).check()
    await meridian.getByRole('button', { name: 'Test this reading' }).click()
    await j.locator('.hj-board-notice', { hasText: 'Verified as unresolved' }).waitFor()
    assert.match(await meridian.innerText(), /Verified · unresolved[\s\S]*remains an open question/i)
    await view(j, 'Case file')
    const unresolved = await j.locator('section', { has: page.getByRole('heading', { name: /Unresolved questions/ }) }).innerText()
    assert.match(unresolved, /no destination for the 315° bearing/)
    const after = await parsed(page)
    assert.deepEqual(after.investigation.deductions, ['meridian_bearing'])
    for (const key of ['player', 'quests', 'story', 'sanctuary', 'threshold', 'silentMeridian']) assert.deepEqual(after[key], before[key], key)
    assert.equal(after.sanctuary.ending.outcome, 'living_water')
    assert.equal(after.player.relics.length, 5)
    // The ending archive and Chronicle are still reachable from the Journal.
    await journal(page).getByRole('tab', { name: 'Chronicle' }).click()
    await journal(page).getByRole('button', { name: 'Replay ending' }).waitFor()
    assert.deepEqual(page.errors, [])
    await ctx.close()
    pass('completed campaign: five inquiries, 315° bearing verified only as unresolved, ending, Gallery and five relics untouched, Chronicle replay intact')
  }

  // 4. Mobile touch layout.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })
    const page = await open(ctx, completed)
    await page.getByRole('dialog', { name: 'Adventure Home' }).waitFor()
    await page.getByRole('button', { name: /Journal/ }).first().tap()
    await journal(page).getByRole('tab', { name: 'Evidence' }).tap()
    const j = journal(page)
    await pin(j, titleOf('codex_last_closing_order')).tap()
    await pin(j, titleOf('codex_sanctuary_flood_marks')).tap()
    assert.equal(await j.locator('.hj-wb__card').count(), 2)
    const overflow = await page.evaluate(() => {
      const pageEl = document.querySelector('.hj-page')
      return pageEl.scrollWidth - pageEl.clientWidth
    })
    assert.ok(overflow <= 1, `board overflows horizontally by ${overflow}px`)
    const small = await j.locator('.hj-wb__pin, .hj-seg__btn, .hj-inq__reading').evaluateAll((els) =>
      els.filter((e) => e.getBoundingClientRect().height > 0 && e.getBoundingClientRect().height < 40).length)
    assert.equal(small, 0, 'touch targets are at least 40px tall')
    await j.locator('.hj-wb__work').scrollIntoViewIfNeeded()
    await shot(page, 'mobile-workbench')
    await j.getByRole('group', { name: 'Evidence board views' }).getByRole('button', { name: /^Lines of inquiry/ }).tap()
    const sealed = j.locator('article.hj-inq', { hasText: 'Why was the central return kept shut?' })
    await sealed.getByLabel(/Shifting stone had damaged it/).tap()
    await sealed.getByRole('button', { name: 'Test this reading' }).tap()
    await j.locator('.hj-board-notice', { hasText: 'Verified.' }).waitFor()
    await sealed.scrollIntoViewIfNeeded()
    await shot(page, 'mobile-inquiry-verified')
    assert.deepEqual((await parsed(page)).investigation.deductions, ['return_sealed'])
    assert.deepEqual(page.errors, [])
    await ctx.close()
    pass('mobile 390px: tap to pin and test, no horizontal overflow, touch targets ≥40px')
  }

  // 5. Two tabs: the waiting tab is a read-only preview with no Journal; the notes follow the lock.
  {
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 800 } })
    const a = await open(ctx, partial)
    const j = await openHomeBoard(a)
    await j.getByLabel('Your hypothesis').fill('First tab note.')
    await j.getByRole('button', { name: 'Record hypothesis' }).click()
    await j.locator('.hj-board-notice', { hasText: 'Recorded as speculation' }).waitFor()
    const b = await ctx.newPage()
    await b.goto(url, { waitUntil: 'domcontentloaded' })
    await b.getByText(/Only one tab can play/).waitFor()
    assert.equal(await b.locator('.hj-evidence').count(), 0)
    assert.equal(await b.getByRole('button', { name: /Journal/ }).count(), 0, 'observer has no Journal to edit from')
    const durable = await stored(b)
    await a.close()
    const jb = await openHomeBoard(b)
    await view(jb, 'Case file')
    assert.match(await jb.locator('.hj-evidence').innerText(), /First tab note\./)
    assert.equal(await stored(b), durable)
    await ctx.close()
    pass('multi-tab: observer is read-only without a Journal; notes survive the hand-off to the next owner')
  }

  // 6. Storage refusal: the change stays in this tab, is flagged unsaved, and nothing is overwritten.
  {
    const ctx = await browser.newContext({ viewport: { width: 1180, height: 800 } })
    const page = await open(ctx, partial)
    const j = await openHomeBoard(page)
    const durable = await stored(page)
    await page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError') } })
    await j.getByLabel('Your hypothesis').fill('Kept in this tab only.')
    await j.getByRole('button', { name: 'Record hypothesis' }).click()
    await j.locator('.hj-board-notice', { hasText: 'Not saved: kept in this tab only.' }).waitFor()
    assert.match(await j.locator('.hj-board-status').innerText(), /Not saved/)
    assert.equal(await stored(page), durable)
    await ctx.close()
    pass('storage refusal: change kept in tab, flagged unsaved, stored save unchanged')
  }

  // 7. Corrupt and unsupported saves are never opened for editing or rewritten.
  {
    const future = JSON.stringify({ ...partial, version: SAVE_VERSION, investigation: { version: 2, links: [], hypotheses: [], deductions: [] } })
    const damaged = JSON.stringify({ ...partial, version: SAVE_VERSION, investigation: { version: 1, links: 'x', hypotheses: [], deductions: [] } })
    for (const [raw, message] of [['{broken', /appears damaged/], [damaged, /appears damaged/],
      [future, /needs a newer or compatible version/], [JSON.stringify({ ...partial, version: SAVE_VERSION + 1 }), /needs a newer or compatible version/]]) {
      const ctx = await browser.newContext()
      const page = await open(ctx, raw)
      await page.getByText(message).waitFor()
      assert.equal(await page.locator('.hj-evidence').count(), 0)
      await page.waitForTimeout(300)
      assert.equal(await stored(page), raw)
      await ctx.close()
    }
    pass('corrupt, damaged-notes, newer-notes and newer-envelope saves open recovery and stay byte-identical')
  }

  // 8. Real v5 build (optional, TIDELINE_V5_URL): an older client on the same origin never strips notes.
  // Its requests are rerouted to the old preview so storage and the writer lock are shared.
  if (process.env.TIDELINE_V5_URL) {
    const baseline = new URL(process.env.TIDELINE_V5_URL)
    assert.equal(baseline.hostname, '127.0.0.1')
    const oldPage = async (ctx) => {
      const page = await ctx.newPage()
      await page.route(new URL(url).origin + '/**', async (route) => {
        const target = new URL(route.request().url())
        target.host = baseline.host
        await route.fulfill({ response: await route.fetch({ url: target.href }) })
      })
      await page.goto(url, { waitUntil: 'domcontentloaded' })
      return page
    }
    // (a) v5 owner first: the v6 tab waits, then migrates what v5 wrote after the hand-off.
    {
      const ctx = await browser.newContext()
      await ctx.addInitScript(({ key, raw }) => {
        localStorage.setItem('tideline_renderer_mode', '2d')
        if (localStorage.getItem(key) === null) localStorage.setItem(key, raw)
      }, { key: SAVE_KEY, raw: JSON.stringify(partial) })
      const old = await oldPage(ctx)
      await old.getByRole('dialog', { name: 'Adventure Home' }).waitFor()
      assert.equal((await parsed(old)).version, 5)
      const current = await ctx.newPage()
      await current.goto(url, { waitUntil: 'domcontentloaded' })
      await current.getByText(/Only one tab can play/).waitFor()
      await old.close()
      const j = await openHomeBoard(current)
      assert.equal((await parsed(current)).version, SAVE_VERSION)
      await j.getByLabel('Your hypothesis').fill('Written after the v5 tab closed.')
      await j.getByRole('button', { name: 'Record hypothesis' }).click()
      await j.locator('.hj-board-notice', { hasText: 'Recorded as speculation' }).waitFor()
      // (b) v6 with notes, then the v5 build opens: it waits, then refuses the newer save untouched.
      const durable = await stored(current)
      assert.ok(JSON.parse(durable).investigation)
      const late = await oldPage(ctx)
      await late.getByText(/Only one tab can play/).waitFor()
      await current.close()
      await late.getByText(/needs a newer or compatible version/).waitFor()
      await late.evaluate(() => { window.dispatchEvent(new Event('beforeunload')); window.dispatchEvent(new Event('pagehide')) })
      await late.waitForTimeout(500)
      assert.equal(await stored(late), durable)
      await ctx.close()
    }
    pass('real v5 build: v5 owner hands off to v6; v5 then refuses the v6 save with notes and never writes')
  } else console.log('SKIP real v5 build (set TIDELINE_V5_URL)')
} finally {
  await browser.close()
}
console.log(`${results.length} browser scenarios passed`)
