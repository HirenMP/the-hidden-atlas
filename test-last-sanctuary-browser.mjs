import { FINAL_QUEST, FINAL_SITE, CROSSING_RECORD } from './src/game/ending/ending.ts'
import { BASIN } from './src/game/sanctuary/basin.ts'
import { galleryCodex, galleryNotes, galleryStep, inspections } from './src/game/sanctuary/convergence.ts'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { SAVE_KEY, SAVE_VERSION } from './src/game/save/saveManager.ts'
import { SAVE_LOCK_NAME } from './src/game/save/saveSession.ts'
import { applyThresholdProgress, completeSanctuary, completeThreshold, restoreCampaignProgress } from './src/game/story/campaignProgress.ts'
import { to2DCoords } from './src/game/engine/WorldCoords.ts'
import { fromThresholdMap, toThresholdMap } from './src/game/threshold/thresholdWorld.ts'
import { SENTINEL_BOARD } from './src/game/threshold/thresholdProgress.ts'
import { ALLOCATIONS_ID, CLOSING_ORDER_ID, FLOOD_MARKS_ID, RETURN_ID, SERVICE_FEED, SANCTUARY_REWARD } from './src/game/sanctuary/sanctuaryProgress.ts'
import { SURVEY_CHART_ID } from './src/game/observatory/silentMeridian.ts'

const dev = process.env.TIDELINE_DEV_URL ?? 'http://127.0.0.1:3051/'
const url = process.env.TIDELINE_TEST_URL ?? 'http://127.0.0.1:3052/'
const browser = await chromium.launch({
  executablePath: process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})
const sentinel = { ps01: 2, ps11: 0, ps21: 0, ps22: 1, ps23: 2, ps33: 0, ps43: 0 }
const service = { sc30: 1, sc31: 1, sc32: 3, sc22: 0, sc12: 1, sc13: 1, sc14: 3, sc21: 0 }
const sites = ['site_sunken_gate', 'site_whispering_aqueduct', 'site_silent_reservoir']
const base = {
  version: 4, timestamp: 1, activeScreen: 'world',
  player: { ...to2DCoords(-19, 222.2), xp: 1550, level: 6, stamina: 100,
    relics: ['Verdant Sluice Talisman', 'Prism of Still Waters', 'Core of the Deep Cistern'] },
  quests: { states: {}, activeQuestId: null, completedQuestIds: sites },
  discoveredSiteIds: sites, unlockedLocationIds: [1,2,3,4],
}
const initial = restoreCampaignProgress(base)
const originalStory = { ...initial.story, unlockedCodexIds: [...initial.story.unlockedCodexIds, SURVEY_CHART_ID] }
const readyThreshold = { ...initial.threshold, entered: true, rootFeed: true, emergencySpill: true, inRoute: true, checkpoint: 'monolith' }
const atSentinel = { ...base, threshold: readyThreshold, story: applyThresholdProgress(originalStory, readyThreshold) }
const thresholdWin = completeThreshold(originalStory, initial.quests, { ...base.player, completedSiteIds: sites }, readyThreshold, sentinel)
const late = {
  ...base, player: thresholdWin.player, story: thresholdWin.story,
  quests: { ...base.quests, completedQuestIds: thresholdWin.player.completedSiteIds },
  threshold: { ...thresholdWin.progress, checkpoint: 'catacombs' }, unlockedLocationIds: [1,2,3,4,5],
}
const read = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_KEY)
const bytes = page => page.evaluate(key => localStorage.getItem(key), SAVE_KEY)
const button = (page, name) => page.getByRole('button', { name })
const dialog = (page, name) => page.getByRole('dialog', { name, exact: true })
const panelClose = (page) => button(page, 'Close expedition panel').click()
const release = (page) => button(page, 'Release the Water')
// Home never writes, and play writes its reconciled state after a 300 ms debounce (App autosave).
// Wait for that first write before treating storage as the game's durable state.
async function firstWrite(page, fixture) {
  await page.waitForFunction(({ key, stamp }) => JSON.parse(localStorage.getItem(key))?.timestamp !== stamp,
    { key: SAVE_KEY, stamp: fixture.timestamp })
}
async function continueOwner(page) {
  const action = page.getByRole('button',{name:/Continue Adventure|Start Expedition/}).first()
  await page.locator('.expedition-layer, .tide-book, .game-content [role=alert]').first().waitFor()
  if (await action.isVisible()) await action.click()
}
async function reload(page) {
  await page.reload({waitUntil:'domcontentloaded'})
  await continueOwner(page)
}

async function setup(context, fixture, { mode = '2d', trace = false, reducedMotion = true, readFault = false, waiting = false } = {}) {
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(45_000)
  await page.addInitScript(({ key, fixture, mode, reducedMotion, readFault, lockName }) => {
    if (fixture && localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(fixture))
    if (!sessionStorage.getItem('sanctuary-tested-mode')) {
      localStorage.setItem('tideline_renderer_mode', mode)
      sessionStorage.setItem('sanctuary-tested-mode', '1')
    }
    localStorage.setItem('tideline_graphics_prefs_v1', JSON.stringify({ quality: 'low', autoDetectDone: true }))
    localStorage.setItem('tideline_audio_prefs_v1', JSON.stringify({ reducedMotion }))
    if (readFault) {
      const request = navigator.locks.request.bind(navigator.locks)
      const getItem = Storage.prototype.getItem
      let granting = false
      let remaining = true
      navigator.locks.request = (name, options, callback) => request(name, options, async lock => {
        granting = name === lockName
        try { return await callback(lock) } finally { granting = false }
      })
      Storage.prototype.getItem = function (name) {
        if (granting && remaining && name === key) {
          remaining = false
          throw new Error('Injected one-time Sanctuary save handoff read failure')
        }
        return getItem.call(this, name)
      }
    }
  }, { key: SAVE_KEY, fixture, mode, reducedMotion, readFault, lockName: SAVE_LOCK_NAME })
  if (trace) {
    for (const [routeName, anchor, inject] of [
      ['**/src/game/player/PlayerController.tsx*', 'useFrame((_, delta) => {', `
          if (bodyRef.current) {
            if (globalThis.s5Render?.gl !== _.gl) globalThis.s5Render = { gl: _.gl, render: _.gl.render };
            globalThis.s5Player = { body: bodyRef.current, camera: cameraControlRef.current, isUnderground, world };
          }
      `],
      ['**/src/game/sanctuary/SanctuaryInterior.tsx*', 'latest.current.onPosition(p.x / ROOM_METRE - 8, p.y / ROOM_METRE - 17.5)', `
          globalThis.s5Flat = { x: p.x / ROOM_METRE - 8, z: p.y / ROOM_METRE - 17.5, canvas: element };
      `],
    ]) {
      await page.route(routeName, async route => {
        const response = await route.fetch({ maxRetries: 2 })
        const source = await response.text()
        assert.ok(source.includes(anchor), routeName)
        await route.fulfill({ response, body: source.replace(anchor, anchor + '\n' + inject) })
      })
    }
  }
  await page.goto(trace ? dev : url, { waitUntil: 'domcontentloaded' })
  // A tab opened while another owns the save shows the waiting preview, not Home: nothing to continue yet.
  if (!readFault && !waiting) await continueOwner(page)
  return { page, errors }
}

async function walk(page, kind, waypoints) {
  const spec = { kind, waypoints: kind === 'surface2d' ? waypoints.map(([x,z]) => {
    const p = toThresholdMap(x,z); return [p.x,p.y]
  }) : waypoints }
  await page.waitForFunction((kind) => {
    if (kind === 'surface2d') return /Grid \[\d+, \d+\]/.test(document.querySelector('.compact-coords')?.textContent ?? '')
    if (kind === 'room2d') return globalThis.s5Flat?.canvas.isConnected
    return globalThis.s5Render?.gl.domElement.isConnected && globalThis.s5Player?.isUnderground === (kind === 'room3d')
  }, kind)
  const positions = await page.evaluate(({ kind, waypoints }) => new Promise((resolve, reject) => {
    const using3d = kind.endsWith('3d')
    const renderer = using3d && globalThis.s5Render
    if (renderer) renderer.gl.render = () => {}
    const keys = ['KeyW','KeyA','KeyS','KeyD']
    const input = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code }))
    const stop = () => keys.forEach(code => input('keyup', code))
    const read = () => {
      if (using3d) return globalThis.s5Player.body.translation()
      if (kind === 'room2d') return globalThis.s5Flat
      const m = document.querySelector('.compact-coords')?.textContent?.match(/\[(\d+), (\d+)\]/)
      return m ? { x: Number(m[1]), z: Number(m[2]) } : null
    }
    const measured = []
    let cursor = 0
    let deadline = performance.now() + 50_000
    let held = new Set()
    let lastInput = 0
    const tick = () => {
      const p = read()
      const [x,z] = waypoints[cursor]
      const tolerance = kind === 'surface2d' ? 15 : kind === 'surface3d' ? 1.3 : .48
      if (p && Math.hypot(x-p.x,z-p.z) < tolerance) {
        measured.push({ x:p.x, z:p.z })
        cursor++
        deadline = performance.now() + 50_000
        if (cursor === waypoints.length) {
          stop()
          if (renderer) renderer.gl.render = renderer.render
          resolve(measured)
          return
        }
      }
      if (performance.now() > deadline) {
        stop()
        if (renderer) renderer.gl.render = renderer.render
        reject(new Error(`Blocked ${kind} route toward ${JSON.stringify(waypoints[cursor])} from ${JSON.stringify(p)}`))
        return
      }
      if (p) {
        const [tx,tz] = waypoints[cursor]
        const dx = tx - p.x
        const dz = tz - p.z
        const next = new Set()
        if (using3d) {
          globalThis.s5Player.camera.yaw = Math.atan2(-dx, -dz)
          next.add('KeyW')
        } else {
          if (Math.abs(dx) > tolerance / 2) next.add(dx < 0 ? 'KeyA' : 'KeyD')
          if (Math.abs(dz) > tolerance / 2) next.add(dz < 0 ? 'KeyW' : 'KeyS')
        }
        const repeat = performance.now() - lastInput > 180
        for (const code of held) if (!next.has(code)) input('keyup',code)
        for (const code of next) if (!held.has(code) || repeat) input('keydown',code)
        if (repeat) lastInput = performance.now()
        held = next
      }
      requestAnimationFrame(tick)
    }
    tick()
  }), spec)
  const last = positions.at(-1)
  const observed = kind === 'surface2d' ? fromThresholdMap(last.x,last.z) : last
  console.log(`Walked ${kind} to ${observed.x.toFixed(2)}, ${observed.z.toFixed(2)}`)
}

async function inspect(page, action, title, keyboard = false) {
  await button(page, action).waitFor()
  if (keyboard) await page.keyboard.press('e')
  else await button(page, action).click()
  const panel = dialog(page, title)
  await panel.waitFor()
  return panel
}

async function solve(page, board, witness, existing = {}) {
  const tiles = page.locator('.puzzle-board .puzzle-tile')
  for (const { row, col, tile } of board.tiles) {
    if (!(tile.id in witness)) continue
    const initial = existing[tile.id] ?? tile.rotation
    const turns = (witness[tile.id] - initial + 4) % 4
    for (let i = 0; i < turns; i++) await tiles.nth(row * 5 + col).click()
  }
}

function assertTerminal(save) {
  assert.equal(save.player.xp, 2550)
  assert.equal(save.player.level, 9)
  assert.equal(save.player.relics.filter(item => item === SANCTUARY_REWARD.relicName).length, 1)
  assert.equal(save.player.relics.filter(item => item === "Tributary Warden's Seal").length, 1)
  assert.equal(save.quests.completedQuestIds.filter(item => item === 'site_last_sanctuary').length, 1)
  assert.equal(save.quests.states.quest_sealed_core, 'completed')
  assert.equal(save.story.currentChapterId, 'final_chapter')
  assert.equal(save.story.chapters.chapter_4, 'completed')
  assert.equal(save.story.chapters.chapter_5, 'completed')
  assert.equal(save.story.chapters.final_chapter, 'available')
  assert.ok(save.unlockedLocationIds.includes(6))
  assert.equal(save.sanctuary.completed, true)
  assert.equal(save.sanctuary.checkpoint, 'gate')
  for (const id of [ALLOCATIONS_ID, RETURN_ID, CLOSING_ORDER_ID, SURVEY_CHART_ID]) {
    assert.equal(save.story.unlockedCodexIds.filter(entry => entry === id).length, 1)
  }
  assert.equal(save.story.triggeredEvents.filter(id => id === 'sealed_core_restored').length, 1)
}

async function approachCatacombs(page) {
  const panel = await inspect(page, /Inspect the Catacombs entrance/, 'Forgotten Catacombs')
  await panel.getByRole('button', { name: 'Enter the Archive Annex' }).click()
  await page.getByRole('heading', { name: 'Archive Annex' }).waitFor()
}

async function readRack(page, kind) {
  await walk(page, kind, [[0,1],[1.5,-2],[2.7,-3.8]])
  const rack = await inspect(page, /Read Seli’s cylinder rack/, 'Crossing Allocations', true)
  await rack.getByRole('button', { name: 'Record crossing allocations' }).click()
  await rack.getByText(/Allocations recorded/).waitFor()
  await panelClose(page)
}

async function goOutside(page, kind) {
  await walk(page, kind, [[0,0],[0,6]])
  await inspect(page, /Return outside/, 'Return to the Abyssal Wilds')
  await dialog(page,'Return to the Abyssal Wilds').getByRole('button', { name: 'Return outside', exact: true }).click()
}

async function openBronzeDoors(page) {
  const door = await inspect(page, /Inspect the Last Sanctuary/, 'The Last Sanctuary')
  await door.getByRole('button', { name: 'Use the Warden’s Seal' }).click()
  await page.getByRole('heading', { name: 'The Last Sanctuary', exact: true }).waitFor()
}

async function matchGallery(page, kind, exerciseInvalid = false) {
  await walk(page, kind, [[0,2],[-4.1,0]])
  const gallery = await inspect(page, /Compare the crossing return/, 'Crossing Return', true)
  if (exerciseInvalid) {
    await gallery.getByLabel('21 people crossed').selectOption('Root')
    await gallery.getByRole('button', { name: 'Match the ward seals' }).click()
    await gallery.getByText(/do not match yet/).waitFor()
    assert.equal((await read(page)).sanctuary.crossingReturn, false)
  }
  await gallery.getByLabel('21 people crossed').selectOption('Wave')
  await gallery.getByLabel('14 people crossed').selectOption('Root')
  await gallery.getByLabel('9 people crossed').selectOption('Steps')
  await gallery.getByRole('button', { name: 'Match the ward seals' }).click()
  await gallery.getByText(/All listed groups reached/).waitFor()
  await panelClose(page)
}

async function openConsole(page, replay = false) {
  const consolePanel = await inspect(page, /Inspect the Sealed Core console/, 'Sealed Core Console', true)
  await consolePanel.getByRole('button', { name: replay ? 'Replay Service Feed' : 'Open Service Feed' }).click()
  await page.locator('.puzzle-board').waitFor()
}

async function testTwoD() {
  const context = await browser.newContext({ viewport: {width: 1120, height: 720} })
  try {
    const { page, errors } = await setup(context, atSentinel, { trace: true })
    assert.equal((await read(page)).story.chapters.final_chapter, 'locked')
    const monolith = await inspect(page, /Inspect Sentinel Bypass/, 'Monolith of Echoes')
    await monolith.getByRole('button', { name: 'Open Sentinel Bypass' }).click()
    await solve(page,SENTINEL_BOARD,sentinel)
    await release(page).click()
    await page.getByText('Sentinel Bypass restored', { exact: true }).waitFor()
    assert.equal((await read(page)).story.chapters.chapter_5, 'available')
    await button(page,'Return to the Monolith').click()
    await walk(page,'surface2d',[[0,229],[24,238]])
    await approachCatacombs(page)
    await readRack(page,'room2d')
    await reload(page)
    await button(page,/Read Seli’s cylinder rack/).waitFor()
    assert.equal((await read(page)).sanctuary.checkpoint,'rack')
    await goOutside(page,'room2d')
    // Clear the north side of the stone at (-21,227) before turning southwest.
    await walk(page,'surface2d',[[0,229],[-19,222.2],[-19,219],[-28,219],[-41,235],[-35,251],[-34,256]])
    await openBronzeDoors(page)
    await matchGallery(page,'room2d',true)
    await walk(page,'room2d',[[-4.2,-3.45]])
    assert.equal(await button(page,/Read the flood marks tablet/).count(),0)
    await walk(page,'room2d',[[-3.2,1],[0,0],[0,-7.5]])
    await openConsole(page)
    await release(page).click()
    await page.getByText(/pathway is incomplete/i).waitFor()
    assert.equal((await read(page)).story.chapters.final_chapter,'locked')
    await page.locator('.puzzle-board .puzzle-tile').nth(15).click()
    await reload(page)
    await openConsole(page)
    const partial = await read(page)
    assert.equal(partial.sanctuary.checkpoint,'console')
    assert.equal(partial.sanctuary.rotations.sc30,3)
    await solve(page,SERVICE_FEED,service,partial.sanctuary.rotations)
    const immediate = await release(page).evaluate((element,key) => {
      element.click(); element.click()
      return JSON.parse(localStorage.getItem(key))
    },SAVE_KEY)
    assertTerminal(immediate)
    assert.equal(immediate.story.unlockedCodexIds.includes(FLOOD_MARKS_ID),false)
    await button(page,'Return to the walkway').click()
    await walk(page,'room2d',[[0,-10.25],[0,-13.6]])
    const gate = await inspect(page,/Inspect the Convergence Gallery entrance/,'Convergence Gallery Entrance')
    await gate.getByText(/Final Chapter available/).waitFor()
    await panelClose(page)
    await reload(page)
    await button(page,/Inspect the Convergence Gallery entrance/).waitFor()
    assertTerminal(await read(page))
    await walk(page,'room2d',[[0,-7.5]])
    await openConsole(page,true)
    await solve(page,SERVICE_FEED,service)
    await release(page).click()
    await page.getByText('Service feed confirmed',{exact:true}).waitFor()
    assertTerminal(await read(page))
    await button(page,'Return to the walkway').click()
    await walk(page,'room2d',[[0,0],[-4.1,0],[-4.2,-3.45]])
    const tablet = await inspect(page,/Read the flood marks tablet/,'Reading the Flood Marks')
    await tablet.getByRole('button',{name:'Record the flood marks'}).click()
    await tablet.getByText(/recorded in the Journal/).waitFor()
    await panelClose(page)
    await reload(page)
    await button(page,/Inspect the Convergence Gallery entrance/).waitFor()
    const withTablet = await read(page)
    assertTerminal(withTablet)
    assert.equal(withTablet.story.unlockedCodexIds.filter(id => id === FLOOD_MARKS_ID).length,1)
    await button(page,/Journal \[J\]/).click()
    const journal = dialog(page,'Expedition Field Journal')
    await journal.getByRole('tab',{name:'Inscriptions'}).click()
    assert.equal(await journal.getByRole('heading',{name:'The Last Closing Order'}).count(),1)
    assert.deepEqual(errors,[])
    console.log('PASS fresh Chapter 4 win to Chapter 5, full 2D route, two checkpoints, rejected puzzle, exactly-once win, gate, Journal and replay')
  } finally { await context.close() }
}

async function switchTwice(page) {
  await page.waitForFunction(() => globalThis.s5Player?.isUnderground && globalThis.s5Render?.gl.domElement.isConnected)
  const start = await page.evaluate(() => globalThis.s5Player.body.translation())
  const snapshot = async () => {
    const {version, player, quests, story, sanctuary} = await read(page)
    assert.equal(version, SAVE_VERSION)
    const owners = await page.evaluate(async name =>
      (await navigator.locks.query()).held.filter(lock => lock.name === name), SAVE_LOCK_NAME)
    assert.equal(owners.length, 1)
    assert.equal(owners[0].mode, 'exclusive')
    return {version, player, quests, story, sanctuary, owner:owners[0].clientId}
  }
  const before = await snapshot()
  const verify = async ({x,z}) => {
    assert.ok(Math.hypot(x-start.x,z-start.z) < 0.25, JSON.stringify({start,x,z}))
    assert.deepEqual(await snapshot(),before)
  }
  await button(page,'Switch to 2D').click()
  await page.locator('.sanctuary-interior.mode-2d canvas').waitFor()
  await page.waitForFunction(() => globalThis.s5Flat?.canvas.isConnected)
  await verify(await page.evaluate(() => ({x:globalThis.s5Flat.x,z:globalThis.s5Flat.z})))
  await button(page,'Switch to 3D').click()
  await page.waitForFunction(() => globalThis.s5Render?.gl.domElement.isConnected && globalThis.s5Player?.isUnderground === true)
  await verify(await page.evaluate(() => globalThis.s5Player.body.translation()))
}

async function testThreeD() {
  const context = await browser.newContext({ viewport: {width: 880,height:640} })
  try {
    const {page,errors}=await setup(context,{...late,version:1},{mode:'3d',trace:true})
    await approachCatacombs(page)
    await readRack(page,'room3d')
    await switchTwice(page)
    assert.equal((await read(page)).sanctuary.allocations,true)
    await goOutside(page,'room3d')
    await walk(page,'surface3d',[[15,239],[5,246],[-8,251],[-23,254],[-34,256]])
    await openBronzeDoors(page)
    await matchGallery(page,'room3d')
    await walk(page,'room3d',[[-3.2,1],[0,0],[0,-7.5]])
    await openConsole(page)
    await page.locator('.puzzle-board .puzzle-tile').nth(15).click()
    await panelClose(page)
    await switchTwice(page)
    await reload(page)
    await openConsole(page)
    const partial=await read(page)
    assert.equal(partial.sanctuary.rotations.sc30,3)
    await solve(page,SERVICE_FEED,service,partial.sanctuary.rotations)
    await release(page).click()
    await page.getByText('Service gate opened',{exact:true}).waitFor()
    assertTerminal(await read(page))
    await button(page,'Return to the walkway').click()
    await walk(page,'room3d',[[0,-10.25],[0,-13.6]])
    await inspect(page,/Inspect the Convergence Gallery entrance/,'Convergence Gallery Entrance')
    await panelClose(page)
    await reload(page)
    await button(page,/Inspect the Convergence Gallery entrance/).waitFor()
    assertTerminal(await read(page))
    await walk(page,'room3d',[[0,-8],[0,0],[0,6]])
    await goOutside(page,'room3d')
    await button(page,/Inspect the Last Sanctuary/).waitFor()
    assert.deepEqual(errors,[])
    console.log('PASS returning v1 save, full 3D route and open gate, two round-trip renderer switches, board reload, final checkpoint and exterior retreat')
  } finally { await context.close() }
}

async function testFaults() {
  const context=await browser.newContext({viewport:{width:350,height:440},hasTouch:true})
  try {
    const fixture={ ...late, sanctuary: {version:1,room:'sanctuary',checkpoint:'console',
      entered:true,allocations:true,crossingReturn:true,completed:false,floodMarks:false,rotations:{}} }
    const {page,errors}=await setup(context,fixture)
    const tap=async locator => {
      await locator.waitFor()
      const b=await locator.boundingBox()
      assert.ok(b && b.height>=35, `Touch target is too short: ${JSON.stringify(b)}`)
      const at=[b.x+b.width/2,b.y+b.height/2]
      assert.ok(at[0]>=0&&at[0]<350&&at[1]>=0&&at[1]<440)
      assert.equal(await locator.evaluate((element,[x,y])=>element.contains(document.elementFromPoint(x,y)),at),true)
      await page.touchscreen.tap(...at)
    }
    const prompt=button(page,/Inspect the Sealed Core console/)
    await prompt.waitFor()
    await tap(button(page,'Touch controls'))
    await button(page,'Move forward').waitFor()
    await tap(prompt)
    await tap(button(page,'Open Service Feed'))
    const panel=dialog(page,'Service Gate')
    await panel.waitFor()
    const box=await panel.boundingBox()
    assert.ok(box && box.y>=0 && box.y+box.height<=440)
    assert.equal(await panel.evaluate(node=> {
      const body=node.querySelector('.threshold-dialog-body')
      return body.scrollHeight>body.clientHeight
    }),true)
    await tap(page.locator('.puzzle-board .puzzle-tile').nth(7))
    await solve(page,SERVICE_FEED,service,{sc12:3})
    const observer=await setup(context,null,{readFault:true})
    await observer.page.getByText(/Only one tab can play/).waitFor()
    assert.equal(await observer.page.locator('.puzzle-board').count(),0)
    await page.evaluate(key=>{
      const set=Storage.prototype.setItem
      let fail=true
      Storage.prototype.setItem=function(name,value){
        if(fail&&name===key&&JSON.parse(value).sanctuary?.completed){fail=false;throw new Error('Injected Sanctuary completion write failure')}
        return set.call(this,name,value)
      }
    },SAVE_KEY)
    await release(page).click()
    await panel.getByText(/Progress could not be saved/).waitFor()
    const rejected=await read(page)
    assert.equal(rejected.player.xp,1950)
    assert.equal(rejected.story.chapters.final_chapter,'locked')
    await observer.page.keyboard.press('m')
    await button(observer.page,/Open the Forest Basin/).click()
    await button(observer.page.locator('.an-list--index'),/The Last Sanctuary/).click()
    const contender = button(observer.page,/Read only · The Last Sanctuary/)
    await contender.waitFor()
    assert.ok(await contender.isDisabled())
    await Promise.all([release(page).click(), contender.evaluate(element => element.click())])
    assert.equal(await observer.page.locator('.puzzle-board').count(),0)
    await observer.page.keyboard.press('m')
    await panel.getByText('Service gate opened',{exact:true}).waitFor()
    await observer.page.getByText('2550 XP',{exact:true}).waitFor()
    await page.close()
    await observer.page.getByRole('alert').filter({hasText:/could not be read/}).waitFor()
    const durable=await bytes(observer.page)
    assertTerminal(JSON.parse(durable))
    await observer.page.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
    assert.equal(await bytes(observer.page),durable)
    await button(observer.page,'Retry loading save').click()
    // Recovery opens Adventure Home (as in the Forbidden Threshold handoff suite); continue to play.
    await continueOwner(observer.page)
    await button(observer.page,/Inspect the Convergence Gallery entrance/).waitFor()
    assertTerminal(await read(observer.page))
    assert.deepEqual([...errors,...observer.errors],[])
    console.log('PASS 350×440 raw touch, pending failed write, exactly-once retry, waiting tab, failed read byte preservation and handoff recovery')
  } finally { await context.close() }
}

async function testEarlyDoors() {
  const context = await browser.newContext({ viewport: { width: 820, height: 640 } })
  try {
    const { page, errors } = await setup(context, { ...late, threshold: { ...late.threshold, checkpoint: 'sanctuary' } })
    const door = await inspect(page, /Inspect the Last Sanctuary/, 'The Last Sanctuary')
    await door.getByText(/Read Seli’s crossing allocations/).waitFor()
    assert.equal(await button(page,'Use the Warden’s Seal').count(), 0)
    await page.keyboard.press('Escape')
    await button(page, /Inspect the Last Sanctuary/).waitFor()
    const save = await read(page)
    assert.equal(save.story.chapters.chapter_5, 'available')
    assert.equal(save.story.chapters.final_chapter, 'locked')
    assert.equal(save.sanctuary?.entered ?? false, false)
    assert.deepEqual(errors, [])
    console.log('PASS early bronze door explains the missing archive, preserves progression and returns control')
  } finally { await context.close() }
}

async function testDirect() {
  const context=await browser.newContext({viewport:{width:1050,height:660}})
  try {
    const {page,errors}=await setup(context,{...late,threshold:{...late.threshold,inRoute:false}})
    await page.getByTitle('Open Forest Expedition Map [M]',{exact:true}).click()
    await button(page,/Open the Forest Basin/).click()
    assert.ok(await button(page,/Convergence of the Basin/).isDisabled())
    await button(page.locator('.an-list--index'),/The Last Sanctuary/).click()
    await button(page,/Open dossier/).click()
    await button(page,/View mission briefing/i).click()
    await button(page,'Travel to the Forgotten Catacombs').click()
    await approachCatacombs(page)
    const save=await read(page)
    assert.equal(save.player.xp,1950)
    assert.equal(save.story.chapters.chapter_5,'in_progress')
    assert.equal(save.story.chapters.final_chapter,'locked')
    assert.deepEqual(errors,[])
    console.log('PASS direct Chapter 5 map and briefing entry with the Final Chapter gated')
  } finally { await context.close() }
}

function galleryFixture() {
  const win = completeSanctuary(late.story, thresholdWin.quests, late.player, {
    version: 1, room: 'sanctuary', checkpoint: 'console', entered: true, allocations: true,
    crossingReturn: true, completed: false, floodMarks: false, rotations: {},
  }, service)
  return {
    ...late, sanctuary: win.progress, story: win.story, player: win.player,
    quests: { ...late.quests, completedQuestIds: win.player.completedSiteIds },
  }
}

async function testGalleryTouch() {
  const context = await browser.newContext({ viewport: { width: 350, height: 440 }, hasTouch: true })
  try {
    const { page, errors } = await setup(context, galleryFixture())
    const touch = await context.newCDPSession(page)
    const holdUntil = async (movement, prompt) => {
      const control = button(page, movement)
      await control.waitFor()
      const b = await control.boundingBox()
      assert.ok(b && b.width >= 44 && b.height >= 44)
      await touch.send('Input.dispatchTouchEvent', {
        type: 'touchStart', touchPoints: [{x: b.x + b.width / 2, y: b.y + b.height / 2}],
      })
      try { await button(page, prompt).waitFor() }
      finally { await touch.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []}) }
      await button(page, prompt).tap()
    }
    await button(page, /Inspect the Convergence Gallery entrance/).tap()
    await button(page, 'Enter Convergence Gallery').tap()
    await page.getByRole('region', {name: 'Convergence Gallery'}).waitFor()
    await button(page, 'Touch controls').tap()
    await holdUntil('Move forward', /Examine sealed return/)
    await button(page, 'Record inspection').tap()
    await page.getByText(/Recorded in the Journal/).waitFor()
    await button(page, 'Close expedition panel').tap()
    await holdUntil('Move backward', /Return to the Sanctuary/)
    await button(page, 'Walk back to the gate').tap()
    await button(page, /Inspect the Convergence Gallery entrance/).waitFor()
    const save = await read(page)
    assert.equal(save.sanctuary.checkpoint, 'gate')
    assert.deepEqual(save.sanctuary.records, ['cap'])
    assert.equal(save.player.xp, 2550)
    assert.deepEqual(errors, [])
    console.log('PASS Gallery 350×440 touch movement, sealed return, partial retreat and persistence')
  } finally { await context.close() }
}

async function testGallery(mode) {
  const context = await browser.newContext({ viewport: { width: 900, height: 680 }, hasTouch: true })
  try {
    const fixture = galleryFixture()
    const {page, errors} = await setup(context, fixture, { mode, trace: true })
    const kind = 'room' + mode
    const enter = async () => {
      const gate = await inspect(page, /Inspect the Convergence Gallery entrance/, 'Convergence Gallery Entrance', true)
      await button(gate, 'Enter Convergence Gallery').click()
      await page.getByRole('region', { name: 'Convergence Gallery' }).waitFor()
    }
    await enter()
    const start = await read(page)
    assert.equal(start.sanctuary.room, 'convergence')
    assert.equal(start.story.chapters.final_chapter, 'in_progress')
    const route = [
      ['roots', /Inspect Root beds/, [[-4, 0]]],
      ['spill', /Inspect Spillway/, [[-4, -10]]],
      ['lower', /Inspect Lower channel/, [[4, -10], [4, -5]]],
      ['cap', /Examine sealed return/, [[4, -2], [0, -2]]],
    ]
    const check = async id => {
      const save = await read(page)
      assert.equal(save.sanctuary.checkpoint, id)
      assert.equal(save.story.chapters.final_chapter, 'in_progress')
      assert.equal(save.player.xp, 2550)
      assert.equal(save.player.level, 9)
      assert.deepEqual(save.player.relics, fixture.player.relics)
      assert.deepEqual(save.quests.completedQuestIds, fixture.player.completedSiteIds)
      for (const record of save.sanctuary.records) {
        assert.equal(save.story.unlockedCodexIds.filter(entry => entry === galleryCodex(record)).length, 1)
      }
    }
    for (const [id, prompt, path] of route) {
      await walk(page, kind, path)
      const note = inspections[id]
      const panel = await inspect(page, prompt, note.title, id === 'spill')
      await panel.getByText(note.mark + ' · ' + note.state, { exact: true }).waitFor()
      if (id === 'cap') {
        await panel.getByText(/Keep the return shut/).waitFor()
        await panel.getByText(/stays disconnected/).waitFor()
      }
      if (id === 'roots') {
        await page.setViewportSize({ width: 350, height: 440 })
        await button(panel, 'Record inspection').tap()
      } else await button(panel, 'Record inspection').click()
      await panel.getByRole('status').filter({ hasText: /Recorded in the Journal/ }).waitFor()
      await panelClose(page)
      await reload(page)
      await button(page, prompt).waitFor()
      await check(id)
      if (id === 'roots') {
        await button(page, 'Touch controls').tap()
        await button(page, prompt).tap()
        await panel.getByText(/Recorded in the Journal/).waitFor()
        assert.equal(await button(panel, 'Record inspection').count(), 0)
        await button(page, 'Close expedition panel').tap()
        await page.setViewportSize({ width: 900, height: 680 })
        if (mode === '3d') {
          await switchTwice(page)
          await button(page, prompt).waitFor()
          await check(id)
        }
      }
    }
    await walk(page, kind, [[-4, -2], [-4, -10], [0, -13]])
    const panel = await inspect(page, /Read basin controls/, 'Basin controls')
    await panel.getByText(/at the same time/).waitFor()
    const observer = await setup(context, null, {mode, trace: true, readFault: true})
    await observer.page.getByText(/Only one tab can play/).waitFor()
    assert.equal(new URL(observer.page.url()).origin, new URL(page.url()).origin)
    assert.equal((await read(observer.page)).sanctuary.checkpoint, 'cap')
    assert.equal(await observer.page.locator('.sanctuary-action').count(), 0)
    await page.evaluate(key => {
      const set = Storage.prototype.setItem
      let reject = true
      Storage.prototype.setItem = function(name, value) {
        if (reject && name === key && JSON.parse(value).sanctuary?.checkpoint === 'basin') {
          reject = false
          throw new Error('Injected basin checkpoint failure')
        }
        return set.call(this, name, value)
      }
    }, SAVE_KEY)
    const commit = button(panel, /Record one waterline/)
    await commit.click()
    await panel.getByRole('alert').waitFor()
    await check('cap')
    assert.ok(!(await read(page)).story.unlockedCodexIds.includes(galleryCodex('basin')))
    await commit.click()
    await panel.getByText(/Checkpoint saved at/).waitFor()
    await check('basin')
    await page.close()
    const successor = observer.page
    await successor.getByRole('alert').filter({hasText: /could not be read/}).waitFor()
    const durable = await bytes(successor)
    assert.equal(JSON.parse(durable).sanctuary.checkpoint, 'basin')
    await successor.evaluate(() => window.dispatchEvent(new Event('pagehide')))
    assert.equal(await bytes(successor), durable)
    await button(successor, 'Retry loading save').click()
    // This observer never left Home, so the recovered save opens on Adventure Home (as in the
    // Forbidden Threshold handoff suite); continuing must land on the recorded basin checkpoint.
    await continueOwner(successor)
    await button(successor, /Read basin controls/).waitFor()
    // The observer injects a read fault on every navigation. Resume in a clean tab.
    await successor.close()
    const resumed = await setup(context, null, {mode, trace: true})
    const returning = resumed.page
    await button(returning, /Read basin controls/).waitFor()
    await reload(returning)
    await button(returning, /Read basin controls/).waitFor()
    assert.deepEqual((await read(returning)).sanctuary.records, ['roots', 'spill', 'lower', 'cap', 'basin'])
    await returning.keyboard.press('j')
    const journal = dialog(returning, 'Expedition Field Journal')
    await journal.getByRole('tab', {name: 'Inscriptions'}).click()
    for (const note of Object.values(galleryNotes)) {
      assert.equal(await journal.getByRole('heading', {name: note.title, exact: true}).count(), 1)
    }
    await returning.keyboard.press('Escape')
    await journal.waitFor({state: 'hidden'})
    await walk(returning, kind, [[4, -10], [4, 1], [0, 6]])
    const passage = await inspect(returning, /Return to the Sanctuary/, 'Sanctuary passage')
    await button(passage, 'Walk back to the gate').click()
    await button(returning, /Inspect the Convergence Gallery entrance/).waitFor()
    const gate = await inspect(returning, /Inspect the Convergence Gallery entrance/, 'Convergence Gallery Entrance')
    await button(gate, 'Enter Convergence Gallery').click()
    await button(returning, /Read basin controls/).waitFor()
    assert.deepEqual((await read(returning)).sanctuary, JSON.parse(durable).sanctuary)
    const openBoard = async () => {
      await inspect(returning, /Read basin controls/, 'Basin controls')
      await button(returning, 'Open Basin Convergence').click()
      await dialog(returning, 'Basin Convergence').waitFor()
    }
    await openBoard()
    await solve(returning, BASIN, {b21:2, b22:0, b23:3})
    await panelClose(returning)
    if (mode === '3d') await switchTwice(returning)
    await openBoard()
    assert.deepEqual(await returning.locator('.basin-flow span').allTextContents(),
      ['Root bedsDry', 'Spillway✓ Supplied', 'Lower channelDry'])
    await solve(returning, BASIN, {b11:1,b12:3,b21:0,b22:2,b32:0,b33:2}, {b21:2,b22:0,b23:3})
    await release(returning).click()
    await returning.getByText('Three outlets supplied', {exact:true}).waitFor()
    const finish = await read(returning)
    assert.equal(finish.sanctuary.basin.solved,true)
    assert.equal(finish.story.chapters.final_chapter,'completed')
    assert.equal(finish.sanctuary.ending.outcome,'living_water')
    assert.deepEqual(finish.player,JSON.parse(durable).player)
    await panelClose(returning)
    if (mode === '3d') await switchTwice(returning)
    await walk(returning,kind,[[4,-10],[4,-5]])
    const channel = await inspect(returning,/Inspect Lower channel/,'Lower channel')
    await channel.getByText(/Twin waves · Supplied/).waitFor()
    assert.deepEqual([...errors, ...observer.errors, ...resumed.errors], [])
    console.log('PASS Gallery', mode, 'route, station reloads, touch, Journal, failed checkpoint retry and tab recovery')
  } finally { await context.close() }
}

async function testBasin() {
  const context = await browser.newContext({viewport: {width:350, height:440}, hasTouch:true})
  try {
    const fixture = galleryFixture()
    for (const action of ['gate','roots','spill','lower','cap','basin']) {
      fixture.sanctuary = galleryStep(fixture.sanctuary, action)
    }
    const {page, errors} = await setup(context, fixture)
    const open = async () => {
      await inspect(page, /Read basin controls/, 'Basin controls', true)
      await button(page, 'Open Basin Convergence').tap()
      await dialog(page, 'Basin Convergence').waitFor()
    }
    const tiles = page.locator('.puzzle-board .puzzle-tile')
    const feedback = page.locator('.basin-flow span')
    const check = async (bits, solved = false) => {
      assert.deepEqual(await feedback.evaluateAll(nodes => nodes.map(n => Number(n.dataset.supplied === 'true')).join('')), bits)
      const saved = await read(page)
      assert.equal(saved.sanctuary.basin?.solved ?? false, solved)
      assert.equal(saved.story.chapters.final_chapter,solved ? 'completed' : 'in_progress')
      assert.equal(saved.player.xp,2550)
      assert.equal(saved.player.level,9)
      assert.deepEqual(saved.player.relics, fixture.player.relics)
      assert.deepEqual(saved.quests.completedQuestIds,solved ? [...fixture.player.completedSiteIds,FINAL_SITE] : fixture.player.completedSiteIds)
      if (solved) assertEnding(saved, 'epilogue_pending')
      else assert.equal(saved.sanctuary.ending,undefined)
      for (const id of fixture.sanctuary.records) {
        assert.equal(saved.story.unlockedCodexIds.filter(key => key === galleryCodex(id)).length,1)
      }
    }
    await firstWrite(page, fixture)
    await open()
    await check('000')
    assert.equal(await tiles.count(),25)
    assert.equal(await page.locator('.puzzle-tile:enabled').count(),7)
    assert.ok(await dialog(page,'Basin Convergence').evaluate(el => {
      const body = el.querySelector('.threshold-dialog-body')
      return body.scrollWidth <= body.clientWidth && el.getBoundingClientRect().bottom <= innerHeight
    }))
    for (const n of [1,2,3]) {
      await button(page,'Hint').tap()
      await page.getByText(new RegExp('Hint ' + n + '/3')).waitFor()
    }
    await page.evaluate(key => {
      const set = Storage.prototype.setItem
      let reject = true
      Storage.prototype.setItem = function(name, value) {
        if (name === key && reject && JSON.parse(value).sanctuary?.basin) {
          reject = false
          throw new Error('Injected first edit failure')
        }
        return set.call(this,name,value)
      }
    }, SAVE_KEY)
    await tiles.nth(11).tap()
    await page.getByText(/Move could not be saved/).waitFor()
    assert.equal((await read(page)).sanctuary.basin, undefined)
    assert.ok(await button(page,/Undo/).isDisabled())
    await tiles.nth(11).tap()
    await tiles.nth(12).press('Enter')
    await tiles.nth(13).click()
    await check('010')
    await release(page).tap()
    await page.getByText(/1 of 3 supplied/).waitFor()
    await tiles.nth(13).click()
    await check('000')
    await button(page,/Undo/).tap()
    await check('010')
    await button(page,/Restart/).tap()
    await check('000')
    assert.ok(await button(page,/Undo/).isDisabled())
    const two = { b11:1, b12:3, b21:0, b22:3, b23:2, b32:0, b33:2 }
    await solve(page, BASIN, two)
    await release(page).click()
    await page.getByText(/2 of 3 supplied/).waitFor()
    await check('101')
    await reload(page)
    await open()
    await check('101')
    const observer = await setup(context, null, {readFault: true})
    await observer.page.getByText(/Only one tab can play/).waitFor()
    assert.equal(await observer.page.locator('.puzzle-board').count(),0)
    await solve(page, BASIN, {b22:2,b23:3}, two)
    await check('111')
    const draft = (await read(page)).sanctuary.basin
    assert.equal(draft.solved,false)
    // The earlier failure injection was removed by the reload.
    await page.evaluate(key => {
      const set = Storage.prototype.setItem
      let pending = true
      Storage.prototype.setItem = function(name, value) {
        if (pending && name === key && JSON.parse(value).sanctuary?.basin?.solved) {
          pending = false
          throw new Error('Injected failed release')
        }
        return set.call(this,name,value)
      }
    }, SAVE_KEY)
    await release(page).tap()
    await page.getByText(/Release the water to retry/).waitFor()
    assert.deepEqual((await read(observer.page)).sanctuary.basin, draft)
    await check('111')
    await release(page).tap()
    await page.getByText('Three outlets supplied',{exact:true}).waitFor()
    await check('111',true)
    assert.equal(await page.locator('.puzzle-tile:enabled').count(),0)
    await button(page,'Read the crossing record').tap()
    await dialog(page,'The Great Silence').waitFor()
    await page.close()
    const next = observer.page
    await next.getByRole('alert').filter({hasText:/could not be read/}).waitFor()
    const raw = await bytes(next)
    assert.deepEqual(JSON.parse(raw).sanctuary.basin,{...draft, solved:true})
    await next.evaluate(() => window.dispatchEvent(new Event('pagehide')))
    assert.equal(await bytes(next),raw)
    await button(next,'Retry loading save').click()
    await button(next,'Resume').click()
    await dialog(next,'The Great Silence').waitFor()
    assertEnding(await read(next),'epilogue_pending')
    assert.equal(await button(next,'Open Basin Convergence').count(),0)
    assert.deepEqual([...errors,...observer.errors],[])
    console.log('PASS Basin 350×440 hints, keyboard/mouse/touch, disjoint releases, undo/restart, reload, atomic retry, ownership and recovery')
  } finally { await context.close() }
}

function assertEnding(save, phase) {
  assert.deepEqual(save.sanctuary.ending, {version:1, outcome:'living_water', presentation:phase})
  assert.equal(save.sanctuary.basin.solved,true)
  assert.equal(save.story.chapters.final_chapter,'completed')
  assert.equal(save.story.currentChapterId,'final_chapter')
  assert.equal(save.quests.states[FINAL_QUEST],'completed')
  assert.equal(save.quests.completedQuestIds.filter(id => id === FINAL_SITE).length,1)
  assert.deepEqual(save.player.relics,galleryFixture().player.relics)
  assert.equal(save.player.xp,2550)
  assert.equal(save.player.level,9)
  for (const id of [CROSSING_RECORD, ...Object.keys(galleryNotes).map(galleryCodex)]) {
    assert.equal(save.story.unlockedCodexIds.filter(key => key === id).length,1)
  }
}
function releasedFixture() {
  const fixture = galleryFixture()
  for (const action of ['gate','roots','spill','lower','cap','basin']) fixture.sanctuary = galleryStep(fixture.sanctuary,action)
  fixture.sanctuary.basin = {solved:true,rotations:{b11:1,b12:3,b21:0,b22:2,b23:1,b32:0,b33:2}}
  return fixture
}
async function failOnce(page,phase) {
  await page.evaluate(({phase,key}) => {
    const write = Storage.prototype.setItem
    let reject = true
    Storage.prototype.setItem = function(k,value) {
      if (reject && k === key && JSON.parse(value).sanctuary?.ending?.presentation === phase) {
        reject = false
        throw new Error('Injected presentation failure')
      }
      return write.call(this,k,value)
    }
  },{phase,key:SAVE_KEY})
}

async function testEnding() {
  const context = await browser.newContext({viewport:{width:350,height:440},hasTouch:true,reducedMotion:'reduce'})
  try {
    const {page,errors} = await setup(context,releasedFixture())
    const tap = async name => button(page,name).tap()
    const at = async title => {
      await dialog(page,title).waitFor()
      assert.ok(await page.locator('.tide-book').evaluate(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().bottom <= innerHeight))
    }
    const resume = async () => {
      await at('The returning tide')
      await page.keyboard.press('Tab')
      assert.equal(await button(page,'Resume').evaluate(el=>el===document.activeElement),true)
      await page.keyboard.press('Enter')
    }
    await at('The returning tide')
    await failOnce(page,'epilogue_pending')
    await resume()
    await page.getByRole('alert').waitFor()
    assert.equal((await read(page)).sanctuary.ending,undefined)
    await tap('Resume')
    await at('The Great Silence')
    assertEnding(await read(page),'epilogue_pending')
    await reload(page)
    await resume()
    await tap('Follow the water to camp')
    await at('The high passage')
    await reload(page)
    await resume()
    await tap('Follow the water to camp')
    await at('The high passage')
    await page.keyboard.down('ArrowLeft')
    await button(page,'Leave the expedition record').waitFor()
    await page.keyboard.up('ArrowLeft')
    await tap('Leave the expedition record')
    await at('Morning in the Verdant Woods')
    await reload(page)
    await resume()
    await tap('Read epilogue')
    await tap('Place the crossing record')
    await at('Every river remembers.')
    assert.equal(await page.locator('.tide-pulse').evaluate(el=>getComputedStyle(el).animationName),'none')
    await failOnce(page,'credits_pending')
    await tap('View credits')
    await page.getByRole('alert').waitFor()
    assertEnding(await read(page),'epilogue_pending')
    await tap('View credits')
    await at('Credits')
    assertEnding(await read(page),'credits_pending')
    await page.getByText(/Hiren M P · karthikrs23/).waitFor()
    assert.equal(await page.getByText(/Stork/).count(),0)
    await tap('Resume credits')
    await page.waitForFunction(()=>document.querySelector('.tide-roll').scrollTop > 2)
    await tap('Pause credits')
    const y = await page.locator('.tide-roll').evaluate(el=>el.scrollTop)
    await page.waitForTimeout(200)
    assert.equal(await page.locator('.tide-roll').evaluate(el=>el.scrollTop),y)
    await reload(page)
    await resume()
    await at('Credits')
    await failOnce(page,'seen')
    await tap('Finish credits')
    await page.getByRole('alert').waitFor()
    assertEnding(await read(page),'credits_pending')
    await tap('Skip credits')
    await at('Campaign complete')
    assertEnding(await read(page),'seen')
    await tap('View credits')
    await tap('Finish credits')
    await tap('Replay ending')
    await tap('Skip epilogue')
    await tap('Skip credits')
    await tap('Continue exploring')
    await page.locator('.forest-canvas').waitFor()
    assertEnding(await read(page),'seen')
    await reload(page)
    await page.locator('.forest-canvas').waitFor()
    assert.equal(await page.locator('.tide-book').count(),0)
    await page.keyboard.press('j')
    const journal = dialog(page,'Expedition Field Journal')
    await journal.getByRole('tab',{name:'History'}).click()
    await journal.getByText('The Great Silence · The Crossing Record',{exact:true}).waitFor()
    await journal.getByRole('tab',{name:'Chronicle',exact:true}).click()
    await journal.getByText('Campaign complete',{exact:true}).waitFor()
    await tap('View credits')
    await at('Credits')
    await tap('Back to Journal')
    await tap('Replay ending')
    await at('The Great Silence')
    await reload(page)
    await page.locator('.forest-canvas').waitFor()
    assertEnding(await read(page),'seen')
    assert.deepEqual(errors,[])
    console.log('PASS legacy win migration, walk, stationary scene, failures, resume, credits, exploration, Journal replay and reload')
  } finally { await context.close() }
}

async function testSkipEnding() {
  for (const skip of [true,false]) {
    const context = await browser.newContext({viewport:{width:1024,height:760}})
    try {
      const {page,errors} = await setup(context,releasedFixture(),{reducedMotion:false})
      await button(page,'Resume').click()
      await dialog(page,'The Great Silence').waitFor()
      if (skip) {
        await button(page,'Skip epilogue').click()
        assertEnding(await read(page),'credits_pending')
        await button(page,'Pause credits').waitFor()
        await page.waitForFunction(() => document.querySelector('.tide-roll').scrollTop > 2)
      }
      await reload(page)
      await button(page,'Continue exploring').click()
      await page.locator('.forest-canvas').waitFor()
      assertEnding(await read(page),'seen')
      assert.deepEqual(errors,[])
    } finally { await context.close() }
  }
  console.log('PASS skip epilogue and continue from each pending phase')
}

// Serve a real v4-only production bundle on a separate loopback port.
// Rewrite only the old page's network requests, retaining one origin and lock.
async function oldPage(context) {
  const baseline = new URL(process.env.TIDELINE_V4_URL)
  assert.equal(baseline.hostname, '127.0.0.1')
  const page = await context.newPage()
  await page.route(new URL(url).origin + '/**', async route => {
    const target = new URL(route.request().url())
    target.host = baseline.host
    await route.fulfill({ response: await route.fetch({ url: target.href }) })
  })
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  return page
}

async function testCrossVersion() {
  assert.ok(SAVE_VERSION >= 5)
  const context = await browser.newContext()
  try {
    await context.addInitScript(({key, base}) => {
      localStorage.setItem('tideline_renderer_mode','2d')
      if (localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(base))
    }, {key:SAVE_KEY, base})
    const old = await oldPage(context)
    await old.locator('.forest-canvas').waitFor()
    await old.waitForFunction(key => JSON.parse(localStorage.getItem(key)).timestamp > 1, SAVE_KEY)
    assert.equal((await read(old)).version,4)
    const {page} = await setup(context,null,{waiting:true})
    await page.getByText(/Only one tab can play/).waitFor()
    assert.equal((await read(page)).version,4)
    await old.close()
    await continueOwner(page)
    await page.locator('.forest-canvas').waitFor()
    assert.equal((await read(page)).version,SAVE_VERSION)
    assert.deepEqual((await read(page)).player.relics,base.player.relics)
  } finally { await context.close() }
  console.log('PASS old owner writes v4, waiting new owner upgrades only after grant')

  for (const phase of ['epilogue_pending','credits_pending','seen']) {
    const ctx = await browser.newContext()
    try {
      const {page}=await setup(ctx,releasedFixture())
      await button(page,'Resume').click()
      await dialog(page,'The Great Silence').waitFor()
      if (phase !== 'epilogue_pending') await button(page,'Skip epilogue').click()
      if (phase === 'seen') await button(page,'Finish credits').click()
      assertEnding(await read(page),phase)
      const old=await oldPage(ctx)
      await old.getByText(/Only one tab can play/).waitFor()
      await page.close()
      await old.getByText(/existing save is invalid or unsupported/i).waitFor()
      const durable=await bytes(old)
      assert.equal(JSON.parse(durable).version,SAVE_VERSION)
      assertEnding(JSON.parse(durable),phase)
      await button(old,'Retry loading save').click()
      await old.getByText(/existing save is invalid or unsupported/i).waitFor()
      await old.evaluate(()=>window.dispatchEvent(new Event('pagehide')))
      await old.waitForTimeout(450)
      assert.equal(await bytes(old),durable)
      assert.equal(await old.locator('.forest-canvas').count(),0)
      await old.close()
      const {page:next}=await setup(ctx,null)
      if (phase === 'seen') await next.locator('.forest-canvas').waitFor()
      else await button(next,'Resume').waitFor()
      assertEnding(await read(next),phase)
      console.log('PASS current → real v4 reader → current',phase)
    } finally { await ctx.close() }
  }
}

async function testStorageRecovery() {
  const context=await browser.newContext({viewport:{width:350,height:440},hasTouch:true})
  try {
    const fixture=releasedFixture()
    await context.addInitScript(key=>{
      const write=Storage.prototype.setItem
      Storage.prototype.setItem=function(k,value){
        if(k===key && localStorage.getItem(key)!==null && !sessionStorage.getItem('allowWrites')) {
          throw new DOMException('Injected full storage','QuotaExceededError')
        }
        return write.call(this,k,value)
      }
    },SAVE_KEY)
    const {page}=await setup(context,fixture)
    const denied=page.getByRole('alert').filter({hasText:/Storage is full/})
    await denied.waitFor()
    assert.equal(await bytes(page),JSON.stringify(fixture))
    await button(page,'Retry loading save').tap()
    await denied.waitFor()
    await reload(page)
    await denied.waitFor()
    assert.equal(await bytes(page),JSON.stringify(fixture))
    const downloadPromise=page.waitForEvent('download')
    await button(page,'Export stored save').tap()
    const stream=await (await downloadPromise).createReadStream()
    let text=''
    stream.setEncoding('utf8')
    for await (const chunk of stream) text+=chunk
    assert.equal(text,JSON.stringify(fixture))
    await page.evaluate(()=>sessionStorage.setItem('allowWrites','yes'))
    await button(page,'Retry loading save').click()
    await button(page,'Resume').waitFor()
    assert.equal((await read(page)).version,SAVE_VERSION)
    await page.evaluate(()=>sessionStorage.removeItem('allowWrites'))
    await button(page,'Resume').tap()
    await denied.waitFor()
    assert.equal((await read(page)).sanctuary.ending,undefined)
    await page.keyboard.press('Escape')
    await page.getByText(/Read-only recovery/).waitFor()
    await page.evaluate(()=>sessionStorage.setItem('allowWrites','yes'))
    await button(page,'Retry loading save').press('Enter')
    await button(page,'Resume').tap()
    await dialog(page,'The Great Silence').waitFor()
    assertEnding(await read(page),'epilogue_pending')
    for (const phase of ['epilogue_pending','credits_pending']) {
      await page.evaluate(()=>sessionStorage.removeItem('allowWrites'))
      await button(page,phase==='epilogue_pending'?'Skip epilogue':'Finish credits').tap()
      await denied.waitFor()
      await button(page,'Open read-only recovery').tap()
      await page.getByText(/Read-only recovery/).waitFor()
      assertEnding(await read(page),phase)
      await reload(page)
      await button(page,'Resume').tap()
      await page.evaluate(()=>sessionStorage.setItem('allowWrites','yes'))
      await button(page,phase==='epilogue_pending'?'Skip epilogue':'Finish credits').tap()
    }
    await button(page,'Continue exploring').tap()
    await reload(page)
    await page.locator('.forest-canvas').waitFor()
    assertEnding(await read(page),'seen')
    console.log('PASS persistent quota, exact export, retry, reload and recovery from all ending writes')
  } finally { await context.close() }
}

async function lifecyclePuzzle(){
  const context=await browser.newContext({viewport:{width:880,height:640}})
  try {
    const fixture=galleryFixture()
    for(const step of ['gate','roots','spill','lower','cap','basin']) fixture.sanctuary=galleryStep(fixture.sanctuary,step)
    const {page,errors}=await setup(context,fixture)
    await inspect(page,/Read basin controls/,'Basin controls',true)
    await button(page,'Open Basin Convergence').click()
    const board=dialog(page,'Basin Convergence')
    const tile=board.locator('.puzzle-tile:enabled').first()
    await tile.click()
    const snapshot=await read(page)
    assert.ok(snapshot.sanctuary.basin?.rotations)
    await board.getByRole('button',{name:'Pause expedition'}).click()
    await button(page,'Resume').waitFor()
    await page.keyboard.press('d')
    await button(page,'Return to Home').click()
    await button(page,/Continue Adventure/).click()
    await board.waitFor()
    assert.deepEqual((await read(page)).sanctuary,snapshot.sanctuary)
    await board.getByRole('button',{name:/Undo/}).click()
    assert.notDeepEqual((await read(page)).sanctuary.basin.rotations,snapshot.sanctuary.basin.rotations)
    assert.deepEqual(errors,[])
    console.log('PASS Basin rotation, pause, Home, Continue and Undo')
  }finally{await context.close()}
}

async function postgameReset() {
  const context = await browser.newContext()
  try {
    const fixture = releasedFixture()
    fixture.sanctuary.room='surface'
    fixture.sanctuary.checkpoint='entry'
    fixture.threshold={...fixture.threshold,inRoute:false}
    fixture.player={...fixture.player,x:480,y:436}
    fixture.sanctuary.ending = {version:1,outcome:'living_water',presentation:'seen'}
    const {page} = await setup(context, fixture)
    await page.locator('.forest-canvas').waitFor()
    await page.waitForFunction(([key,id]) => JSON.parse(localStorage.getItem(key)).story.unlockedCodexIds.includes(id), [SAVE_KEY,CROSSING_RECORD])
    assertEnding(await read(page),'seen')
    await page.keyboard.press('Escape')
    await button(page,'Return to Home').click()
    const old = await bytes(page)
    await button(page,/New Expedition/).click()
    const download = page.waitForEvent('download')
    await button(page,'Export stored save').click()
    let backup=''
    for await(const chunk of await (await download).createReadStream()) backup+=chunk
    assert.equal(old,backup)
    await button(page,'Replace save and start new expedition').click()
    await page.locator('.forest-canvas').waitFor()
    await page.waitForTimeout(850)
    const fresh = await read(page)
    assert.equal(fresh.version,SAVE_VERSION)
    assert.equal(fresh.player.xp,0)
    assert.deepEqual(fresh.player.relics,[])
    assert.equal(fresh.player.level,1)
    assert.ok(!fresh.sanctuary?.ending)
    assert.ok(!fresh.story.unlockedCodexIds.includes(CROSSING_RECORD))
    console.log('PASS completed campaign export and confirmed reset without stale rewards')
  } finally { await context.close() }
}
const cases={postgameReset,lifecyclePuzzle,storage:testStorageRecovery, ...(process.env.TIDELINE_V4_URL ? {crossVersion:testCrossVersion} : {}), ending:testEnding, skipEnding:testSkipEnding, basin: testBasin, galleryTouch: testGalleryTouch, gallery: () => testGallery('2d'), gallery3d: () => testGallery('3d'), flat:testTwoD,world:testThreeD,faults:testFaults,direct:testDirect,early:testEarlyDoors}
try {
  for(const name of process.argv.length>2?process.argv.slice(2):Object.keys(cases)) {
    assert.ok(cases[name],name)
    await cases[name]()
  }
} finally { await browser.close() }
