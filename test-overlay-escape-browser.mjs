// Overlay and Escape consistency (overnight Stage 2.5). Paths the other suites do not already cover:
// in-play Journal [J] and Map [M] close on Escape without also opening Pause, Home's Journal and
// Settings close on Escape back to Home, and Escape with nothing open pauses exactly once.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const url = process.env.TIDELINE_TEST_URL ?? 'http://127.0.0.1:3382/'
const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--disable-gpu'] })
const context = await browser.newContext({ viewport: { width: 1280, height: 720 } })
await context.addInitScript(() => {
  localStorage.setItem('tideline_renderer_mode', '2d')
  localStorage.setItem('tideline_audio_prefs_v1', JSON.stringify({ reducedMotion: true }))
})
const p = await context.newPage()
const errors = []
p.on('pageerror', e => errors.push(e.message))
p.setDefaultTimeout(45000)
const btn = name => p.getByRole('button', { name }).first()
const openDialogs = () => p.locator('dialog[open]').evaluateAll(d => d.map(x => x.getAttribute('aria-label') || x.className))
const paused = () => p.getByRole('button', { name: /^Resume$/ }).isVisible()
try {
  await p.goto(url, { waitUntil: 'domcontentloaded' })
  await btn(/Start Expedition/).waitFor()

  // Home overlays return to Home.
  await btn(/^03\s*Journal|Journal\s*Notes/).click()
  await p.getByRole('dialog', { name: /Field Journal/ }).waitFor()
  await p.keyboard.press('Escape')
  await p.getByRole('dialog', { name: /Field Journal/ }).waitFor({ state: 'hidden' })
  await btn(/Settings\s*Sound/).click()
  const settings = p.getByRole('dialog', { name: 'Settings', exact: true })
  await settings.first().waitFor()
  await p.keyboard.press('Escape')
  await settings.first().waitFor({ state: 'hidden' })
  await btn(/Start Expedition/).waitFor()
  assert.deepEqual(await openDialogs(), ['Adventure Home'])

  await btn(/Start Expedition/).click()
  await btn(/Pause expedition/).waitFor()

  // Journal in play: Escape closes it and does not also pause.
  await p.keyboard.press('j')
  await p.getByRole('dialog', { name: /Field Journal/ }).waitFor()
  await p.keyboard.press('Escape')
  await p.getByRole('dialog', { name: /Field Journal/ }).waitFor({ state: 'hidden' })
  await p.waitForTimeout(300)
  assert.equal(await paused(), false, 'Escape from the Journal must not open Pause')

  // Atlas in play (M): Escape steps back one level — basin survey → whole atlas → field — and never pauses.
  await p.keyboard.press('m')
  await btn(/Open the Forest Basin/).click()
  await btn(/^Global atlas$/).waitFor()
  await p.keyboard.press('Escape')
  await btn(/Resume exploring/).waitFor()
  await p.keyboard.press('Escape')
  await btn(/Resume exploring/).waitFor({ state: 'hidden' })
  await btn(/Pause expedition/).waitFor()
  await p.waitForTimeout(300)
  assert.equal(await paused(), false, 'Escape from the Atlas must not open Pause')

  // Nothing open: Escape pauses, Escape again resumes.
  await p.keyboard.press('Escape')
  await btn(/^Resume$/).waitFor()
  await p.keyboard.press('Escape')
  await btn(/^Resume$/).waitFor({ state: 'hidden' })
  assert.deepEqual(await openDialogs(), [])
  assert.deepEqual(errors, [])
  console.log('PASS Home Journal/Settings and in-play Journal close on Escape without pausing; in-play Atlas steps back basin → atlas → field on Escape without pausing; Escape pauses and resumes once')
} finally {
  await browser.close()
}
