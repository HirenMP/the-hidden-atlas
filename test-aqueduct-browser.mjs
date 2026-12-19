import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const baseUrl = process.env.TIDELINE_TEST_URL ?? 'http://127.0.0.1:3011/'
const saveKey = 'tideline_forest_save_v2'
const browser = await chromium.launch({
  executablePath: process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})

try {
  const page = await browser.newPage({ viewport: { width: 640, height: 480 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error' && message.text().includes('while rendering')) {
      errors.push(message.text())
    }
  })
  // Start outside the Aqueduct with a Chapter 1 completion fixture. All Chapter 2
  // transitions below use the game UI. Reloads read whatever the game saved.
  await page.addInitScript(key => {
    if (localStorage.getItem(key)) return
    localStorage.setItem(key, JSON.stringify({
      version: 4,
      timestamp: 1,
      player: {
        x: 1530, y: 735, stamina: 100, xp: 300, level: 2,
        relics: ['Verdant Sluice Talisman'],
      },
      quests: {
        states: { quest_sunken_gate: 'completed', quest_whispering_aqueduct: 'available' },
        activeQuestId: 'quest_whispering_aqueduct',
        completedQuestIds: ['site_sunken_gate'],
      },
      discoveredSiteIds: ['site_sunken_gate', 'site_whispering_aqueduct'],
      unlockedLocationIds: [1, 2],
      activeScreen: 'world',
    }))
    localStorage.setItem('tideline_graphics_prefs_v1', JSON.stringify({ quality: 'low', autoDetectDone: true }))
    localStorage.setItem('tideline_audio_prefs_v1', JSON.stringify({ reducedMotion: true }))
  }, saveKey)

  const temple = page.getByRole('region', { name: 'The Whispering Aqueduct', exact: true })
  const coords = temple.locator('.temple-coords')
  const board = page.getByRole('dialog', { name: 'Master Hydraulic Console' })
  const skip = page.getByRole('button', { name: /Skip \[Esc\]/i })
  const readSave = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), saveKey)
  const waitForSaveField = (field, expected) => page.waitForFunction(
    ({ key, field, expected }) => JSON.parse(localStorage.getItem(key))?.aqueductTemple?.[field] === expected,
    { key: saveKey, field, expected },
  )
  const skipCinematic = async () => {
    await skip.click({ timeout: 25000 })
    await skip.waitFor({ state: 'hidden' })
  }
  const enter = async () => {
    await page.getByRole('button', { name: /Investigate/i }).waitFor({ timeout: 45000 })
    await page.keyboard.press('e')
    await page.getByRole('button', { name: /DESCEND & ALIGN CONDUITS|RE-EXAMINE CONDUIT MATRIX/ }).press("Enter")
    await temple.waitFor()
  }
  const move = async (axis, target) => {
    const index = axis === 'x' ? 1 : 2
    const [, x, z] = (await coords.textContent()).match(/Pos \[(-?[\d.]+), (-?[\d.]+)\]/)
    const start = Number(axis === 'x' ? x : z)
    if (Math.abs(start - target) < 0.65) return
    const sign = Math.sign(target - start)
    const key = axis === 'x' ? (sign > 0 ? 'd' : 'a') : (sign > 0 ? 's' : 'w')
    await page.evaluate(({ index, sign, target, key }) => new Promise((resolve, reject) => {
      const code = 'Key' + key.toUpperCase()
      const send = (type, code, key) => window.dispatchEvent(new KeyboardEvent(type, { code, key }))
      const stop = () => {
        send('keyup', code, key)
        send('keyup', 'KeyC', 'c')
      }
      send('keydown', code, key)
      const started = performance.now()
      function check() {
        const text = document.querySelector('.sunken-temple-stage .temple-coords')?.textContent
        const match = text?.match(/Pos \[(-?[\d.]+), (-?[\d.]+)\]/)
        if (match && sign * (Number(match[index]) - target) >= -0.35) {
          stop()
          setTimeout(resolve, 200)
        } else if (performance.now() - started > 45000) {
          stop()
          reject(new Error(`Walking ${key} toward ${target} stopped at ${text}`))
        } else {
          if (match && Math.abs(Number(match[index]) - target) < 5) {
            send('keydown', 'KeyC', 'c')
          }
          requestAnimationFrame(check)
        }
      }
      requestAnimationFrame(check)
    }), { index, sign, target, key })
  }
  const interact = async (id, count = 1) => {
    const prompt = temple.locator(`[data-mechanism-id="${id}"]`)
    try {
      await prompt.waitFor({ timeout: 12000 })
    } catch (error) {
      throw new Error(`Interaction ${id} unavailable at ${await coords.textContent()}`, { cause: error })
    }
    for (let i = 0; i < count; i++) {
      await page.keyboard.press('e')
      // The live mechanism ignores duplicate actions within 180 ms.
      if (i + 1 < count) await page.waitForTimeout(220)
    }
  }
  const readInscription = async (id, title) => {
    await interact(id)
    const inscription = page.getByRole('dialog', { name: title })
    await inscription.waitFor()
    await page.keyboard.press('Escape')
    await inscription.waitFor({ state: 'hidden' })
  }
  const openMaster = async () => {
    await interact('master_console')
    await board.waitFor()
  }
  const tileAt = (row, col) => board.locator('.puzzle-tile').nth(row * 5 + col)
  const rotate = async (row, col, count) => {
    for (let turn = 0; turn < count; turn++) await tileAt(row, col).click()
  }

  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', {name:/Continue Adventure/}).click()
  await enter()
  await skipCinematic()
  await waitForSaveField('entered', true)
  await temple.locator('[data-mechanism-id="exit_staircase"]').waitFor()
  assert.match(await coords.textContent(), /Descent Staircase/)
  console.log('PASS Aqueduct entrance loaded at the staircase landing')
  await move('z', 5.5)
  console.log('PASS staircase descent and arrival at the distribution hall')
  await move('x', 3)
  await move('z', 5.5)
  await readInscription('inscr_dual_tributaries', 'Diagram of the Twin Branches')
  await move('x', 0)
  await move('z', -19.4)
  await interact('master_console')
  await page.getByText(/Master Regulator Locked/).waitFor()
  assert.equal(await board.count(), 0)
  console.log('PASS exterior entry, staircase, distribution hall and locked master controls')

  await move('z', 5.5)
  await move('x', -16)
  await readInscription('inscr_west_valves', 'Valve Harmonic Tablet')
  await move('x', -23)
  await move('z', -4)
  await interact('valve_west_1')
  await move('z', 4)
  await interact('valve_west_3')
  await move('z', 0)
  await move('x', -27.5)
  await interact('valve_west_2', 2)
  await waitForSaveField('westRestored', true)
  await skipCinematic()
  assert.deepEqual((await readSave()).aqueductTemple.westValves, [1, 2, 1])

  await temple.getByTitle('Toggle Optional Progressive Hint [Q]').click()
  await waitForSaveField('hintLevel', 1)
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.getByRole('button', {name:/Continue Adventure/}).click()
  await temple.locator('.aqueduct-hint-banner').getByText(/Eastern Pressure Chamber/).waitFor()
  assert.equal((await readSave()).aqueductTemple.checkpointId, 'west_chamber')
  await temple.getByTitle('Return to Shadow Thicket').click()
  await temple.waitFor({ state: 'hidden' })
  await enter()
  await temple.locator('.aqueduct-hint-banner').getByText(/Eastern Pressure Chamber/).waitFor()
  await coords.filter({ hasText: 'Western Valve Chamber' }).waitFor()
  assert.equal((await readSave()).aqueductTemple.westRestored, true)
  console.log('PASS western branch, hint persistence, checkpoint reload and surface re-entry')

  await move('z', 5.5)
  await move('x', 16)
  await readInscription('inscr_east_pressure', 'Tablet of Hydrostatic Balance')
  await move('x', 22.5)
  await move('z', -4)
  await interact('pressure_east_1')
  await move('z', 0)
  await move('x', 27.5)
  await interact('pressure_east_2', 2)
  await waitForSaveField('eastRestored', true)
  await waitForSaveField('hintLevel', 0)
  assert.deepEqual((await readSave()).aqueductTemple.eastPressures, [2, 3, 1])

  await move('x', 0)
  await move('z', -19.4)
  await openMaster()
  await rotate(0, 1, 1)
  const pipeBeforeReload = await tileAt(0, 1).locator('svg').innerHTML()
  await page.waitForFunction(key =>
    JSON.parse(localStorage.getItem(key))?.aqueductTemple?.masterPuzzleRotations?.wa01 === 2, saveKey,
  )
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.getByRole('button', {name:/Continue Adventure/}).click()
  await coords.filter({ hasText: 'Master Control Chamber' }).waitFor()
  await move('z', -19.4)
  await openMaster()
  assert.equal(await tileAt(0, 1).locator('svg').innerHTML(), pipeBeforeReload)
  for (const [row, col, turns] of [[1, 1, 3], [2, 1, 1], [2, 2, 1], [2, 3, 1], [3, 3, 3], [4, 3, 1]]) {
    await rotate(row, col, turns)
  }
  await board.getByRole('button', { name: 'Release the Water' }).click()
  await waitForSaveField('sanctumGateOpen', true)
  await skipCinematic()
  console.log('PASS eastern branch, board reload and Master Control opens the sanctum')

  // Walk around the console dais before re-centering for the gate.
  await move('x', 3.5)
  await move('z', -26)
  await move('x', 0)
  await move('z', -36.5)
  await move('x', -2.5)
  await readInscription('inscr_aqueduct_sanctum', 'Vow of the Distribution Keepers')
  await move('x', 0)
  await move('z', -40)
  await interact('relic_pedestal')
  await waitForSaveField('relicCollected', true)
  await skipCinematic()
  await page.getByRole('button', { name: /Accept Current Sigil/ }).click()
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.getByRole('button', {name:/Continue Adventure/}).click()
  await temple.waitFor()
  await temple.getByTitle('Open Quest Journal [J]').click()
  await page.getByRole('dialog', { name: 'Expedition Field Journal' }).waitFor()
  await page.keyboard.press('Escape')
  const completed = await readSave()
  assert.equal(completed.player.xp, 800)
  assert.equal(completed.player.relics.filter(name => name === 'Prism of Still Waters').length, 1)
  assert.ok(completed.aqueductTemple.readInscriptions.includes('stela_aqueduct_sanctum'))
  assert.ok(completed.story.unlockedCodexIds.includes('relic_prism_still_waters'))
  assert.equal(await temple.getByTitle('Toggle Optional Progressive Hint [Q]').isDisabled(), true)
  await temple.getByTitle('Return to Shadow Thicket').click()
  await temple.waitFor({ state: 'hidden' })
  await page.waitForFunction(key => {
    const save = JSON.parse(localStorage.getItem(key))
    return save?.activeScreen === 'world' && save.story?.chapters.chapter_3 === 'available'
  }, saveKey)
  assert.equal((await readSave()).story.chapters.chapter_2, 'completed')
  assert.deepEqual(errors, [])
  console.log('PASS sanctum, relic, journal, post-relic resume, single reward, surface return and Chapter 3 unlock')
} finally {
  await browser.close()
}
