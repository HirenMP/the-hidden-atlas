import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { SAVE_KEY } from './src/game/save/saveManager.ts'
import { SAVE_LOCK_NAME } from './src/game/save/saveSession.ts'
import { applyThresholdProgress, completeThreshold, restoreCampaignProgress } from './src/game/story/campaignProgress.ts'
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
const reload = (page) => page.reload({ waitUntil: 'domcontentloaded' })

async function setup(context, fixture, { mode = '2d', trace = false, readFault = false } = {}) {
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(45_000)
  await page.addInitScript(({ key, fixture, mode, readFault, lockName }) => {
    if (fixture && localStorage.getItem(key) === null) localStorage.setItem(key, JSON.stringify(fixture))
    if (!sessionStorage.getItem('sanctuary-tested-mode')) {
      localStorage.setItem('tideline_renderer_mode', mode)
      sessionStorage.setItem('sanctuary-tested-mode', '1')
    }
    localStorage.setItem('tideline_graphics_prefs_v1', JSON.stringify({ quality: 'low', autoDetectDone: true }))
    localStorage.setItem('tideline_audio_prefs_v1', JSON.stringify({ reducedMotion: true }))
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
  }, { key: SAVE_KEY, fixture, mode, readFault, lockName: SAVE_LOCK_NAME })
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
        const response = await route.fetch()
        const source = await response.text()
        assert.ok(source.includes(anchor), routeName)
        await route.fulfill({ response, body: source.replace(anchor, anchor + '\n' + inject) })
      })
    }
  }
  await page.goto(trace ? dev : url, { waitUntil: 'domcontentloaded' })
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
    await walk(page,'surface2d',[[0,229],[-19,222.2],[-41,235],[-35,251],[-34,256]])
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
  await button(page,'Switch to 2D').click()
  await page.locator('.sanctuary-interior.mode-2d canvas').waitFor()
  await page.waitForFunction(() => globalThis.s5Flat?.canvas.isConnected)
  await button(page,'Switch to 3D').click()
  await page.waitForFunction(() => globalThis.s5Render?.gl.domElement.isConnected && globalThis.s5Player?.isUnderground === true)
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
    const contender = button(observer.page,/The Last Sanctuary/)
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
    assert.ok(await button(page,/Convergence of the Basin/).isDisabled())
    await button(page,/The Last Sanctuary/).click()
    await button(page,/View Mission Briefing/).click()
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

const cases={flat:testTwoD,world:testThreeD,faults:testFaults,direct:testDirect,early:testEarlyDoors}
try {
  for(const name of process.argv.length>2?process.argv.slice(2):Object.keys(cases)) {
    assert.ok(cases[name],name)
    await cases[name]()
  }
} finally { await browser.close() }
