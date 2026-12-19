// Screenshot capture for visual review (not a test: it asserts nothing about behaviour).
// Usage: node scripts/capture-ui.mjs <outDir> [widthxheight,...] [surfaces]
//   TIDELINE_TEST_URL defaults to the local preview. Surfaces default to all listed below.
// Renders in 2D on a fresh profile (no save), so every capture shows the same reproducible state.
import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'

const url = process.env.TIDELINE_TEST_URL ?? 'http://127.0.0.1:3382/'
const out = process.argv[2] ?? 'captures'
const sizes = (process.argv[3] ?? '1280x720,390x844').split(',').map((s) => s.split('x').map(Number))
const only = process.argv[4]?.split(',')
mkdirSync(out, { recursive: true })

const browser = await chromium.launch({ executablePath: process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium', args: ['--disable-gpu'] })
const wanted = (name) => !only || only.includes(name)
const settle = (p) => p.waitForTimeout(450)

async function session([w, h]) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce' })
  await context.addInitScript(() => {
    if (!sessionStorage.getItem('capture-init')) {
      localStorage.setItem('tideline_renderer_mode', '2d')
      sessionStorage.setItem('capture-init', '1')
    }
  })
  const p = await context.newPage()
  p.setDefaultTimeout(30000)
  const btn = (name) => p.getByRole('button', { name }).first()
  const shot = async (name) => {
    if (!wanted(name)) return
    await settle(p)
    await p.screenshot({ path: `${out}/${name}-${w}x${h}.jpg`, type: 'jpeg', quality: 72 })
  }
  try {
    await p.goto(url, { waitUntil: 'domcontentloaded' })
    await btn(/Start Expedition/).waitFor()
    await shot('home')
    await btn(/Forest Basin Expedition/).click()
    await btn(/Open the Forest Basin/).waitFor()
    await shot('atlas-global')
    await btn(/Open the Forest Basin/).click()
    await shot('atlas-basin')
    await btn(/Current expedition/).click()
    await shot('dossier')
    await btn(/View mission briefing/).click()
    await shot('briefing')
    await btn(/Close map|Back|Return/).first().click().catch(() => {})
    await p.goto(url, { waitUntil: 'domcontentloaded' })
    await btn(/Start Expedition/).click()
    await btn(/Pause expedition/).waitFor()
    await p.waitForTimeout(800)
    await shot('play-2d')
    await p.keyboard.press('j')
    await p.getByRole('dialog', { name: /Field Journal/ }).waitFor()
    await shot('journal')
    await p.keyboard.press('Escape')
    await p.keyboard.press('Escape')
    await btn(/^Resume$/).waitFor()
    await shot('pause')
    await btn(/Settings/).click()
    await shot('settings')
    await p.keyboard.press('Escape')
    await btn(/Adventure Map/).click()
    await shot('pause-map')
  } catch (error) {
    console.log(`capture ${w}x${h} stopped: ${error.message.split('\n')[0]}`)
  } finally {
    await context.close()
  }
}

for (const size of sizes) await session(size)
await browser.close()
console.log(`captured into ${out}`)
