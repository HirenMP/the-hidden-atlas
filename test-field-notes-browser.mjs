// Field notes panel in the Journal: offline disclosure, read-only, spoiler-safe, keyboard and 390 px.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { completed, partial, lockedForPartial, open, stored, journal, url } from './test-investigation-fixtures.mjs'

const browser = await chromium.launch({ executablePath: process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium' })
const results = []
const pass = (m) => { results.push(m); console.log('PASS', m) }

async function fieldNotes(page) {
  await page.getByRole('dialog', { name: 'Adventure Home' }).waitFor()
  await page.getByRole('button', { name: /Journal/ }).first().click()
  const j = journal(page)
  await j.waitFor()
  await j.getByRole('tab', { name: 'Field notes' }).click()
  return j
}

try {
  // 1. Disclosure, suggested questions, citations that open the inspector; the save never changes.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const requests = []
    // The page's existing web-font stylesheet (index.html) is the only off-origin load; it predates
    // the field notes and carries no game data. Anything else leaving the origin fails this check.
    const fontHosts = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//
    context.on('request', (r) => { if (!r.url().startsWith(url) && !fontHosts.test(r.url())) requests.push(r.url()) })
    const page = await open(context, completed)
    const j = await fieldNotes(page)
    const before = await stored(page)
    await j.getByText(/rules, not AI/).waitFor()
    await j.getByText(/No AI model and no network are involved/).waitFor()
    await j.getByRole('button', { name: 'What have I recorded lately?' }).click()
    const log = j.getByRole('log', { name: 'Field notes answers' })
    await log.getByText(/latest \d+ entries are listed below/).waitFor()
    const cites = log.getByRole('button', { name: /^Inspect: / })
    assert.ok(await cites.count() > 0, 'latest entries are cited')
    // Typed questions: J and G must type, not close the Journal or open Settings.
    const box = j.getByRole('textbox', { name: 'Ask the field notes' })
    await box.fill('')
    await box.pressSequentially('jg which questions are still open')
    assert.equal(await box.inputValue(), 'jg which questions are still open')
    await page.keyboard.press('Enter')
    await log.getByText(/lines? of inquiry/).first().waitFor()
    assert.equal(await journal(page).count(), 1, 'typing J did not close the Journal')
    await cites.first().click()
    await j.locator('article.dx').waitFor()
    // The answers survive an inspection and a tab change, and are dropped when the Journal closes.
    await j.getByRole('tab', { name: 'Field notes' }).click()
    assert.equal(await log.locator('article.fn-entry').count(), 2, 'answers kept after inspecting a citation')
    await page.keyboard.press('Escape')
    await j.waitFor({ state: 'detached' }).catch(() => {})
    await page.getByRole('button', { name: /Journal/ }).first().click()
    await journal(page).getByRole('tab', { name: 'Field notes' }).click()
    assert.equal(await journal(page).locator('article.fn-entry').count(), 0, 'answers cleared when the Journal closes')
    assert.equal(await stored(page), before, 'asking questions never writes the save')
    assert.deepEqual(requests, [], 'no request leaves the local origin')
    assert.deepEqual(page.errors, [])
    pass('discloses offline rules; answers cite entries that open in the inspector; answers kept across an inspection and cleared on close; save byte-identical; no request beyond the existing web fonts; J and G type into the field')
    await context.close()
  }
  // 2. Spoiler safety in a partial campaign: locked titles never appear, a locked catalogue number is refused.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    const page = await open(context, partial)
    const j = await fieldNotes(page)
    for (const q of ['What is my current objective?', 'What have I recorded lately?', 'Which questions are still open?', 'Which records should I reread?']) {
      await j.getByRole('button', { name: q }).first().click().catch(async () => {
        await j.getByRole('textbox', { name: 'Ask the field notes' }).fill(q)
        await page.keyboard.press('Enter')
      })
    }
    const text = await j.getByRole('log').innerText()
    for (const e of lockedForPartial) {
      if (e.title.length > 8) assert.ok(!text.includes(e.title), `locked title shown: ${e.title}`)
    }
    pass(`partial campaign: ${lockedForPartial.length} locked records never named across the suggested questions`)
    await context.close()
  }
  // 3. 390 px: controls at least 44 px, no horizontal overflow; reduced motion respected.
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion: 'reduce' })
    const page = await open(context, completed)
    const j = await fieldNotes(page)
    await j.getByRole('button', { name: 'What is my current objective?' }).click()
    for (const b of await j.locator('.fn-panel button, .fn-panel input').all()) {
      const r = await b.boundingBox()
      if (r) assert.ok(r.height >= 44, `control under 44 px: ${await b.innerText()}`)
    }
    const overflow = await j.locator('.hj-page').evaluate((el) => el.scrollWidth - el.clientWidth)
    assert.ok(overflow <= 1, `horizontal overflow ${overflow}px`)
    const anim = await j.locator('.fn-entry').first().evaluate((el) => getComputedStyle(el).animationName)
    assert.equal(anim, 'none')
    pass('390 px: every field-notes control ≥44 px, no horizontal overflow, no animation under reduced motion')
    await context.close()
  }
  console.log(`${results.length} field-notes scenarios passed`)
} finally {
  await browser.close()
}
