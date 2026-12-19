// Investigation qualification: save-status truthfulness, overlapping edits, failed and conflicting
// writes, same-task flushes, New Expedition reset, reload, keyboard focus, concealment in the full
// journal DOM, screen-reader semantics and forced colours. 2D renderer, served build
// (TIDELINE_TEST_URL, trailing slash). CAPTURES (optional) names a directory for screenshots.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { chromium } from 'playwright-core'
import { SAVE_KEY } from './src/game/save/saveManager.ts'
import { getDeduction } from './src/game/investigation/investigation.ts'
import { CODEX_ENTRIES } from './src/game/story/storyData.ts'
import { partial, titleOf, lockedForPartial, open, stored, parsed, journal, openHomeBoard, view, pin } from './test-investigation-fixtures.mjs'

const captures = process.env.CAPTURES
if (captures) mkdirSync(captures, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium', args: ['--disable-gpu'] })
const shot = async (page, name) => { if (captures) await page.screenshot({ path: `${captures}/${name}.png` }) }
const results = []
const pass = (msg) => { results.push(msg); console.log('PASS', msg) }

const SAVED = 'Your notes are saved with this expedition.'
const status = (j) => j.locator('.hj-board-status').innerText()
const refuseWrites = (page) => page.evaluate(() => {
  window.__setItem ??= Storage.prototype.setItem
  Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError') }
})
const allowWrites = (page) => page.evaluate(() => { Storage.prototype.setItem = window.__setItem })
const record = async (j, text) => {
  await j.getByLabel('Your hypothesis').fill(text)
  await j.getByRole('button', { name: 'Record hypothesis' }).click()
}
const screenStatuses = async (j) => (await j.locator('.hj-hyp').allInnerTexts()).map((t) => (/set aside/i.test(t) ? 'set_aside' : 'open'))
const focused = (page) => page.evaluate(() => {
  const a = document.activeElement
  return { tag: a?.tagName, text: (a?.textContent ?? '').trim().slice(0, 60), id: a?.id ?? '', cls: a?.className ?? '' }
})
const waitFocus = async (page, check, what) => {
  for (let i = 0; i < 20; i++) {
    const f = await focused(page)
    if (check(f)) return f
    await page.waitForTimeout(25)
  }
  assert.fail(`focus did not move to ${what}: ${JSON.stringify(await focused(page))}`)
}
async function continueAdventure(page) {
  await page.keyboard.press('Escape')
  await journal(page).waitFor({ state: 'hidden' })
  await page.getByRole('button', { name: /Continue Adventure/ }).click()
  await page.locator('.forest-canvas').waitFor()
}
async function pausedJournal(page) {
  await page.keyboard.press('p')
  await page.getByRole('heading', { name: 'Expedition paused' }).waitFor()
  await page.getByRole('button', { name: 'Explorer Journal' }).click()
  await journal(page).getByRole('tab', { name: 'Evidence' }).click()
  await journal(page).locator('.hj-evidence').waitFor()
  return journal(page)
}

try {
  // Q1. Status follows confirmed storage: a refused write reads "Not saved"; once an ordinary
  //     autosave stores the same notes, it reads saved again.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const page = await open(ctx, partial)
    const j = await openHomeBoard(page)
    await refuseWrites(page)
    await record(j, 'Refused first.')
    await j.locator('.hj-board-notice', { hasText: 'Not saved' }).waitFor()
    assert.match(await status(j), /^Not saved\./)
    assert.equal((await parsed(page)).investigation, undefined, 'nothing reached storage')
    await allowWrites(page)
    await continueAdventure(page)
    // The ordinary autosave after play resumes carries the notes kept in the tab.
    await page.waitForFunction((key) => JSON.parse(localStorage.getItem(key)).investigation?.hypotheses?.length === 1, SAVE_KEY)
    const board = await pausedJournal(page)
    assert.deepEqual((await parsed(page)).investigation.hypotheses.map((h) => h.text), ['Refused first.'])
    assert.equal(await status(board), SAVED)
    assert.deepEqual(page.errors, [])
    await ctx.close()
    pass('status reads "Not saved" after a refused write and "saved" only after storage confirms the same notes')
  }

  // Q2. Two edits dispatched in one task (no render between them) both land, on screen and in storage.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const page = await open(ctx, partial)
    const j = await openHomeBoard(page)
    await record(j, 'First reading.')
    await record(j, 'Second reading.')
    await view(j, 'Case file')
    await page.evaluate(() => {
      const buttons = [...document.querySelectorAll('dialog.hj-dialog[open] .hj-hyp button')].filter((b) => b.textContent === 'Set aside')
      if (buttons.length !== 2) throw new Error(`expected two Set aside buttons, found ${buttons.length}`)
      buttons[0].click()
      buttons[1].click()
    })
    await page.waitForTimeout(100)
    assert.deepEqual((await parsed(page)).investigation.hypotheses.map((h) => h.status), ['set_aside', 'set_aside'])
    assert.deepEqual(await screenStatuses(j), ['set_aside', 'set_aside'])
    assert.equal(await status(j), SAVED)
    // Mixed same-task edits: revise status of one and delete the other.
    const clickInRows = (labels) => page.evaluate((labels) => {
      const rows = [...document.querySelectorAll('dialog.hj-dialog[open] .hj-hyp')]
      labels.forEach((label, i) => {
        const button = [...rows[i].querySelectorAll('button')].find((b) => b.textContent === label)
        if (!button) throw new Error(`row ${i} has no ${label} button`)
        button.click()
      })
    }, labels)
    await clickInRows(['Reopen', 'Delete'])
    await j.getByRole('button', { name: 'Confirm delete' }).waitFor()
    await clickInRows(['Set aside', 'Confirm delete'])
    await page.waitForTimeout(100)
    const saved = (await parsed(page)).investigation.hypotheses
    assert.deepEqual(saved.map((h) => [h.text, h.status]), [['First reading.', 'set_aside']])
    assert.deepEqual(await screenStatuses(j), ['set_aside'])
    assert.deepEqual(page.errors, [])
    await ctx.close()
    pass('overlapping same-task edits apply to the latest notes: screen and save agree')
  }

  // Q3. A refused edit followed by a successful one stores both: each write carries the latest notes.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const page = await open(ctx, partial)
    const j = await openHomeBoard(page)
    await refuseWrites(page)
    await record(j, 'Kept in the tab.')
    assert.match(await status(j), /^Not saved\./)
    await allowWrites(page)
    await record(j, 'Then saved.')
    await j.locator('.hj-board-notice', { hasText: 'Recorded as speculation' }).waitFor()
    assert.deepEqual((await parsed(page)).investigation.hypotheses.map((h) => h.text), ['Kept in the tab.', 'Then saved.'])
    assert.equal(await status(j), SAVED)
    await ctx.close()
    pass('recovery: the next successful write stores the earlier refused change too')
  }

  // Q4. The slot changed underneath this tab: the write is refused as a conflict, the other bytes
  //     are kept, and the board never claims the notes are saved.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const page = await open(ctx, partial)
    const j = await openHomeBoard(page)
    await record(j, 'Saved before the conflict.')
    assert.equal(await status(j), SAVED)
    const foreign = await page.evaluate((key) => {
      const s = JSON.parse(localStorage.getItem(key))
      s.player.x = 111
      delete s.investigation
      const raw = JSON.stringify(s)
      localStorage.setItem(key, raw)
      return raw
    }, SAVE_KEY)
    await view(j, 'Case file')
    await j.getByRole('button', { name: 'Set aside' }).click()
    await j.locator('.hj-board-notice', { hasText: 'Not saved' }).waitFor()
    assert.equal(await stored(page), foreign, 'a conflicting write never replaces the other bytes')
    assert.match(await status(j), /^Not saved\./)
    // Undoing the edit does not make the notes "saved": the slot no longer holds them.
    await j.getByRole('button', { name: 'Reopen' }).click()
    assert.match(await status(j), /^Not saved\./)
    assert.equal(await stored(page), foreign)
    await ctx.close()
    pass('conflict: slot changed underneath is never overwritten and never reported as saved')
  }

  // Q5. An edit and a page-hide flush in the same task: the flush carries the new notes, not the
  //     snapshot rendered before the edit.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const page = await open(ctx, partial)
    let j = await openHomeBoard(page)
    await record(j, 'Before the flush.')
    await continueAdventure(page)
    j = await pausedJournal(page)
    await view(j, 'Case file')
    await page.evaluate(() => {
      ;[...document.querySelectorAll('dialog.hj-dialog[open] .hj-hyp button')].find((b) => b.textContent === 'Set aside').click()
      window.dispatchEvent(new Event('beforeunload'))
      window.dispatchEvent(new Event('pagehide'))
    })
    assert.deepEqual((await parsed(page)).investigation.hypotheses.map((h) => h.status), ['set_aside'])
    assert.equal(await status(j), SAVED)
    assert.deepEqual(page.errors, [])
    await ctx.close()
    pass('same-task edit and pagehide flush: the flushed snapshot carries the latest notes')
  }

  // Q6. Reload restores notes; New Expedition removes them from storage and from the board.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const page = await open(ctx, partial)
    let j = await openHomeBoard(page)
    await record(j, 'Survives a reload.')
    await page.reload({ waitUntil: 'domcontentloaded' })
    j = await openHomeBoard(page)
    await view(j, 'Case file')
    assert.match(await j.locator('.hj-hyp').innerText(), /Survives a reload\./)
    assert.doesNotMatch(await status(j), /Not saved/)
    await page.keyboard.press('Escape')
    await journal(page).waitFor({ state: 'hidden' })
    await page.getByRole('button', { name: /New Expedition/ }).click()
    await page.getByRole('button', { name: /Replace save/ }).click()
    await page.getByRole('button', { name: /Pause expedition/ }).waitFor()
    await page.waitForTimeout(600)
    const fresh = await parsed(page)
    assert.equal('investigation' in fresh, false, 'New Expedition stores no notes')
    assert.equal(fresh.player.xp, 0)
    await page.keyboard.press('p')
    await page.getByRole('button', { name: 'Explorer Journal' }).click()
    await journal(page).getByRole('tab', { name: 'Evidence' }).click()
    j = journal(page)
    await view(j, 'Case file')
    assert.equal(await j.locator('.hj-hyp').count(), 0, 'the new expedition starts with an empty board')
    await page.keyboard.press('Escape')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: /Continue Adventure/ }).waitFor()
    assert.equal('investigation' in (await parsed(page)), false)
    assert.deepEqual(page.errors, [])
    await ctx.close()
    pass('reload restores notes; New Expedition clears them from storage and board, and they stay gone after reload')
  }

  // Q7. Keyboard focus is never dropped to the document when a control is replaced.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const page = await open(ctx, partial)
    const j = await openHomeBoard(page)
    const [a, b] = ['codex_crossing_allocations', 'codex_crossing_return']
    const third = partial.story.unlockedCodexIds.find((id) => ![a, b].includes(id) && CODEX_ENTRIES.some((e) => e.id === id))
    await pin(j, titleOf(a)).focus()
    await page.keyboard.press('Space')
    await pin(j, titleOf(third)).focus()
    await page.keyboard.press('Space')
    await j.getByRole('textbox', { name: /be connected\?/ }).fill('Focus check.')
    await j.getByRole('button', { name: 'Propose connection' }).focus()
    await page.keyboard.press('Enter')
    await waitFocus(page, (f) => f.tag === 'H3' && /Connect two records/.test(f.text), 'the Connect heading after proposing')
    await j.getByRole('button', { name: 'Remove connection' }).focus()
    await page.keyboard.press('Enter')
    await waitFocus(page, (f) => f.tag === 'H3' && /Connect two records/.test(f.text), 'the Connect heading after removing')
    await j.getByRole('button', { name: `Remove ${titleOf(third)} from the comparison table` }).focus()
    await page.keyboard.press('Enter')
    await waitFocus(page, (f) => f.tag === 'H3' && /Comparison table/.test(f.text), 'the table heading after removing a card')
    await record(j, 'Focus row.')
    await waitFocus(page, (f) => f.tag === 'TEXTAREA', 'the hypothesis field after recording (Record is disabled once it is empty)')
    await view(j, 'Case file')
    const row = j.locator('.hj-hyp', { hasText: 'Focus row.' })
    await row.getByRole('button', { name: 'Revise' }).focus()
    await page.keyboard.press('Enter')
    await waitFocus(page, (f) => f.tag === 'TEXTAREA', 'the revision field')
    await row.getByRole('button', { name: 'Cancel' }).focus()
    await page.keyboard.press('Enter')
    await waitFocus(page, (f) => f.tag === 'BUTTON' && f.text === 'Revise', 'Revise after cancelling')
    await row.getByRole('button', { name: 'Delete' }).focus()
    await page.keyboard.press('Enter')
    await waitFocus(page, (f) => f.text === 'Confirm delete', 'Confirm delete')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter') // Keep
    await waitFocus(page, (f) => f.text === 'Delete', 'Delete after keeping')
    await page.keyboard.press('Enter')
    await waitFocus(page, (f) => f.text === 'Confirm delete', 'Confirm delete')
    await page.keyboard.press('Enter')
    await waitFocus(page, (f) => f.tag === 'H3', 'the section heading after deleting')
    // Verifying a deduction replaces its readings with the conclusion; focus follows.
    await view(j, 'Workbench')
    await pin(j, titleOf(a)).click() // unpin
    for (const id of ['codex_crossing_allocations', 'codex_crossing_return']) {
      if ((await pin(j, titleOf(id)).getAttribute('aria-pressed')) !== 'true') await pin(j, titleOf(id)).click()
    }
    await view(j, 'Lines of inquiry')
    const q = j.locator('article.hj-inq', { hasText: 'Did every group assigned to the high crossing arrive?' })
    await q.locator(`input[type=radio][value="${getDeduction('crossing_arrivals').supported}"]`).check()
    await q.getByRole('button', { name: 'Test this reading' }).focus()
    await page.keyboard.press('Enter')
    await q.locator('.hj-inq__conclusion').waitFor()
    await waitFocus(page, (f) => /hj-inq__conclusion/.test(f.cls), 'the verified conclusion')
    assert.deepEqual(page.errors, [])
    await ctx.close()
    pass('keyboard focus follows replaced controls: connect, card removal, revise, delete/keep, verified conclusion')
  }

  // Q8. Concealment and semantics across the whole journal DOM (text and attributes), in every view.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const page = await open(ctx, partial)
    const j = await openHomeBoard(page)
    const placeNames = CODEX_ENTRIES.filter((e) => partial.story.unlockedCodexIds.includes(e.id)).map((e) => e.location)
    for (const v of ['Workbench', 'Lines of inquiry', 'Case file']) {
      await view(j, v)
      const html = await j.evaluate((el) => el.outerHTML)
      // A locked record's id, description and significance never appear. Its title may appear only
      // where it is also the place name of an unlocked record's location (e.g. "The Last Sanctuary").
      const leaked = lockedForPartial.filter((e) => html.includes(e.id) || html.includes(e.description) ||
        html.includes(e.historicalSignificance) || (html.includes(e.title) && !placeNames.some((place) => place.includes(e.title))))
      assert.deepEqual(leaked.map((e) => e.id), [], `${v}: locked records absent from markup and attributes`)
      const named = await j.evaluate((el) => [...el.querySelectorAll('span[aria-label], div[aria-label]:not([role]), p[aria-label]')].map((n) => n.outerHTML.slice(0, 80)))
      assert.deepEqual(named, [], `${v}: no aria-label on generic elements`)
      const counters = await j.evaluate((el) => [...el.querySelectorAll('.hj-evidence textarea')].map((t) => Boolean(t.getAttribute('aria-describedby') && document.getElementById(t.getAttribute('aria-describedby')))))
      assert.ok(counters.every(Boolean), `${v}: every notes field is described by its character count`)
    }
    assert.equal(await j.locator('.hj-board-notice').getAttribute('role'), 'status')
    await view(j, 'Workbench')
    const pins = await j.locator('.hj-wb__pin').evaluateAll((els) => els.map((e) => [e.getAttribute('aria-label'), e.getAttribute('aria-pressed')]))
    assert.ok(pins.length > 0 && pins.every(([n, p]) => /^On table: /.test(n) && (p === 'true' || p === 'false')))
    await ctx.close()
    pass('concealment holds in markup and attributes of every view; generic elements carry no aria-label; toggles and counters are labelled')
  }

  // Q9. Forced colours: selected toggles and readings keep a visible outline.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, forcedColors: 'active' })
    const page = await open(ctx, partial)
    const j = await openHomeBoard(page)
    assert.ok(await page.evaluate(() => matchMedia('(forced-colors: active)').matches), 'forced colours emulated')
    await pin(j, titleOf('codex_crossing_allocations')).click()
    const pinOutline = await pin(j, titleOf('codex_crossing_allocations')).evaluate((e) => getComputedStyle(e).outlineStyle)
    assert.notEqual(pinOutline, 'none', 'a pressed table toggle is outlined in forced colours')
    await shot(page, 'forced-colors-workbench')
    await view(j, 'Lines of inquiry')
    const reading = j.locator('.hj-inq__reading').first()
    await reading.locator('input').check()
    assert.notEqual(await reading.evaluate((e) => getComputedStyle(e).outlineStyle), 'none', 'a chosen reading is outlined')
    await shot(page, 'forced-colors-inquiry')
    await ctx.close()
    pass('forced colours: pressed toggles and chosen readings are outlined (Chromium emulation only)')
  }
} finally {
  await browser.close()
}
console.log(`${results.length} qualification scenarios passed`)
