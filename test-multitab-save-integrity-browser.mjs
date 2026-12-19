import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { DISCOVERY_SITES_PHASE1 } from './src/game/engine/forestMap.ts'
import { SURVEY_CHART_ID } from './src/game/observatory/silentMeridian.ts'
import { puzzleLevels } from './src/game/puzzleLevels.ts'
import { simulateWater } from './src/game/puzzleLogic.ts'
import { SAVE_KEY, SAVE_VERSION } from './src/game/save/saveManager.ts'
import { SAVE_LOCK_NAME } from './src/game/save/saveSession.ts'
import { createInitialStoryState } from './src/game/story/storyManager.ts'

const url = process.env.TIDELINE_TEST_URL ?? 'http://127.0.0.1:3016/'
const browser = await chromium.launch({
  executablePath: process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium',
})
const gate = 'site_sunken_gate'
const aqueduct = 'site_whispering_aqueduct'
const reservoir = 'site_silent_reservoir'
const core = 'Core of the Deep Cistern'
const quest = 'quest_silent_reservoir'
const position = DISCOVERY_SITES_PHASE1.find((site) => site.id === reservoir).worldPosition
const studyStory = createInitialStoryState()
const alignment = { mirrorA: 0, mirrorB: 1 }
const fixture = {
  version: 4,
  timestamp: 1,
  activeScreen: 'world',
  player: {
    ...position, stamina: 100, xp: 800, level: 3,
    relics: ['Verdant Sluice Talisman', 'Prism of Still Waters'],
  },
  quests: {
    states: { quest_sunken_gate: 'completed', quest_whispering_aqueduct: 'completed' },
    completedQuestIds: [gate, aqueduct],
    activeQuestId: null,
  },
  unlockedLocationIds: [1, 2, 3],
  discoveredSiteIds: [gate, aqueduct, reservoir],
  story: {
    ...studyStory,
    chapters: { ...studyStory.chapters, chapter_2: 'completed', chapter_3: 'available' },
    currentChapterId: 'chapter_2',
    unlockedCodexIds: [...studyStory.unlockedCodexIds, SURVEY_CHART_ID],
  },
  silentMeridian: alignment,
}

const authored = puzzleLevels.find((level) => level.id === 'silent-reservoir')
const level = structuredClone(authored)
const movable = level.tiles.filter(({ tile }) => !tile.fixed && tile.kind !== 'empty')
function findSolution(index) {
  if (index === movable.length) return simulateWater(level).success
  for (let rotation = 0; rotation < 4; rotation++) {
    movable[index].tile.rotation = rotation
    if (findSolution(index + 1)) return true
  }
  return false
}
assert.ok(findSolution(0))

async function withSaveContext(save, run, disableLocks = false) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  try {
    await context.addInitScript(({ key, seed, site, disableLocks }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(seed))
      localStorage.setItem('tideline_renderer_mode', '2d')
      if (disableLocks) Object.defineProperty(navigator, 'locks', { value: undefined })
      const originalWrite = Storage.prototype.setItem
      const hasReward = (raw) => JSON.parse(raw)?.quests?.completedQuestIds?.includes(site)
      window.saveTest = { writes: 0, rewards: 0, denyWrite: false }
      Storage.prototype.setItem = function (storageKey, value) {
        if (this !== localStorage || storageKey !== key) return originalWrite.call(this, storageKey, value)
        if (window.saveTest.denyWrite) throw new DOMException('Test storage quota', 'QuotaExceededError')
        const granted = !hasReward(this.getItem(key)) && hasReward(value)
        originalWrite.call(this, storageKey, value)
        window.saveTest.writes++
        if (granted) window.saveTest.rewards++
      }
    }, { key: SAVE_KEY, seed: save, site: reservoir, disableLocks })
    await run(context)
  } finally {
    await context.close()
  }
}

const preview = (page) => page.getByRole('region', { name: 'Shared save preview' })
const mapButton = (page) => page.getByTitle('Open Forest Expedition Map [M]', { exact: true })
const read = (page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_KEY)
const counters = (page) => page.evaluate(() => window.saveTest)
const flush = (page) => page.evaluate(() => {
  window.dispatchEvent(new Event('beforeunload'))
  window.dispatchEvent(new Event('pagehide'))
})

async function readOnlyEntry(page) {
  await page.getByRole('button',{name:/Open the Forest Basin/}).click()
  await page.locator('.an-list--index').getByRole('button',{name:/The Silent Reservoir/}).click()
  return page.getByRole('button',{name:/Read only · The Silent Reservoir/})
}

async function openPage(context) {
  const page = await context.newPage()
  page.setDefaultTimeout(25_000)
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  return page
}

async function expectOwner(page) {
  await page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
  await page.getByTitle('Open Explorer Field Journal [J]', { exact: true }).waitFor()
  await preview(page).waitFor({ state: 'hidden' })
}

async function expectWaiting(page) {
  await preview(page).waitFor()
  await page.waitForFunction(async name => {
    const { held, pending } = await navigator.locks.query()
    return held.filter(lock => lock.name === name).length === 1 &&
      pending.some(lock => lock.name === name)
  }, SAVE_LOCK_NAME)
}

function assertCompletion(saved) {
  assert.equal(saved.player.xp, 1550)
  assert.equal(saved.player.relics.filter((name) => name === core).length, 1)
  assert.equal(saved.quests.completedQuestIds.filter((site) => site === reservoir).length, 1)
  assert.equal(saved.quests.states[quest], 'completed')
  assert.equal(saved.story.triggeredEvents.filter((event) => event === 'reservoir_restored').length, 1)
  assert.equal(saved.story.chapters.chapter_3, 'completed')
  assert.equal(saved.story.chapters.chapter_4, 'available')
  assert.equal(saved.story.currentChapterId, 'chapter_4')
  assert.ok(saved.unlockedLocationIds.includes(4))
  assert.equal(saved.story.unlockedCodexIds.filter((id) => id === SURVEY_CHART_ID).length, 1)
  assert.deepEqual(saved.silentMeridian, alignment)
}

async function prepareBoard(page, replay = false) {
  await page.getByRole('button', { name: /Investigate/i }).first().waitFor()
  await page.keyboard.press('e')
  const dossier = page.getByRole('dialog', { name: 'Mission Dossier: The Silent Reservoir' })
  await dossier.getByRole('button', { name: replay ? /Re-examine Conduit Matrix/i : /Descend & Align Conduits/i }).click()
  const tiles = page.locator('.puzzle-board .puzzle-tile')
  for (const { row, col, tile } of movable) {
    const index = row * level.cols + col
    const turns = (tile.rotation - authored.tiles[index].tile.rotation + 4) % 4
    for (let i = 0; i < turns; i++) await tiles.nth(index).click()
  }
  return page.getByRole('button', { name: 'Release the Water' })
}

try {
  await withSaveContext(fixture, async (context) => {
    const a = await openPage(context)
    await expectOwner(a)
    const b = await openPage(context)
    await expectWaiting(b)
    const release = await prepareBoard(a)
    // Read the completed snapshot in the winning click's task, before the autosave.
    const immediate = await release.evaluate((button, key) => {
      button.click()
      button.click()
      return JSON.parse(localStorage.getItem(key))
    }, SAVE_KEY)
    assertCompletion(immediate)
    await mapButton(b).click()
    const map = b.getByRole('region', { name: 'World atlas' })
    await map.waitFor()
    await preview(b).getByText('1550 XP', { exact: true }).waitFor()
    await preview(b).getByText(/Chapter 4/).waitFor()
    assertCompletion(await read(b))
    assert.equal((await counters(b)).writes, 0)
    console.log('PASS A: the second tab opened the Map with the full saved reward and Chapter 4 intact')

    // A waiting document can attempt navigation and lifecycle saves while
    // the owner flushes. Only the session holding the lock can write.
    await Promise.all([flush(a), flush(b)])
    assertCompletion(await read(a))
    assert.equal((await counters(a)).rewards, 1)
    assert.equal((await counters(b)).writes, 0)
    console.log('PASS B: simultaneous lifecycle save signals kept the reward, prior inventory and chart')

    await b.reload({ waitUntil: 'domcontentloaded' })
    await expectWaiting(b)
    await preview(b).getByText(/Chapter 4/).waitFor()
    assertCompletion(await read(b))
    assert.equal((await counters(b)).writes, 0)
    console.log('PASS C: reloading the waiting tab read the durable completion without writing')

    await mapButton(b).click()
    const reservoirCard = (await readOnlyEntry(b))
    assert.ok(await reservoirCard.isDisabled())
    await Promise.all([
      a.getByRole('button', { name: /Move to Next Section/i }).click(),
      reservoirCard.evaluate(button => button.click()),
    ])
    assert.equal(await b.locator('.puzzle-board').count(), 0)
    await a.close()
    await expectOwner(b)
    const replay = await prepareBoard(b, true)
    await replay.click()
    await b.getByText('Pathway Awakening Complete!', { exact: true }).waitFor()
    assert.equal(await b.getByText('+750 XP AWARDED', { exact: false }).count(), 0)
    assert.equal((await counters(b)).rewards, 0)
    assertCompletion(await read(b))
    console.log('PASS D: only the original win granted a reward, including replay after lock handoff')

    const reopened = await openPage(context)
    await expectWaiting(reopened)
    await b.reload({ waitUntil: 'domcontentloaded' })
    await expectOwner(reopened)
    await expectWaiting(b)
    await preview(b).getByText(/Chapter 4/).waitFor()
    assertCompletion(await read(reopened))
    const beforeMove = (await read(reopened)).player.y
    await reopened.keyboard.down('s')
    try {
      await reopened.waitForFunction(({ key, y }) => JSON.parse(localStorage.getItem(key)).player.y > y,
        { key: SAVE_KEY, y: beforeMove })
    } finally {
      await reopened.keyboard.up('s')
    }
    await Promise.all([mapButton(reopened).click(), mapButton(b).click()])
    await Promise.all([flush(reopened), flush(b)])
    await reopened.close()
    await expectOwner(b)
    assert.ok((await read(b)).player.y > beforeMove)
    assertCompletion(await read(b))
    console.log('PASS E: the former owner reloaded as an observer and Chapter 4 persisted in both tabs')
  })

  await withSaveContext(fixture, async (context) => {
    const pages = await Promise.all([openPage(context), openPage(context)])
    const owner = await Promise.race(pages.map(async (page) => {
      await expectOwner(page)
      return page
    }))
    const observer = pages.find((page) => page !== owner)
    await expectWaiting(observer)
    await mapButton(observer).click()
    const blockedEntry = (await readOnlyEntry(observer))
    assert.ok(await blockedEntry.isDisabled())
    const release = await prepareBoard(owner)
    await Promise.all([release.click(), blockedEntry.evaluate(button => button.click())])
    assertCompletion(await read(owner))
    assert.equal((await counters(owner)).rewards + (await counters(observer)).rewards, 1)
    assert.equal(await observer.locator('.puzzle-board').count(), 0)
    console.log('PASS simultaneous tab startup and completion attempts had one writer and one reward event')
  })

  for (const version of [1, 2, 3, 4]) {
    const currentChapterId = version % 2 === 0 ? 'invalid' : undefined
    await withSaveContext({ ...fixture, version, story: { ...fixture.story, currentChapterId } }, async (context) => {
      const owner = await openPage(context)
      await expectOwner(owner)
      await owner.waitForFunction(key => JSON.parse(localStorage.getItem(key)).story?.currentChapterId === 'chapter_2', SAVE_KEY)
      const observer = await openPage(context)
      await expectWaiting(observer)
      await preview(observer).getByText(/Chapter 2/).waitFor()
      const saved = await read(observer)
      assert.equal(saved.version, SAVE_VERSION)
      assert.deepEqual(saved.player.relics, fixture.player.relics)
      assert.equal(saved.player.xp, 800)
      assert.equal(saved.quests.activeQuestId, null)
      assert.ok(saved.story.unlockedCodexIds.includes(SURVEY_CHART_ID))
      assert.deepEqual(saved.silentMeridian, alignment)
    })
  }
  console.log('PASS F: versions 1–4 hydrated in the owner and observer with legacy Chapter 2 recovery')

  await withSaveContext(fixture, async (context) => {
    const page = await openPage(context)
    await expectOwner(page)
    const release = await prepareBoard(page)
    await page.evaluate(() => { window.saveTest.denyWrite = true })
    await release.click()
    await page.getByText('Progress could not be saved. Release the water to retry.').waitFor()
    assert.equal((await read(page)).player.xp, 800)
    assert.equal((await counters(page)).rewards, 0)
    assert.equal(await page.getByText('+750 XP AWARDED', { exact: false }).count(), 0)
    await page.evaluate(() => { window.saveTest.denyWrite = false })
    await release.click()
    await page.getByText('Pathway Awakening Complete!', { exact: true }).waitFor()
    assert.equal((await counters(page)).rewards, 1)
    assertCompletion(await read(page))
  })
  console.log('PASS rejected storage write left the reward ungranted and a retry committed it once')

  await withSaveContext(fixture, async (context) => {
    const page = await openPage(context)
    await preview(page).getByText(/Safe saving is unavailable/).waitFor()
    await mapButton(page).click()
    assert.ok(await (await readOnlyEntry(page)).isDisabled())
    await flush(page)
    assert.equal((await counters(page)).writes, 0)
    assert.deepEqual(await read(page), fixture)
  }, true)
  console.log('PASS unsupported Web Locks kept the save read-only')
} finally {
  await browser.close()
}
