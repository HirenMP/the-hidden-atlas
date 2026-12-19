// Evidence Board reached from the real gameplay entry points, 3D renderer under SwiftShader:
// the 3D forest (J), the Sunken Water Gate temple (J), the Whispering Aqueduct (J) and the Last
// Sanctuary interior (Journal [J]). Each edit must reach storage through that screen's writer.
// Needs the dev server (TIDELINE_DEV_URL) because the forest teleport patches PlayerController.
// SwiftShader is a software rasterizer: this checks wiring, not GPU performance or appearance.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { getTerrainHeight3D } from './src/game/engine/WorldCoords.ts'
import { SAVE_KEY } from './src/game/save/saveManager.ts'
import { createInitialAqueductSaveData } from './src/game/temple/aqueductTypes.ts'
import { partial } from './test-investigation-fixtures.mjs'

const dev = process.env.TIDELINE_DEV_URL
assert.ok(dev && new URL(dev).hostname === '127.0.0.1', 'set TIDELINE_DEV_URL to the local dev server')
const browser = await chromium.launch({
  executablePath: process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
})
const results = []
const pass = (msg) => { results.push(msg); console.log('PASS', msg) }
const read = (page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), SAVE_KEY)
const journal = (page) => page.locator('dialog.hj-dialog[open]')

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
// Underground screens open with an entry cinematic; their J key is ignored until it ends.
async function skipCinematic(page) {
  const skip = page.locator('.cinematic-skip-btn')
  try { await skip.waitFor({ timeout: 8000 }) } catch { return }
  await skip.click()
  await skip.waitFor({ state: 'hidden' })
}
async function boardViaJ(page, scope) {
  await scope.focus()
  await page.keyboard.press('j')
  await journal(page).waitFor()
  await journal(page).getByRole('tab', { name: 'Evidence' }).click()
  await journal(page).locator('.hj-evidence').waitFor()
  return journal(page)
}
async function recordHypothesis(page, j, text) {
  await j.getByLabel('Your hypothesis').fill(text)
  await j.getByRole('button', { name: 'Record hypothesis' }).click()
  await j.locator('.hj-board-notice', { hasText: /Recorded|Hypothesis recorded/ }).waitFor()
  assert.equal(await j.locator('.hj-board-status').innerText(), 'Your notes are saved with this expedition.')
}
async function closeJournal(page) {
  await page.keyboard.press('Escape')
  await journal(page).waitFor({ state: 'hidden' })
}

try {
  // E1 + E2. 3D forest, then the Sunken Water Gate temple, in one fresh expedition.
  {
    const { context, page } = await setup(null)
    await page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
    await page.waitForFunction(() => window.q?.body)
    if (await page.locator('.cinematic-skip-btn').isVisible()) await page.keyboard.press('Escape')
    await page.locator('.world-loading-badge').waitFor({ state: 'hidden' })
    const forest = page.locator('.forest-3d-container')
    await forest.locator('canvas').first().waitFor()
    let j = await boardViaJ(page, forest.locator('canvas').first())
    assert.doesNotMatch(await j.locator('.hj-board-status').innerText(), /Read-only/)
    await recordHypothesis(page, j, 'Noted in the 3D forest.')
    assert.deepEqual((await read(page)).investigation.hypotheses.map((h) => h.text), ['Noted in the 3D forest.'])
    await closeJournal(page)
    pass('3D forest: J opens the Journal, the Evidence Board is editable and the note is stored')

    const x = -58.8, z = -110
    await page.evaluate((pos) => window.q.body.setTranslation(pos, true), { x, z, y: getTerrainHeight3D(x, z) + 0.3 })
    await page.getByRole('button', { name: /Investigate/i }).waitFor()
    await page.keyboard.press('e')
    await page.getByRole('button', { name: /DESCEND & ALIGN CONDUITS/ }).press('Enter')
    const gate = page.getByRole('region', { name: 'The Sunken Water Gate', exact: true })
    await gate.locator('canvas').first().waitFor()
    await gate.locator('.world-loading-badge').waitFor({ state: 'hidden' })
    await skipCinematic(page)
    j = await boardViaJ(page, gate)
    await j.getByRole('group', { name: 'Evidence board views' }).getByRole('button', { name: /^Case file/ }).click()
    const row = j.locator('.hj-hyp', { hasText: 'Noted in the 3D forest.' })
    await row.getByRole('button', { name: 'Set aside' }).click()
    await j.locator('.hj-board-notice', { hasText: 'Hypothesis set aside.' }).waitFor()
    assert.deepEqual((await read(page)).investigation.hypotheses.map((h) => h.status), ['set_aside'])
    await closeJournal(page)
    assert.deepEqual(page.errors, [])
    await context.close()
    pass('Sunken Water Gate temple: J opens the same board; the earlier note is shown and the edit is stored')
  }

  // E3. Whispering Aqueduct, restored from its own checkpoint (a v5 save, migrated to v6 on load).
  {
    const save = {
      version: 5, timestamp: 1, activeScreen: 'aqueduct_temple',
      aqueductTemple: { ...createInitialAqueductSaveData(), entered: true, stage: 'western_valves', checkpointId: 'west_chamber', westValves: [1, 0, 0], hintLevel: 1 },
      player: { x: 1530, y: 735, xp: 300, level: 2, stamina: 100, relics: ['Verdant Sluice Talisman'] },
      quests: { activeQuestId: 'quest_whispering_aqueduct', completedQuestIds: ['site_sunken_gate'],
        states: { quest_sunken_gate: 'completed', quest_whispering_aqueduct: 'active' } },
      discoveredSiteIds: ['site_sunken_gate', 'site_whispering_aqueduct'], unlockedLocationIds: [1, 2],
    }
    const { context, page } = await setup(save)
    await page.getByRole('button', { name: /Continue Adventure/ }).click()
    const aqueduct = page.getByRole('region', { name: 'The Whispering Aqueduct' })
    await aqueduct.locator('canvas').first().waitFor()
    await aqueduct.locator('.world-loading-badge').waitFor({ state: 'hidden' })
    await skipCinematic(page)
    const j = await boardViaJ(page, aqueduct)
    await recordHypothesis(page, j, 'Noted in the aqueduct.')
    const stored = await read(page)
    assert.deepEqual(stored.investigation.hypotheses.map((h) => h.text), ['Noted in the aqueduct.'])
    assert.equal(stored.aqueductTemple.checkpointId, 'west_chamber', 'the notes write leaves the temple checkpoint alone')
    assert.deepEqual(stored.aqueductTemple.westValves, [1, 0, 0])
    await closeJournal(page)
    assert.deepEqual(page.errors, [])
    await context.close()
    pass('Whispering Aqueduct: J opens the board from the restored checkpoint; the note is stored and the temple state is untouched')
  }

  // E4. Last Sanctuary interior (3D), Chapter 5 in progress.
  {
    const save = structuredClone(partial)
    save.sanctuary = { ...save.sanctuary, room: 'sanctuary', checkpoint: 'console' }
    const { context, page } = await setup(save)
    await page.getByRole('button', { name: /Continue Adventure/ }).click()
    const interior = page.getByRole('region', { name: 'Last Sanctuary interior' })
    await interior.waitFor()
    assert.match(await interior.getAttribute('class'), /\bmode-3d\b/, 'the interior is the 3D renderer, not the flat fallback')
    await interior.getByRole('button', { name: 'Journal [J]' }).click()
    await journal(page).waitFor()
    await journal(page).getByRole('tab', { name: 'Evidence' }).click()
    const j = journal(page)
    await j.locator('.hj-evidence').waitFor()
    await recordHypothesis(page, j, 'Noted in the Sanctuary.')
    const stored = await read(page)
    assert.deepEqual(stored.investigation.hypotheses.map((h) => h.text), ['Noted in the Sanctuary.'])
    assert.equal(stored.sanctuary.room, 'sanctuary')
    assert.equal(stored.sanctuary.checkpoint, 'console')
    await closeJournal(page)
    assert.deepEqual(page.errors, [])
    await context.close()
    pass('Last Sanctuary interior: Journal [J] opens the board; the note is stored and the Sanctuary checkpoint is untouched')
  }
} finally {
  await browser.close()
}
console.log(`${results.length} entry points passed`)
