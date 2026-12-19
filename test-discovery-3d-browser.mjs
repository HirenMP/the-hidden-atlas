// Discovery inspection from the 3D gameplay entry points, under SwiftShader: the 3D forest, the
// Sunken Water Gate temple, the Whispering Aqueduct (including the Prism's relic-memory replay) and
// the Last Sanctuary interior. Each opens a record's inspection from that screen's own Journal,
// checks that Escape with focus on the page closes the Journal without opening Pause, and that the
// save is unchanged apart from its timestamp (inspection grants nothing).
// Needs the dev server (TIDELINE_DEV_URL): the forest teleport patches PlayerController.
// SwiftShader is a software rasterizer: this checks wiring, not GPU performance or appearance.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { getTerrainHeight3D } from './src/game/engine/WorldCoords.ts'
import { SAVE_KEY } from './src/game/save/saveManager.ts'
import { createInitialAqueductSaveData } from './src/game/temple/aqueductTypes.ts'
import { completed, partial, settle, titleOf } from './test-investigation-fixtures.mjs'

const dev = process.env.TIDELINE_DEV_URL
assert.ok(dev && new URL(dev).hostname === '127.0.0.1', 'set TIDELINE_DEV_URL to the local dev server')
const only = process.env.ONLY?.split(',')
const browser = await chromium.launch({
  executablePath: process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const results = []
const pass = (msg) => { results.push(msg); console.log('PASS', msg) }
const read = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SAVE_KEY)
// Key-order-insensitive JSON of the whole save, timestamp aside.
const canon = (v) => Array.isArray(v) ? v.map(canon)
  : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v
const progress = (s) => JSON.stringify(canon({ ...s, timestamp: 0 }))
// The baseline is taken once the game has written the save in its own shape (the fixture is not).
async function baseline(page) {
  await page.waitForFunction((key) => 'worldExpansion' in (JSON.parse(localStorage.getItem(key)) ?? {}), SAVE_KEY)
  await page.waitForTimeout(500)
  return progress(await read(page))
}
const journal = (page) => page.locator('dialog.hj-dialog[open]')
const paused = (page) => page.getByRole('dialog', { name: 'Expedition paused' })
const run = async (name, fn) => { if (!only || only.includes(name)) await fn() }

async function setup(save) {
  const context = await browser.newContext({ viewport: { width: 800, height: 600 } })
  const page = await context.newPage()
  page.setDefaultTimeout(120_000)
  page.errors = []
  page.on('pageerror', (e) => page.errors.push(e.message))
  await page.route('**/explorer_base.glb', (r) => r.fulfill({ status: 404, body: '' }))
  await page.addInitScript(({ key, raw }) => {
    if (raw && localStorage.getItem(key) === null) localStorage.setItem(key, raw)
    localStorage.setItem('tideline_renderer_mode', '3d')
    localStorage.setItem('tideline_graphics_prefs_v1', JSON.stringify({ quality: 'low', autoDetectDone: true }))
    localStorage.setItem('tideline_audio_prefs_v1', JSON.stringify({ reducedMotion: true }))
  }, { key: SAVE_KEY, raw: save ? JSON.stringify(save) : null })
  await page.route('**/src/game/player/PlayerController.tsx*', async (route) => {
    const response = await route.fetch()
    const source = await response.text()
    const anchor = 'useFrame((_, delta) => {'
    assert.ok(source.includes(anchor))
    await route.fulfill({ response, body: source.replace(anchor, `${anchor}
      if (bodyRef.current) globalThis.q = { body: bodyRef.current, underground: isUnderground }`) })
  })
  await page.goto(dev, { waitUntil: 'domcontentloaded' })
  return { context, page }
}
async function skipCinematic(page) {
  const skip = page.locator('.cinematic-skip-btn')
  try { await skip.waitFor({ timeout: 8000 }) } catch { return }
  await skip.click()
  await skip.waitFor({ state: 'hidden' })
}
async function openViaJ(page, scope) {
  await scope.focus()
  await page.keyboard.press('j')
  await journal(page).waitFor()
  return journal(page)
}
async function inspect(j, tab, title) {
  await j.getByRole('tab', { name: tab }).click()
  await j.getByRole('button', { name: `Inspect: ${title}`, exact: true }).click()
  const heading = j.locator('article.dx h2', { hasText: title })
  await heading.waitFor()
  assert.equal(await heading.evaluate((h) => h === document.activeElement), true, 'focus moves to the record title')
  for (const step of ['Observation', 'Inspection', 'Interpretation', 'Journal record', 'Further investigation']) {
    assert.match(await j.locator('article.dx').textContent(), new RegExp(step, 'i'))
  }
}
// Escape with focus on the page (not inside the dialog) closes the Journal and does not pause.
async function escapeFromBody(page) {
  await page.evaluate(() => document.activeElement?.blur())
  assert.equal(await page.evaluate(() => document.activeElement === document.body), true)
  await page.keyboard.press('Escape')
  await journal(page).waitFor({ state: 'hidden' })
  await page.waitForTimeout(250)
  assert.equal(await paused(page).count(), 0, 'Escape closed the Journal and did not open Pause')
}

try {
  // D1. 3D forest, completed campaign: inspect the Prism; its memory is The Rivers Beneath.
  await run('forest', async () => {
    const { context, page } = await setup(completed)
    await page.getByRole('button', { name: /Continue Adventure/ }).click()
    await page.waitForFunction(() => window.q?.body)
    await page.locator('.world-loading-badge').waitFor({ state: 'hidden' })
    const forest = page.locator('.forest-3d-container')
    await forest.locator('canvas').first().waitFor()
    const before = await baseline(page)
    const j = await openViaJ(page, forest.locator('canvas').first())
    const prism = titleOf('relic_prism_still_waters')
    await inspect(j, 'Relics', prism)
    const memory = j.locator('article.dx').getByText('The Rivers Beneath')
    assert.ok(await memory.count() > 0, 'the Prism shows its own memory')
    assert.doesNotMatch(await j.locator('article.dx').textContent(), /Echo of the First Current/)
    // The memory's camera path belongs to its temple: the forest offers no replay, and says where it plays.
    assert.equal(await j.getByRole('button', { name: 'Replay relic memory' }).count(), 0)
    await j.getByText('This memory replays inside the temple where it was recorded.').first().waitFor()
    await escapeFromBody(page)
    assert.equal(progress(await read(page)), before, 'inspection changed nothing but the timestamp')
    assert.deepEqual(page.errors, [])
    await context.close()
    pass('3D forest: J → Relics → Inspect the Prism shows The Rivers Beneath and no forest replay; Escape from the page closes without Pause; save unchanged')
  })

  // D2. Sunken Water Gate temple from a fresh expedition: a newly recorded entry is inspectable.
  await run('gate', async () => {
    const { context, page } = await setup(null)
    await page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
    await page.waitForFunction(() => window.q?.body)
    if (await page.locator('.cinematic-skip-btn').isVisible()) await page.keyboard.press('Escape')
    await page.locator('.world-loading-badge').waitFor({ state: 'hidden' })
    const x = -58.8, z = -110
    await page.evaluate((pos) => window.q.body.setTranslation(pos, true), { x, z, y: getTerrainHeight3D(x, z) + 0.3 })
    await page.getByRole('button', { name: /Investigate/i }).waitFor()
    await page.keyboard.press('e')
    await page.getByRole('button', { name: /DESCEND & ALIGN CONDUITS/ }).press('Enter')
    const gate = page.getByRole('region', { name: 'The Sunken Water Gate', exact: true })
    await gate.locator('canvas').first().waitFor()
    await gate.locator('.world-loading-badge').waitFor({ state: 'hidden' })
    await skipCinematic(page)
    const j = await openViaJ(page, gate)
    const latest = j.locator('.dx-latest button')
    const n = await latest.count()
    assert.ok(n >= 1, 'the Index lists the latest entries')
    const label = await latest.first().getAttribute('aria-label')
    const title = label.replace(/^Inspect: /, '')
    await latest.first().click()
    await j.locator('article.dx h2', { hasText: title }).waitFor()
    const before = await baseline(page)
    await escapeFromBody(page)
    assert.equal(progress(await read(page)), before)
    assert.deepEqual(page.errors, [])
    await context.close()
    pass(`Sunken Water Gate: J → Index → latest entry “${title}” opens its inspection; Escape from the page closes without Pause`)
  })

  // D3. Whispering Aqueduct after the Prism: Replay relic memory plays the Prism's card.
  await run('aqueduct', async () => {
    const save = settle({
      version: 5, timestamp: 1, activeScreen: 'aqueduct_temple',
      aqueductTemple: { ...createInitialAqueductSaveData(), entered: true, stage: 'western_valves', checkpointId: 'west_chamber', westValves: [1, 0, 0], hintLevel: 1 },
      player: { x: 1530, y: 735, xp: 300, level: 2, stamina: 100, relics: ['Verdant Sluice Talisman'] },
      quests: { activeQuestId: 'quest_whispering_aqueduct', completedQuestIds: ['site_sunken_gate'],
        states: { quest_sunken_gate: 'completed', quest_whispering_aqueduct: 'active' } },
      discoveredSiteIds: ['site_sunken_gate', 'site_whispering_aqueduct'], unlockedLocationIds: [1, 2],
    })
    // The Prism's record and memory as the relic event records them, without completing the temple.
    save.story.unlockedCodexIds = [...save.story.unlockedCodexIds, 'relic_prism_still_waters']
    save.story.unlockedMemories = [...save.story.unlockedMemories, 'memory_rivers_beneath']
    const { context, page } = await setup(save)
    await page.getByRole('button', { name: /Continue Adventure/ }).click()
    const aqueduct = page.getByRole('region', { name: 'The Whispering Aqueduct' })
    await aqueduct.locator('canvas').first().waitFor()
    await aqueduct.locator('.world-loading-badge').waitFor({ state: 'hidden' })
    await skipCinematic(page)
    const before = await baseline(page)
    const j = await openViaJ(page, aqueduct)
    await inspect(j, 'Relics', titleOf('relic_prism_still_waters'))
    await j.getByRole('button', { name: 'Replay relic memory' }).click()
    await journal(page).waitFor({ state: 'hidden' })
    const card = page.locator('.cinematic-memory-card')
    await card.waitFor()
    const text = await card.textContent()
    assert.match(text, /Prism of Still Waters/)
    assert.match(text, /The Rivers Beneath/)
    assert.doesNotMatch(text, /Echo of the First Current|Verdant Sluice/)
    await skipCinematic(page)
    // A replay announces no recovery: the first-collection card stays closed.
    await page.waitForTimeout(600)
    assert.equal(await page.getByRole('dialog', { name: 'Aqualith Current Sigil' }).count(), 0)
    const after = await read(page)
    assert.equal(after.aqueductTemple.checkpointId, 'west_chamber')
    assert.equal(progress(after), before, 'the replay and inspection changed nothing but the timestamp')
    assert.deepEqual(page.errors, [])
    await context.close()
    pass('Whispering Aqueduct: Inspect the Prism → Replay relic memory shows the Prism’s card (The Rivers Beneath), not the Talisman’s, and no recovery card; save unchanged')
  })

  // D4. Last Sanctuary interior (3D), Chapter 5 in progress.
  await run('sanctuary', async () => {
    const save = structuredClone(partial)
    save.sanctuary = { ...save.sanctuary, room: 'sanctuary', checkpoint: 'console' }
    const { context, page } = await setup(save)
    await page.getByRole('button', { name: /Continue Adventure/ }).click()
    const interior = page.getByRole('region', { name: 'Last Sanctuary interior' })
    await interior.waitFor()
    assert.match(await interior.getAttribute('class'), /\bmode-3d\b/)
    const before = await baseline(page)
    await interior.getByRole('button', { name: 'Journal [J]' }).click()
    await journal(page).waitFor()
    await inspect(journal(page), 'Inscriptions', 'Crossing Allocations')
    await journal(page).locator('table.dx-roster').waitFor()
    await escapeFromBody(page)
    const after = await read(page)
    assert.equal(after.sanctuary.checkpoint, 'console')
    assert.equal(progress(after), before)
    assert.deepEqual(page.errors, [])
    await context.close()
    pass('Last Sanctuary interior (3D): Journal [J] → Inspect the allocations shows the roster; Escape from the page closes without Pause; checkpoint kept')
  })
} finally {
  await browser.close()
}
console.log(`${results.length} 3D discovery scenarios passed`)
