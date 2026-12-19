import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { getTerrainHeight3D, RESERVOIR_POS_3D, to2DCoords } from './src/game/engine/WorldCoords.ts'
import { SURVEY_CHART_ALT, SURVEY_CHART_ID, SURVEY_CHART_TITLE } from './src/game/observatory/silentMeridian.ts'
import { createInitialStoryState, reconcileStoryWithPhase4Progress } from './src/game/story/storyManager.ts'

const url = process.env.TIDELINE_TEST_URL ?? 'http://127.0.0.1:3013/'
const captures = process.env.TIDELINE_SCREEN_DIR
const saveKey = 'tideline_forest_save_v2'
const deckY = getTerrainHeight3D(0, -244) + 0.12
const relics = ['Verdant Sluice Talisman', 'Prism of Still Waters']
const sites = ['site_sunken_gate', 'site_whispering_aqueduct']
const story = reconcileStoryWithPhase4Progress(createInitialStoryState(), sites, relics, [])
story.currentChapterId = 'chapter_3'
story.chapters.chapter_3 = 'in_progress'
const save = {
  version: 4, timestamp: 1, activeScreen: 'world', story,
  player: { ...to2DCoords(-3.1, -243), stamina: 100, xp: 900, level: 4, relics },
  quests: {
    states: { quest_sunken_gate: 'completed', quest_whispering_aqueduct: 'completed', quest_silent_reservoir: 'active' },
    activeQuestId: 'quest_silent_reservoir',
    completedQuestIds: sites,
  },
  discoveredSiteIds: sites,
  unlockedLocationIds: [1, 2, 3],
}
const browser = await chromium.launch({
  executablePath: process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
if (captures) await mkdir(captures, { recursive: true })

async function open(fixture, reducedMotion, mobile = false) {
  const context = await browser.newContext({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1040, height: 740 },
    isMobile: mobile, hasTouch: mobile,
  })
  const page = await context.newPage()
  page.setDefaultTimeout(45000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(({ key, fixture, reducedMotion }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(fixture))
    localStorage.setItem('tideline_graphics_prefs_v1', JSON.stringify({ quality: 'low', autoDetectDone: true }))
    localStorage.setItem('tideline_audio_prefs_v1', JSON.stringify({ reducedMotion }))
  }, { key: saveKey, fixture, reducedMotion })

  // Access live Rapier and R3F state in this test page only. Production code has no test hook.
  // Precise distance cases use body positions; the traversal test uses real movement input.
  await page.route('**/src/game/player/PlayerController.tsx*', async route => {
    const response = await route.fetch()
    const code = await response.text()
    const callback = 'useFrame((_, delta) => {'
    assert.ok(code.includes(callback), 'Run the browser suite against the Vite dev server')
    await route.fulfill({
      response, body: code.replace(callback, `${callback}
        if (!isUnderground && bodyRef.current && !globalThis.meridianTest) {
          const render = _.gl.render;
          globalThis.meridianTest = {
            body: bodyRef.current, world, scene: _.scene, camera: _.camera, cameraControlRef,
            setRendering: enabled => { _.gl.render = enabled ? render : () => {}; }
          };
        }
      `),
    })
  })
  const ready = () => page.waitForFunction(() =>
    globalThis.meridianTest?.scene.getObjectByName('silent-meridian-cabinet'),
  undefined, { timeout: 60000 })
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
  await ready()
  return { context, page, errors, ready }
}

const readSave = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), saveKey)
const flushSave = page => page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
const inspect = page => page.getByRole('button', { name: 'Inspect survey instrument' })
const panorama = page => page.getByRole('button', { name: 'Survey panorama' })
const panel = page => page.getByRole('dialog', { name: 'The Silent Meridian' })
const screenshot = (page, name) => captures && page.screenshot({ path: `${captures}/${name}.png`, timeout: 30000 })
const place = (page, x, z, y = deckY) => page.evaluate(({ x, y, z }) => {
  const { body } = globalThis.meridianTest
  body.setTranslation({ x, y, z }, true)
  body.setLinvel({ x: 0, y: 0, z: 0 }, true)
}, { x, y, z })

const checkPlot = (actual, original) => {
  for (const field of ['currentChapterId', 'chapters', 'triggeredEvents', 'unlockedMemories']) {
    assert.deepEqual(actual.story[field], original.story[field], field)
  }
  assert.deepEqual(actual.quests, original.quests)
  assert.deepEqual(actual.unlockedLocationIds, original.unlockedLocationIds)
  for (const field of ['xp', 'level', 'relics']) assert.deepEqual(actual.player[field], original.player[field], field)
  assert.deepEqual(actual.aqueductTemple, original.aqueductTemple)
}

async function walkTo(page, x, z, jump = false) {
  const result = await page.evaluate(({ x, z, jump }) => new Promise((resolve, reject) => {
    const { body, cameraControlRef } = globalThis.meridianTest
    const start = body.translation()
    const [dx, dz] = [x - start.x, z - start.z]
    const remaining = Math.hypot(dx, dz)
    if (remaining < 0.5) return resolve(start)
    const send = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code }))
    cameraControlRef.current.yaw = Math.atan2(-dx, -dz)
    send('keydown', 'KeyC')
    send('keydown', 'KeyW')
    if (jump) {
      send('keydown', 'Space')
      send('keyup', 'Space')
    }
    const until = performance.now() + 55000
    const check = () => {
      const now = body.translation()
      const traveled = ((now.x - start.x) * dx + (now.z - start.z) * dz) / remaining
      if (traveled >= remaining - 0.25 || performance.now() > until) {
        send('keyup', 'KeyW')
        send('keyup', 'KeyC')
        if (traveled < remaining - 0.25) reject(new Error(`Could not walk to ${x},${z} from ${JSON.stringify(start)}. Stopped at ${JSON.stringify(now)}`))
        else setTimeout(() => resolve(body.translation()), 400)
      } else requestAnimationFrame(check)
    }
    requestAnimationFrame(check)
  }), { x, z, jump })
  assert.ok(Math.hypot(x - result.x, z - result.z) < 0.9, JSON.stringify({ x, z, result }))
}

async function testExpedition() {
  const { context, page, errors, ready } = await open(save, false)
  await inspect(page).waitFor({ timeout: 30000 })
  await flushSave(page)
  const before = await readSave(page)
  checkPlot(before, { ...save, aqueductTemple: before.aqueductTemple })
  assert.equal(before.story.unlockedCodexIds.filter(id => id === 'codex_celestial_observatory').length, 1)
  const geometry = await page.evaluate(() => {
    const { scene, world } = globalThis.meridianTest
    const cabinet = scene.getObjectByName('silent-meridian-cabinet')
    const base = cabinet.getWorldPosition(cabinet.position.clone())
    let bounds
    world.forEachCollider(collider => {
      const center = collider.translation()
      if (Math.hypot(center.x + 4.7, center.z + 243) < 0.001 && collider.halfExtents()) {
        const { x, y, z } = collider.halfExtents()
        bounds = [x, y, z, center.y]
      }
    })
    let shadows = 0
    cabinet.traverse(child => { if (child.castShadow) shadows++ })
    return { base: base.toArray(), bounds, shadows, chart: scene.getObjectByName('survey-chart').visible }
  })
  const near = (value, expected) => assert.ok(Math.abs(value - expected) < 1e-5, `${value} != ${expected}`)
  geometry.base.forEach((value, index) => near(value, [-4.7, 16.90659, -243][index]))
  geometry.bounds.forEach((value, index) => near(value, [0.45, 0.635, 0.95, deckY + 0.635][index]))
  assert.equal(geometry.shadows, 0)
  assert.equal(geometry.chart, false)
  await screenshot(page, 'terrace-approach')

  const skip = page.getByRole('button', { name: /^Skip \[Esc\]$/ }) // renamed from "Skip Cinematic [ESC]" in cd9832b
  await panorama(page).click()
  await skip.waitFor()
  await screenshot(page, 'observatory-panorama')
  await skip.click()
  await inspect(page).waitFor()

  for (const [x, z, reachable] of [
    [-2.59, -243, false], [-2.60, -243, true], [-2.61, -243, true],
    [-4.26, -241.7, false], [-4.24, -241.7, true],
  ]) {
    await place(page, x, z)
    await inspect(page).waitFor({ state: reachable ? 'visible' : 'hidden' })
    if (!reachable) {
      await page.keyboard.press('e')
      await skip.waitFor()
      assert.equal(await panel(page).count(), 0)
      await skip.click()
    }
  }
  await place(page, -3.1, -243)
  await inspect(page).waitFor()
  await page.keyboard.press('j')
  await page.getByRole('tab', { name: 'Observations' }).click()
  assert.equal(await page.getByRole('heading', { name: SURVEY_CHART_TITLE }).count(), 0)
  await page.keyboard.press('Escape')
  await page.keyboard.press('e')
  await panel(page).waitFor()
  await page.keyboard.press('g')
  assert.equal(await page.getByRole('dialog', { name: 'Settings' }).count(), 0)
  await panel(page).getByRole('button', { name: 'Turn Mirror A counterclockwise' }).press('Enter')
  await panel(page).getByRole('button', { name: 'Turn Mirror A counterclockwise' }).press('Space')
  await panel(page).getByText('Mirror B reached').waitFor()
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
  await ready()
  await inspect(page).click()
  await panel(page).getByText('Mirror B reached').waitFor()
  await panel(page).getByRole('button', { name: 'Reset alignment' }).click()
  await panel(page).getByText('Mirror A · 90°').waitFor()
  await panel(page).getByRole('button', { name: 'Turn Mirror A counterclockwise' }).click({ clickCount: 2 })
  await panel(page).getByRole('button', { name: 'Turn Mirror B clockwise' }).click()
  await panel(page).getByText('Receiver lit').waitFor()
  await panel(page).getByRole('img', { name: SURVEY_CHART_ALT }).waitFor()
  await page.waitForFunction(() => {
    const scene = globalThis.meridianTest.scene
    return scene.getObjectByName('survey-chart').visible &&
      Math.abs(scene.getObjectByName('survey-chart-shutter').position.z - 0.4) < 0.001
  })
  await screenshot(page, 'aligned-chart')
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
  await ready()
  await inspect(page).click()
  await panel(page).getByText('Receiver lit').waitFor()
  assert.equal((await readSave(page)).story.unlockedCodexIds.includes(SURVEY_CHART_ID), false)
  await panel(page).getByRole('button', { name: 'Record survey chart' }).click()
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
  await ready()
  await page.getByRole('button', { name: 'Read survey chart' }).click()
  await panel(page).getByText('Survey chart recorded in the Journal.').waitFor()
  assert.equal(await panel(page).getByRole('button', { name: 'Record survey chart' }).count(), 0)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Read survey chart' }).waitFor()
  await page.keyboard.press('j')
  await page.getByRole('tab', { name: 'Observations' }).click()
  const card = page.getByRole('article').filter({ has: page.getByRole('heading', { name: SURVEY_CHART_TITLE }) })
  assert.equal(await card.count(), 1)
  await card.getByRole('img', { name: SURVEY_CHART_ALT }).waitFor()
  assert.match(await card.textContent(), /315° from fixed north, and its endpoint is blank/)
  await page.keyboard.press('Escape')
  await panorama(page).click()
  await skip.waitFor()
  await skip.click()
  await flushSave(page)
  const after = await readSave(page)
  checkPlot(after, before)
  assert.equal(after.story.unlockedCodexIds.filter(id => id === SURVEY_CHART_ID).length, 1)
  assert.deepEqual(after.silentMeridian, { mirrorA: 6, mirrorB: 7 })
  assert.deepEqual(errors, [])
  console.log('PASS live placement, front/side boundaries, panorama twice, keyboard puzzle, partial/solved/recorded reloads and unchanged plot/rewards')
  await context.close()
}

async function testTraversal() {
  const { page, context, errors } = await open(save, false)
  await inspect(page).waitFor()
  // Skip WebGL draws for this movement-only test. The rendered expedition test checks the actual scene.
  await page.evaluate(() => globalThis.meridianTest.setRendering(false))
  await place(page, 16, -238, getTerrainHeight3D(16, -238) + 0.3)
  // Step up the existing terrace rim, then circle the cabinet on foot and follow the Crown path.
  await walkTo(page, 9.45, -240.5)
  await walkTo(page, 6, -240.65, true)
  for (const [x, z] of [[0, -241], [-3, -241], [-3, -245], [-6, -245.5],
    [-6, -241], [-3, -241], [-2.5, -246], [-0.5, -253], [0, -260], [-0.5, -253], [-2.5, -246],
    [0, -241], [8, -241], [16, -238]]) {
    await walkTo(page, x, z)
  }
  await page.evaluate(() => globalThis.meridianTest.setRendering(true))
  assert.deepEqual(errors, [])
  console.log('PASS live Rapier traversal around the cabinet and the Observatory–Crown route')
  await context.close()
}

async function testEarlyVisit() {
  const early = {
    ...save, version: 1, story: undefined,
    player: { ...save.player, relics: relics.slice(0, 1) },
    quests: { states: { quest_sunken_gate: 'completed' }, activeQuestId: 'quest_whispering_aqueduct', completedQuestIds: sites.slice(0, 1) },
    unlockedLocationIds: [1, 2],
  }
  const earlyRun = await open(early, true)
  await earlyRun.page.getByText('Survey instrument sealed').waitFor()
  assert.equal(await inspect(earlyRun.page).count(), 0)
  await panorama(earlyRun.page).click()
  const earlySkip = earlyRun.page.getByRole('button', { name: /^Skip \[Esc\]$/ }) // renamed from "Skip Cinematic [ESC]" in cd9832b
  await earlySkip.waitFor()
  await earlySkip.click()
  await flushSave(earlyRun.page)
  assert.equal((await readSave(earlyRun.page)).story.chapters.chapter_3, 'locked')
  assert.deepEqual(earlyRun.errors, [])
  console.log('PASS pre-Aqueduct legacy gate and reduced-motion panorama')
  await earlyRun.context.close()
}

async function testTouch() {
  const touch = await open(save, true, true)
  await touch.page.getByTitle('Toggle Virtual Touch Controls').tap()
  const action = touch.page.getByRole('button', { name: /Act \[E\]/ })
  await action.tap()
  await panel(touch.page).waitFor()
  for (const name of ['Turn Mirror A counterclockwise', 'Turn Mirror A counterclockwise', 'Turn Mirror B clockwise']) {
    await panel(touch.page).getByRole('button', { name }).tap()
  }
  await panel(touch.page).getByText('Receiver lit').waitFor()
  await screenshot(touch.page, 'touch-aligned-chart')
  await panel(touch.page).getByRole('button', { name: 'Record survey chart' }).tap()
  await panel(touch.page).getByText('Survey chart recorded in the Journal.').waitFor()
  assert.deepEqual(touch.errors, [])
  console.log('PASS mobile touch puzzle')
  await touch.context.close()
}

async function testReservoirAccess() {
  for (const recorded of [false, true]) {
    const fixture = {
      ...save,
      player: { ...save.player, ...to2DCoords(RESERVOIR_POS_3D.x, RESERVOIR_POS_3D.z) },
      story: { ...story, unlockedCodexIds: recorded ? [...story.unlockedCodexIds, SURVEY_CHART_ID] : story.unlockedCodexIds },
    }
    const { context, page, errors } = await open(fixture, true)
    await page.getByRole('button', { name: /Investigate/i }).waitFor()
    await page.keyboard.press('e')
    const dossier = page.getByRole('dialog', { name: 'Mission Dossier: The Silent Reservoir' })
    await dossier.getByRole('heading', { name: 'The Silent Reservoir' }).waitFor()
    await dossier.getByRole('button', { name: /Descend & Align Conduits/i }).click()
    await page.getByText('EXPEDITION 003').waitFor()
    await page.locator('.puzzle-board').waitFor()
    assert.deepEqual(errors, [])
    await context.close()
  }
  console.log('PASS Silent Reservoir launch with and without a recorded chart')
}

async function testFraming() {
  const { context, page, errors } = await open({
    ...save,
    silentMeridian: { mirrorA: 6, mirrorB: 'invalid' },
    story: { ...story, unlockedCodexIds: [...story.unlockedCodexIds, SURVEY_CHART_ID] },
  }, true)
  await page.getByRole('button', { name: 'Read survey chart' }).waitFor()
  assert.equal(await page.evaluate(() => globalThis.meridianTest.scene.getObjectByName('survey-chart').visible), true)
  for (const [name, yaw, sector] of [['southeast', 1.10, 1], ['northeast', 2.12, -1]]) {
    await page.evaluate(yaw => { globalThis.meridianTest.cameraControlRef.current.yaw = yaw }, yaw)
    await page.waitForFunction(sector => {
      const { camera, body } = globalThis.meridianTest
      const feet = body.translation()
      return camera.position.x - feet.x > 1 && (camera.position.z - feet.z) * sector > 0.25
    }, sector)
    await screenshot(page, 'cabinet-' + name)
  }
  assert.deepEqual(errors, [])
  await context.close()
  console.log('PASS both front camera angles and open cabinet with invalid saved detents after recording')
}

const suites = {
  expedition: testExpedition, traversal: testTraversal, early: testEarlyVisit,
  touch: testTouch, reservoir: testReservoirAccess, framing: testFraming,
}
try {
  const selection = process.argv.slice(2)
  for (const name of selection.length ? selection : Object.keys(suites)) {
    assert.ok(suites[name], 'Unknown Silent Meridian test suite: ' + name)
    await suites[name]()
  }
} finally {
  await browser.close()
}
