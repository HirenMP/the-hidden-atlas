import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { SAVE_KEY } from './src/game/save/saveManager.ts'
import { SAVE_LOCK_NAME } from './src/game/save/saveSession.ts'
import { puzzleLevels } from './src/game/puzzleLevels.ts'
import { simulateWater } from './src/game/puzzleLogic.ts'
import { to2DCoords } from './src/game/engine/WorldCoords.ts'
import { toThresholdMap } from './src/game/threshold/thresholdWorld.ts'
import {
  EMERGENCY_SPILL_ID, ROOT_FEED_ID, THRESHOLD_REWARD, THRESHOLD_SITE_ID, TRANSIT_ORDER_ID,
} from './src/game/threshold/thresholdProgress.ts'

const url = process.env.TIDELINE_TEST_URL ?? 'http://127.0.0.1:3042/'
const devUrl = process.env.TIDELINE_DEV_URL ?? 'http://127.0.0.1:3041/'
const browser = await chromium.launch({
  executablePath: process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const sites = ['site_sunken_gate', 'site_whispering_aqueduct', 'site_silent_reservoir']
const oldSave = {
  version: 1, timestamp: 1, activeScreen: 'world',
  player: { ...to2DCoords(-40, 148), xp: 1550, level: 6, stamina: 100,
    relics: ['Verdant Sluice Talisman', 'Prism of Still Waters', 'Core of the Deep Cistern'] },
  quests: { states: {}, activeQuestId: null, completedQuestIds: sites },
  unlockedLocationIds: [1, 2, 3, 4], discoveredSiteIds: sites,
}
const readSave = (page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_KEY)
const rawSave = (page) => page.evaluate(key => localStorage.getItem(key), SAVE_KEY)
const visibleButton = (page, name) => page.getByRole('button', { name })
const dialog = (page, name) => page.getByRole('dialog', { name })
const panelClose = (page, name) => dialog(page, name).getByRole('button', { name: 'Close expedition panel' }).click()
const routeMap = (page) => visibleButton(page, /Map \[M\]/).click()

async function setup(context, { fixture, mode = '2d', address = url, trace = false, readFault = false } = {}) {
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(45_000)
  await page.addInitScript(({ fixture, mode, key, lockName, readFault }) => {
    if (fixture && localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(fixture))
    if (!sessionStorage.getItem('test-renderer-set')) {
      localStorage.setItem('tideline_renderer_mode', mode)
      sessionStorage.setItem('test-renderer-set', '1')
    }
    localStorage.setItem('tideline_graphics_prefs_v1', JSON.stringify({ quality: 'low', autoDetectDone: true }))
    localStorage.setItem('tideline_audio_prefs_v1', JSON.stringify({ reducedMotion: true }))
    if (readFault) {
      const locks = navigator.locks.request.bind(navigator.locks)
      const getItem = Storage.prototype.getItem
      let granting = false
      let remaining = true
      navigator.locks.request = (name, opts, callback) => locks(name, opts, async (lock) => {
        granting = name === lockName
        try { return await callback(lock) } finally { granting = false }
      })
      Storage.prototype.getItem = function (name) {
        if (granting && remaining && name === key) {
          remaining = false
          throw new Error('one-time Forbidden Threshold handoff read fault')
        }
        return getItem.call(this, name)
      }
    }
  }, { fixture, mode, key: SAVE_KEY, lockName: SAVE_LOCK_NAME, readFault })
  if (trace) {
    // Observe the live body and align the test camera. Travel uses the game's
    // keyboard handlers and Rapier. The test never sets the body's transform.
    await page.route('**/src/game/player/PlayerController.tsx*', async (route) => {
      const response = await route.fetch()
      const source = await response.text()
      const anchor = 'useFrame((_, delta) => {'
      assert.ok(source.includes(anchor), '3D traversal trace requires the Vite dev URL')
      await route.fulfill({ response, body: source.replace(anchor, `${anchor}
        if (!isUnderground && bodyRef.current) {
          globalThis.thresholdBody = bodyRef.current
          globalThis.thresholdCamera = cameraControlRef.current
          globalThis.thresholdPhysics = world
          if (globalThis.thresholdRenderer?.gl !== _.gl) {
            globalThis.thresholdRenderer = { gl: _.gl, render: _.gl.render }
          }
        }`) })
    })
  }
  await page.goto(address, { waitUntil: 'domcontentloaded' })
  if (!readFault) await page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
  return { page, errors }
}

async function solve(page, id, existing = {}) {
  const original = puzzleLevels.find(level => level.id === id)
  const board = structuredClone(original)
  const movable = board.tiles.filter(({ tile }) => !tile.fixed && tile.kind !== 'empty')
  function find(index) {
    if (index === movable.length) return simulateWater(board).success
    for (let turn = 0; turn < 4; turn++) {
      movable[index].tile.rotation = turn
      if (find(index + 1)) return true
    }
    return false
  }
  assert.ok(find(0))
  const tiles = page.locator('.puzzle-board .puzzle-tile')
  for (const { row, col, tile } of movable) {
    const index = row * board.cols + col
    const current = existing[tile.id] ?? original.tiles[index].tile.rotation
    const turns = (tile.rotation - current + 4) % 4
    for (let i = 0; i < turns; i++) await tiles.nth(index).click()
  }
}

async function walk2d(page, worldX, worldZ, tolerance = 15, surface = false) {
  const target = surface ? { x: worldX, y: worldZ } : toThresholdMap(worldX, worldZ)
  await page.evaluate(({ target, tolerance }) => new Promise((resolve, reject) => {
    const held = new Set()
    const release = () => {
      for (const code of held) window.dispatchEvent(new KeyboardEvent('keyup', { code }))
      held.clear()
    }
    const deadline = performance.now() + 45_000
    let lastInput = 0
    const tick = () => {
      const match = document.querySelector('.compact-coords')?.textContent?.match(/\[(\d+), (\d+)\]/)
      if (match) {
        const dx = target.x - Number(match[1])
        const dy = target.y - Number(match[2])
        if (Math.hypot(dx, dy) < tolerance) { release(); resolve(); return }
        const next = new Set()
        if (Math.abs(dx) >= tolerance / 2) next.add(dx < 0 ? 'KeyA' : 'KeyD')
        if (Math.abs(dy) >= tolerance / 2) next.add(dy < 0 ? 'KeyW' : 'KeyS')
        for (const code of held) if (!next.has(code)) {
          window.dispatchEvent(new KeyboardEvent('keyup', { code })); held.delete(code)
        }
        const repeat = performance.now() - lastInput > 180
        for (const code of next) if (!held.has(code) || repeat) {
          window.dispatchEvent(new KeyboardEvent('keydown', { code, repeat: held.has(code) })); held.add(code)
        }
        if (repeat) lastInput = performance.now()
      }
      if (performance.now() > deadline) {
        release()
        reject(new Error(`Could not walk to ${JSON.stringify(target)} from ${match?.[0]}`))
      } else requestAnimationFrame(tick)
    }
    tick()
  }), { target, tolerance })
  console.log(`Walked 2D trail to ${worldX}, ${worldZ}`)
}

async function walk3d(page, x, z, tolerance = 1.35) {
  await page.waitForFunction(() => globalThis.thresholdBody)
  const body = await page.evaluate(({ x, z, tolerance }) => new Promise((resolve, reject) => {
    const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code }))
    // Keep Rapier, the player, camera and telemetry active on software GPUs.
    // Restore real rendering before assertions against the next station.
    const { gl, render } = globalThis.thresholdRenderer
    gl.render = () => {}
    const deadline = performance.now() + 35_000
    let lastInput = 0
    const tick = () => {
      const pos = globalThis.thresholdBody.translation()
      const remaining = Math.hypot(x - pos.x, z - pos.z)
      if (remaining < tolerance || performance.now() > deadline) {
        key('keyup', 'KeyW')
        gl.render = render
        if (remaining < tolerance) resolve(pos)
        else {
          const obstacles = []
          globalThis.thresholdPhysics.forEachCollider(collider => {
            const center = collider.translation()
            if (Math.hypot(center.x - pos.x, center.z - pos.z) < 3) {
              obstacles.push({ center, type: collider.shapeType() })
            }
          })
          reject(new Error(`Could not walk to ${x},${z}; stopped at ${JSON.stringify(pos)}. Nearby colliders ${JSON.stringify(obstacles)}`))
        }
        return
      }
      globalThis.thresholdCamera.yaw = Math.atan2(pos.x - x, pos.z - z)
      if (performance.now() - lastInput > 200) {
        key('keydown', 'KeyW')
        lastInput = performance.now()
      }
      requestAnimationFrame(tick)
    }
    tick()
  }), { x, z, tolerance })
  console.log(`Walked to ${x}, ${z}; feet at ${body.x.toFixed(2)}, ${body.y.toFixed(2)}, ${body.z.toFixed(2)}`)
  return body
}

async function inspect(page, action, name, keyboard = false) {
  const button = visibleButton(page, new RegExp(action, 'i'))
  await button.waitFor()
  if (keyboard) await page.keyboard.press('e')
  else await button.click()
  const active = dialog(page, name)
  await active.waitFor()
  return active
}

const readThreshold = (page) => inspect(page, 'Read the Threshold plate', 'Forbidden Threshold', true)
const inspectBoard = (page) => inspect(page, 'Inspect Sentinel Bypass', 'Monolith of Echoes', true)
const releaseWater = (page) => visibleButton(page, 'Release the Water')

function assertCompletion(save) {
  assert.equal(save.player.xp, 1950)
  assert.equal(save.player.level, 7)
  assert.equal(save.player.relics.filter(name => name === THRESHOLD_REWARD.relicName).length, 1)
  assert.equal(save.quests.completedQuestIds.filter(id => id === THRESHOLD_SITE_ID).length, 1)
  assert.equal(save.quests.states.quest_uncharted_tributaries, 'completed')
  assert.equal(save.story.currentChapterId, 'chapter_5')
  assert.equal(save.story.chapters.chapter_5, 'available')
  assert.equal(save.story.chapters.final_chapter, 'locked')
  assert.equal(save.threshold.completed, true)
  assert.equal(save.threshold.checkpoint, 'monolith')
  assert.ok(save.unlockedLocationIds.includes(5))
  assert.equal(save.story.triggeredEvents.filter(id => id === 'sentinel_bypass_restored').length, 1)
  for (const id of [ROOT_FEED_ID, EMERGENCY_SPILL_ID, TRANSIT_ORDER_ID]) {
    assert.equal(save.story.unlockedCodexIds.filter(entry => entry === id).length, 1)
  }
}

async function testFresh2D() {
  const context = await browser.newContext({ viewport: { width: 1180, height: 757 } })
  try {
    const { page, errors } = await setup(context)
    await routeMap(page)
    await visibleButton(page,/Open the Forest Basin/).click()
    assert.ok(await visibleButton(page, /The Forbidden Threshold/).isDisabled())
    assert.ok(await visibleButton(page, /The Last Sanctuary/).isDisabled())
    await page.locator('.an-list--index').getByRole('button',{name:/The Sunken Gate/}).click()
    await visibleButton(page,/Open dossier/).click()
    for (const id of ['sunken-gate', 'whispering-aqueduct', 'silent-reservoir']) {
      await visibleButton(page, /View mission briefing/i).click()
      await visibleButton(page, /Start Mission/).click()
      await solve(page, id)
      await releaseWater(page).click()
      if (id === 'silent-reservoir') {
        await page.getByText(/The cistern is holding/).waitFor()
        assert.equal((await readSave(page)).player.xp, 1550)
      }
      await visibleButton(page, /Move to Next Section/).click()
    }
    await visibleButton(page, /View mission briefing/i).click()
    await visibleButton(page, 'Follow the southern overflow').click()
    assert.equal(await page.locator('.puzzle-board').count(), 0)
    await walk2d(page, -42, 175)
    const threshold = await readThreshold(page)
    await threshold.getByRole('button', { name: 'Begin Uncharted Tributaries' }).click()
    await panelClose(page, 'Forbidden Threshold')
    await routeMap(page)
    await dialog(page, 'Abyssal Wilds field map').getByText('Eternal Grove', { exact: true }).first().waitFor()
    await panelClose(page, 'Abyssal Wilds field map')

    for (const [x,z] of [[-42,184],[-45,193],[-69,197]]) await walk2d(page, x, z)
    const grove = await inspect(page, 'Inspect the root feed', 'Eternal Grove')
    await grove.getByRole('button', { name: 'Record the root feed' }).click()
    await panelClose(page, 'Eternal Grove')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
    await visibleButton(page, /Inspect the root feed/).waitFor()
    assert.equal((await readSave(page)).threshold.rootFeed, true)

    for (const [x,z] of [[-92,208],[-102,224],[-79,238],[-66,238]]) await walk2d(page, x, z)
    for (const [x,z] of [[-59,238],[-53.4,238]]) await walk2d(page, x, z, 10)
    const blackwater = await inspect(page, 'Inspect the emergency spill', 'Blackwater Basin')
    await blackwater.getByRole('button', { name: 'Record the emergency spill' }).click()
    await panelClose(page, 'Blackwater Basin')
    for (const [x,z] of [[-41,235],[-19,222.2]]) await walk2d(page, x, z)
    const station = await inspectBoard(page)
    await station.getByRole('button', { name: 'Open Sentinel Bypass' }).click()
    await page.locator('.puzzle-board .puzzle-tile').nth(1).click()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
    const resumed = await inspectBoard(page)
    await resumed.getByRole('button', { name: 'Open Sentinel Bypass' }).click()
    const saved = await readSave(page)
    assert.equal(saved.threshold.checkpoint, 'monolith')
    assert.equal(saved.threshold.rotations.ps01, 3)
    assert.equal(saved.story.chapters.chapter_5, 'locked')
    await solve(page, 'primordial-sanctuary', saved.threshold.rotations)
    const immediate = await releaseWater(page).evaluate((button, key) => {
      button.click()
      button.click()
      return JSON.parse(localStorage.getItem(key))
    }, SAVE_KEY)
    assertCompletion(immediate)
    await page.getByText('Sentinel Bypass restored', { exact: true }).waitFor()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
    const restored = await inspectBoard(page)
    await restored.getByRole('button', { name: 'Replay Sentinel Bypass' }).click()
    await solve(page, 'primordial-sanctuary')
    await releaseWater(page).click()
    await page.getByText('Sentinel Bypass replayed', { exact: true }).waitFor()
    await visibleButton(page, 'Return to exploration').click()
    assertCompletion(await readSave(page))
    for (const [x,z] of [[0,229],[24,238]]) await walk2d(page, x, z)
    const catacombs = await inspect(page, 'Inspect the Catacombs entrance', 'Forgotten Catacombs')
    await catacombs.getByText(/Chapter 5, The Last Sanctuary, is available/).waitFor()
    await panelClose(page, 'Forgotten Catacombs')
    await page.keyboard.press('j')
    const journal = dialog(page, 'Expedition Field Journal')
    await journal.getByRole('tab', { name: 'Inscriptions' }).click()
    assert.equal(await journal.getByRole('heading', { name: "The Warden's Transit Order" }).count(), 1)
    assert.deepEqual(errors, [])
    console.log('PASS fresh 2D, Reservoir lead, physical route, evidence, checkpoint reloads, duplicate callback, replay, Journal and Chapter 5')
  } finally { await context.close() }
}

async function testLegacy3D() {
  const context = await browser.newContext({ viewport: { width: 880, height: 640 } })
  try {
    const { page, errors } = await setup(context, { fixture: oldSave, mode: '3d', address: devUrl, trace: true })
    assert.equal((await readSave(page)).player.xp, 1550)
    await inspect(page, 'Follow the southern overflow', 'Southern Overflow Trail')
    await visibleButton(page, 'Enter the Abyssal Wilds').click()
    await walk3d(page, -42, 174, 3)
    const threshold = await readThreshold(page)
    await threshold.getByRole('button', { name: 'Begin Uncharted Tributaries' }).click()
    await panelClose(page, 'Forbidden Threshold')
    for (const [x,z] of [[-42,183],[-51,186],[-67,196]]) await walk3d(page, x, z)
    const grove = await inspect(page, 'Inspect the root feed', 'Eternal Grove')
    await grove.getByRole('button', { name: 'Record the root feed' }).click()
    await panelClose(page, 'Eternal Grove')

    for (const [x,z] of [[-79,206],[-94,216],[-99,226],[-84,232],[-71,238],[-65,238],[-59,238],[-53.4,238]]) {
      await walk3d(page, x, z, z === 238 ? 0.85 : 1.75)
    }
    const blackwater = await inspect(page, 'Inspect the emergency spill', 'Blackwater Basin')
    await blackwater.getByRole('button', { name: 'Record the emergency spill' }).click()
    await panelClose(page, 'Blackwater Basin')

    for (const [x,z] of [[-45,238],[-36,232],[-25,227],[-19,222.2]]) await walk3d(page, x, z)
    const station = await inspectBoard(page)
    await station.getByRole('button', { name: 'Open Sentinel Bypass' }).click()
    await solve(page, 'primordial-sanctuary')
    await releaseWater(page).click()
    await page.getByText('Sentinel Bypass restored', { exact: true }).waitFor()
    assertCompletion(await readSave(page))
    await visibleButton(page, 'Return to the Monolith').click()
    await page.keyboard.press('g')
    await visibleButton(page, /^2d$/i).click()
    await visibleButton(page, /Inspect Sentinel Bypass/).waitFor()
    assertCompletion(await readSave(page))
    await visibleButton(page, /Switch to 3D Forest/).click()
    await visibleButton(page, /Inspect Sentinel Bypass/).waitFor()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
    await visibleButton(page, /Inspect Sentinel Bypass/).waitFor()
    assertCompletion(await readSave(page))
    assert.deepEqual(errors, [])
    console.log('PASS v1 returning 3D save, physical route and causeway, both records, sentinel win, both renderer transitions and reload')
  } finally { await context.close() }
}

async function testSurfaceConnector() {
  const context = await browser.newContext({ viewport: { width: 900, height: 600 } })
  try {
    const fixture = { ...oldSave, player: { ...oldSave.player, x: 920, y: 1680 } }
    const { page, errors } = await setup(context, { fixture })
    await page.locator('.forest-canvas').waitFor()
    for (const [x,y] of [[920,1740],[952,1835],[940,1950],[935,2110],[914,2257]]) {
      await walk2d(page, x, y, 16, true)
    }
    await inspect(page, 'Follow the southern overflow', 'Southern Overflow Trail')
    await visibleButton(page, 'Enter the Abyssal Wilds').click()
    await inspect(page, 'Leave the Abyssal Wilds', 'Southern Overflow Trail')
    await visibleButton(page, 'Return to the Forgotten Ruins').click()
    await page.waitForFunction(key => JSON.parse(localStorage.getItem(key))?.threshold?.inRoute === false, SAVE_KEY)
    const snapshot = await readSave(page)
    assert.equal(snapshot.story.currentChapterId, 'chapter_4')
    assert.equal(snapshot.story.chapters.chapter_5, 'locked')
    assert.equal(snapshot.player.xp, 1550)
    assert.deepEqual(errors, [])
    console.log('PASS walking from the Reservoir to the physical 2D connector and returning to the Forgotten Ruins')
  } finally { await context.close() }
}

const atMonolith = {
  ...oldSave, version: 4,
  threshold: { version: 1, inRoute: true, entered: true, rootFeed: true, emergencySpill: true, checkpoint: 'monolith', completed: false, rotations: {} },
}

async function testFaultsAndTouch() {
  const context = await browser.newContext({ viewport: { width: 350, height: 440 }, hasTouch: true })
  try {
    const { page, errors } = await setup(context, { fixture: atMonolith })
    const hit = async (button) => {
      const box = await button.boundingBox()
      assert.ok(box && box.width >= 32 && box.height >= 30)
      const x = box.x + box.width / 2
      const y = box.y + box.height / 2
      assert.ok(x >= 0 && x < 350 && y >= 0 && y < 440)
      assert.equal(await button.evaluate((node, [x,y]) => node.contains(document.elementFromPoint(x,y)), [x,y]), true)
      await page.touchscreen.tap(x, y)
    }
    await visibleButton(page, /Inspect Sentinel Bypass/).waitFor()
    await hit(visibleButton(page, /Inspect Sentinel Bypass/))
    await hit(visibleButton(page, 'Open Sentinel Bypass'))
    const board = dialog(page, 'Sentinel Bypass')
    await board.waitFor()
    const layout = await board.evaluate((element) => ({
      dialog: element.getBoundingClientRect().toJSON(),
      bodyScrollable: element.querySelector('.threshold-dialog-body').scrollHeight > element.querySelector('.threshold-dialog-body').clientHeight,
    }))
    assert.ok(layout.dialog.top >= 0 && layout.dialog.bottom <= 440)
    assert.equal(layout.bodyScrollable, true)
    await hit(page.locator('.puzzle-board .puzzle-tile').nth(1))
    await solve(page, 'primordial-sanctuary', { ps01: 3 })

    const waiting = await setup(context, { readFault: true })
    await waiting.page.getByText('Only one tab can play at a time', { exact: false }).waitFor()
    assert.equal(await waiting.page.locator('.puzzle-board').count(), 0)
    await page.evaluate(key => {
      const original = Storage.prototype.setItem
      let rejected = false
      Storage.prototype.setItem = function (name, value) {
        if (!rejected && name === key && JSON.parse(value).threshold?.completed) {
          rejected = true
          throw new Error('one-time sentinel reward write fault')
        }
        return original.call(this, name, value)
      }
    }, SAVE_KEY)
    await releaseWater(page).click()
    await board.getByText(/Progress could not be saved/).waitFor()
    const rejected = await readSave(page)
    assert.equal(rejected.player.xp, 1550)
    assert.equal(rejected.story.chapters.chapter_5, 'locked')
    assert.equal(rejected.threshold.completed, false)
    await releaseWater(page).click()
    await board.getByText('Sentinel Bypass restored', { exact: true }).waitFor()
    await waiting.page.getByText('1950 XP', { exact: true }).waitFor()
    assertCompletion(await readSave(page))
    // Mark the completed byte snapshot before closing. The owner's normal
    // lifecycle flush may update its timestamp once, so sample after handoff.
    await page.close()
    await waiting.page.getByRole('alert').filter({ hasText: /could not be read/ }).waitFor()
    const before = await rawSave(waiting.page)
    assert.equal(await waiting.page.locator('.forest-canvas').count(), 0)
    await waiting.page.evaluate(() => window.dispatchEvent(new Event('pagehide')))
    assert.equal(await rawSave(waiting.page), before)
    await waiting.page.getByRole('button', { name: 'Retry loading save' }).click()
    await waiting.page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
    await visibleButton(waiting.page, /Inspect Sentinel Bypass/).waitFor()
    const restored = await readSave(waiting.page)
    assertCompletion(restored)
    const beforeRetry = JSON.parse(before)
    assertCompletion(beforeRetry)
    assert.deepEqual(restored.player.relics, beforeRetry.player.relics)
    assert.deepEqual([...errors, ...waiting.errors], [])
    console.log('PASS 350×440 raw touch, dialog scroll, failed reward write/retry, read-only contender and failed handoff read recovery')
  } finally { await context.close() }
}

const suites = { fresh: testFresh2D, connector: testSurfaceConnector, world: testLegacy3D, faults: testFaultsAndTouch }
const selected = process.argv.slice(2)
try {
  for (const name of selected.length ? selected : Object.keys(suites)) {
    assert.ok(suites[name], `Unknown suite: ${name}`)
    await suites[name]()
  }
} finally { await browser.close() }
