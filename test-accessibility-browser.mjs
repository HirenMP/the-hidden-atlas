// Accessibility and usability (overnight Stage 5). Software rendering; no screen reader was run, so this
// checks only what a browser can observe: preferences, keyboard order, focus visibility, target sizes
// and forced-colours rendering.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { SAVE_KEY } from './src/game/save/saveManager.ts'

const url = process.env.TIDELINE_TEST_URL ?? 'http://127.0.0.1:3382/'
const browser = await chromium.launch({ executablePath: process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium', args: ['--disable-gpu'] })
const pass = (m) => console.log('PASS ' + m)

// Every visible control in `scope` smaller than 44 × 44 CSS px (WCAG 2.5.5 enhanced target size).
const smallTargets = (page, scope = 'body') => page.evaluate((scope) => {
  const root = document.querySelector(scope)
  return [...root.querySelectorAll('button, a[href], input, select, [role=button], [role=tab]')]
    .filter((e) => e.offsetParent !== null && !e.disabled)
    .map((e) => ({ e, r: e.getBoundingClientRect() }))
    .filter(({ r }) => r.width > 0 && (r.width < 44 || r.height < 44))
    .map(({ e, r }) => `${(e.getAttribute('aria-label') || e.textContent || e.type || '').trim().slice(0, 30)} ${Math.round(r.width)}×${Math.round(r.height)}`)
}, scope)

try {
  // 1. High contrast: a device preference, applied to the page, kept across reloads, never in the save.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } })
    const page = await context.newPage()
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: /Start Expedition/ }).waitFor()
    await page.getByRole('button', { name: /Settings\s*Sound/ }).click()
    const settings = page.getByRole('dialog', { name: 'Settings', exact: true })
    await settings.getByLabel('High contrast').check()
    assert.equal(await page.evaluate(() => document.documentElement.dataset.contrast), 'high')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: /Start Expedition/ }).waitFor()
    assert.equal(await page.evaluate(() => document.documentElement.dataset.contrast), 'high', 'kept across reload')
    assert.equal(await page.evaluate((k) => localStorage.getItem(k), SAVE_KEY), null, 'no campaign save written')
    const muted = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--atlas-text-muted-on-night').trim())
    assert.equal(muted, '#f1ead6')
    await page.getByRole('button', { name: /Settings\s*Sound/ }).click()
    await settings.getByLabel('High contrast').uncheck()
    assert.equal(await page.evaluate(() => document.documentElement.dataset.contrast), undefined)
    await context.close()
    pass('High contrast applies at once, persists across reload as a device preference, writes no save, and turns off')
  }

  // 2. Keyboard: Home's menu is reachable in order with Tab, each stop shows a focus outline, and Enter acts.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } })
    const page = await context.newPage()
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: /Start Expedition/ }).waitFor()
    // A fresh profile lists five items; New Expedition (06) appears only once a save exists.
    const items = await page.locator('button').evaluateAll((bs) => bs.filter((b) => b.offsetParent && /^0[1-6]/.test(b.textContent.trim())).map((b) => b.textContent.trim().slice(0, 2)))
    assert.ok(items.length >= 5)
    const seen = []
    for (let i = 0; i < 30 && new Set(seen).size < items.length; i++) {
      await page.keyboard.press('Tab')
      const stop = await page.evaluate(() => {
        const e = document.activeElement
        const s = getComputedStyle(e)
        return { text: e.textContent.trim().replace(/\s+/g, ' ').slice(0, 40), outline: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2 }
      })
      if (/^0[1-6]/.test(stop.text)) {
        seen.push(stop.text.slice(0, 2))
        assert.ok(stop.outline, `visible focus outline on ${stop.text}`)
      }
    }
    assert.deepEqual([...new Set(seen)].sort(), [...items].sort())
    await page.getByRole('button', { name: /Journal\s*Notes/ }).focus()
    await page.keyboard.press('Enter')
    await page.getByRole('dialog', { name: /Field Journal/ }).waitFor()
    await page.keyboard.press('Escape')
    await context.close()
    pass('Home menu: every listed item reachable with Tab, each with a ≥2px focus outline; Enter opens, Escape closes')
  }

  // 3. Touch targets at 390 × 844 on the primary navigation surfaces (audit; recorded in the report).
  {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    const page = await context.newPage()
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: /Start Expedition/ }).waitFor()
    const home = await smallTargets(page)
    assert.deepEqual(home, [], `Home targets under 44px: ${home.join('; ')}`)
    await page.getByRole('button', { name: /Start Expedition/ }).tap()
    await page.getByRole('button', { name: /Pause expedition/ }).waitFor()
    await page.getByRole('button', { name: /Pause expedition/ }).tap()
    await page.getByRole('button', { name: /^Resume$/ }).waitFor()
    const pause = await smallTargets(page, '.pause-panel, .expedition-layer')
    assert.deepEqual(pause, [], `Pause targets under 44px: ${pause.join('; ')}`)
    await page.getByRole('button', { name: /^Resume$/ }).tap()
    const hud = await smallTargets(page)
    assert.deepEqual(hud, [], `in-play targets under 44px: ${hud.join('; ')}`)
    await context.close()
    pass('390×844 touch: Home, Pause and in-play controls are all at least 44 × 44 px')
  }

  // 4. Forced colours (Windows High Contrast emulation): Home still renders its menu with no page error.
  {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, forcedColors: 'active' })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    const start = page.getByRole('button', { name: /Start Expedition/ })
    await start.waitFor()
    assert.ok((await start.boundingBox()).height >= 44)
    if (process.env.CAPTURES) await page.screenshot({ path: `${process.env.CAPTURES}/forced-colors-home.jpg`, type: 'jpeg', quality: 70 })
    assert.deepEqual(errors, [])
    await context.close()
    pass('forced-colors: Home renders its menu without errors')
  }
} finally {
  await browser.close()
}
