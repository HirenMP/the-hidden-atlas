import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { SAVE_KEY, SAVE_VERSION } from './src/game/save/saveManager.ts'
import { SAVE_LOCK_NAME } from './src/game/save/saveSession.ts'
import { createInitialStoryState } from './src/game/story/storyManager.ts'

const url = process.env.TIDELINE_TEST_URL ?? 'http://127.0.0.1:3021/'
const browser = await chromium.launch({
  executablePath: process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium',
})

const reservoir = 'site_silent_reservoir'
const core = 'Core of the Deep Cistern'
const initialStory = createInitialStoryState()
const chapter4 = {
  version: 4, timestamp: 1, activeScreen: 'world',
  player: { x: 900, y: 790, xp: 1550, level: 6, stamina: 100,
    relics: ['Verdant Sluice Talisman', 'Prism of Still Waters', core] },
  quests: {
    activeQuestId: null,
    completedQuestIds: ['site_sunken_gate', 'site_whispering_aqueduct', reservoir],
    states: { quest_sunken_gate: 'completed', quest_whispering_aqueduct: 'completed', quest_silent_reservoir: 'completed' },
  },
  unlockedLocationIds: [1, 2, 3, 4],
  discoveredSiteIds: [reservoir],
  story: { ...initialStory, currentChapterId: 'chapter_4', triggeredEvents: ['reservoir_restored'],
    chapters: { ...initialStory.chapters, chapter_1: 'completed', chapter_2: 'completed', chapter_3: 'completed', chapter_4: 'available' } },
}
const originalBytes = JSON.stringify(chapter4, null, 2)

async function withContext(run) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  try {
    await run(context)
  } finally {
    await context.close()
  }
}

async function open(context, options = {}) {
  const page = await context.newPage()
  page.setDefaultTimeout(25_000)
  await page.addInitScript(({ key, lockName, options }) => {
    const storage = localStorage
    const get = Storage.prototype.getItem
    const set = Storage.prototype.setItem
    const request = navigator.locks.request.bind(navigator.locks)
    if (options.raw !== undefined && get.call(storage, key) === null) set.call(storage, key, options.raw)
    set.call(storage, 'tideline_renderer_mode', '2d')
    // A closing owner can flush again. Keep its otherwise identical save bytes
    // stable so the comparison detects writes from the failed successor.
    if (options.stableTimestamp) Date.now = () => 2

    const recovered = sessionStorage.getItem('handoff-test-recovered') === 'yes'
    const audit = {
      remainingFailures: options.readFailures ?? 0,
      denyStorage: Boolean(options.denyStorage) && !recovered,
      rejectRequest: Boolean(options.rejectRequest),
      grants: [], writes: 0, withheld: false,
      raw: () => get.call(storage, key),
      restore: (raw) => set.call(storage, key, raw),
    }
    window.handoffAudit = audit
    let inGrant
    navigator.locks.request = (name, opts, callback) => {
      if (name !== lockName) return request(name, opts, callback)
      if (audit.rejectRequest) {
        audit.rejectRequest = false
        return Promise.reject(new DOMException('Injected lock handoff interruption', 'AbortError'))
      }
      return request(name, opts, (lock) => {
        const grant = { raw: audit.raw(), reads: 0, failures: 0 }
        audit.grants.push(grant)
        if (options.holdGrant) {
          audit.withheld = true
          return new Promise(() => {})
        }
        inGrant = grant
        try {
          return callback(lock)
        } finally {
          inGrant = undefined
        }
      })
    }
    Object.defineProperty(window, 'localStorage', {
      get() {
        if (audit.denyStorage) throw new DOMException('Storage access unavailable', 'SecurityError')
        return storage
      },
    })
    Storage.prototype.getItem = function (entry) {
      if (inGrant && this === storage && entry === key) {
        inGrant.reads++
        if (audit.remainingFailures > 0 || inGrant.reads === options.failOnRead) {
          if (audit.remainingFailures > 0) audit.remainingFailures--
          inGrant.failures++
          throw new DOMException('Injected fault during save handoff', 'SecurityError')
        }
      }
      return get.call(this, entry)
    }
    Storage.prototype.setItem = function (entry, value) {
      set.call(this, entry, value)
      if (this === storage && entry === key) audit.writes++
    }
  }, { key: SAVE_KEY, lockName: SAVE_LOCK_NAME, options })
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  return page
}

const preview = (page) => page.getByRole('region', { name: 'Shared save preview' })
const gameplay = (page) => page.getByTitle('Open Explorer Field Journal [J]', { exact: true })
const retry = (page) => page.getByRole('button', { name: 'Retry loading save' }).click()
const raw = (page) => page.evaluate(() => window.handoffAudit.raw())
const attempts = (page) => page.evaluate(() => window.handoffAudit.grants)
const lockCounts = (page) => page.evaluate(async lockName => {
  const { held, pending } = await navigator.locks.query()
  return {
    held: held.filter((lock) => lock.name === lockName).length,
    pending: pending.filter((lock) => lock.name === lockName).length,
  }
}, SAVE_LOCK_NAME)

async function waitForPending(page, count) {
  await page.waitForFunction(async ({ name, count }) => {
    const { pending } = await navigator.locks.query()
    return pending.filter((lock) => lock.name === name).length === count
  }, { name: SAVE_LOCK_NAME, count })
}

function assertChapter4(bytes) {
  const save = JSON.parse(bytes)
  assert.equal(save.player.xp, 1550)
  assert.equal(save.player.relics.filter((name) => name === core).length, 1)
  assert.equal(save.quests.completedQuestIds.filter((id) => id === reservoir).length, 1)
  assert.equal(save.quests.states.quest_silent_reservoir, 'completed')
  assert.equal(save.story.chapters.chapter_3, 'completed')
  assert.equal(save.story.currentChapterId, 'chapter_4')
}

async function expectPlaying(page) {
  await page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
  await gameplay(page).waitFor()
  await preview(page).waitFor({ state: 'hidden' })
  await page.waitForFunction(() => window.handoffAudit.writes > 0)
}

async function expectBlocked(page, message, expectedBytes) {
  await preview(page).getByRole('alert').filter({ hasText: message }).waitFor()
  // Exercise the App's flush triggers while the failed tab is still alive.
  await page.evaluate(async () => {
    window.dispatchEvent(new Event('beforeunload'))
    window.dispatchEvent(new Event('pagehide'))
    // Let the game's 300 ms autosave deadline elapse in the same document.
    await new Promise((resolve) => setTimeout(resolve, 350))
  })
  assert.equal(await gameplay(page).count(), 0)
  assert.equal(await page.evaluate(() => window.handoffAudit.writes), 0)
  assert.equal(await raw(page), expectedBytes)
  assert.deepEqual(await lockCounts(page), { held: 0, pending: 0 })
}

try {
  await withContext(async (context) => {
    const owner = await open(context, { raw: originalBytes, stableTimestamp: true })
    await expectPlaying(owner)
    const waiting = await open(context, { failOnRead: 2 })
    await preview(waiting).getByText('1550 XP', { exact: true }).waitFor()
    await waitForPending(waiting, 1)
    await owner.close()
    await expectPlaying(waiting)
    const [grant] = await attempts(waiting)
    assert.equal(grant.reads, 1)
    assert.equal(grant.failures, 0)
    assertChapter4(grant.raw)
    assertChapter4(await raw(waiting))
    console.log('PASS original second-read trigger is unreachable and the 1,550 XP save survives handoff')
  })

  await withContext(async (context) => {
    const owner = await open(context, { raw: originalBytes, stableTimestamp: true })
    await expectPlaying(owner)
    const waiting = await open(context, { readFailures: 1 })
    await preview(waiting).getByText('1550 XP', { exact: true }).waitFor()
    await waitForPending(waiting, 1)
    await owner.close()
    await preview(waiting).getByRole('alert').filter({ hasText: /save could not be read/i }).waitFor()
    const [failed] = await attempts(waiting)
    assert.equal(failed.reads, 1)
    assert.equal(failed.failures, 1)
    await expectBlocked(waiting, /save could not be read/i, failed.raw)
    assertChapter4(failed.raw)
    await retry(waiting)
    await expectPlaying(waiting)
    const [, recovered] = await attempts(waiting)
    assert.equal(recovered.raw, failed.raw)
    assert.equal(recovered.reads, 1)
    assertChapter4(await raw(waiting))
    console.log('PASS failed authoritative handoff read mounted no game and wrote nothing; retry recovered the exact snapshot')
  })

  await withContext(async (context) => {
    const page = await open(context, { raw: originalBytes, readFailures: 2 })
    for (const count of [1, 2]) {
      await expectBlocked(page, /save could not be read/i, originalBytes)
      assert.equal((await attempts(page)).length, count)
      await retry(page)
    }
    await expectPlaying(page)
    assert.equal((await attempts(page)).length, 3)
    assertChapter4(await raw(page))
    console.log('PASS repeated read failures preserve the bytes and release each grant before retry')
  })

  await withContext(async (context) => {
    const page = await open(context, { raw: originalBytes, denyStorage: true })
    await expectBlocked(page, /save could not be read/i, originalBytes)
    await page.evaluate(() => { sessionStorage.setItem('handoff-test-recovered', 'yes') })
    await page.reload({ waitUntil: 'domcontentloaded' })
    await expectPlaying(page)
    assertChapter4(await raw(page))
    console.log('PASS inaccessible storage opens read-only recovery and refresh loads the preserved save')
  })

  const future = JSON.stringify({ ...chapter4, version: SAVE_VERSION + 1 })
  for (const invalid of ['{incomplete JSON', '', '{"version":4}', future,
    JSON.stringify({ ...chapter4, quests: { ...chapter4.quests, states: [] } }),
    JSON.stringify({ ...chapter4, quests: { ...chapter4.quests, states: { quest_silent_reservoir: 'unknown' } } })]) {
    await withContext(async (context) => {
      const page = await open(context, { raw: invalid })
      const message = invalid === future ? /needs a newer/i : /existing save is invalid or unsupported/i
      await expectBlocked(page, message, invalid)
      await retry(page)
      await expectBlocked(page, message, invalid)
      assert.equal((await attempts(page)).length, 2)
      // Simulate restoring a verified backup outside the game.
      await page.evaluate(bytes => window.handoffAudit.restore(bytes), originalBytes)
      await retry(page)
      await expectPlaying(page)
      assertChapter4(await raw(page))
    })
  }
  console.log('PASS malformed, incomplete, unsupported and invalid quest-state saves are preserved on retry')

  await withContext(async (context) => {
    const page = await open(context)
    await expectPlaying(page)
    const [grant] = await attempts(page)
    assert.equal(grant.raw, null)
    assert.equal(grant.reads, 1)
    const saved = JSON.parse(await raw(page))
    assert.equal(saved.player.xp, 0)
    assert.equal(saved.story.currentChapterId, 'prologue')
    console.log('PASS confirmed missing key starts a normal first-time game')
  })

  await withContext(async (context) => {
    const page = await open(context, { raw: originalBytes, rejectRequest: true })
    await expectBlocked(page, /save handoff was interrupted/i, originalBytes)
    assert.equal((await attempts(page)).length, 0)
    await retry(page)
    await expectPlaying(page)
    assertChapter4(await raw(page))
    console.log('PASS rejected lock request shows a distinct recovery state and retry reloads the save')
  })

  await withContext(async (context) => {
    const owner = await open(context, { raw: originalBytes, stableTimestamp: true })
    await expectPlaying(owner)
    const interrupted = await open(context, { holdGrant: true })
    await waitForPending(interrupted, 1)
    const successor = await open(context)
    await waitForPending(successor, 2)
    await owner.close()
    await interrupted.waitForFunction(() => window.handoffAudit.withheld)
    assert.equal(await gameplay(interrupted).count(), 0)
    assert.equal(await gameplay(successor).count(), 0)
    assert.deepEqual(await lockCounts(successor), { held: 1, pending: 1 })
    const before = await raw(successor)
    assert.equal(before, (await attempts(interrupted))[0].raw)
    assertChapter4(before)
    await interrupted.close()
    await expectPlaying(successor)
    assert.equal((await attempts(successor))[0].raw, before)
    assertChapter4(await raw(successor))
    assert.deepEqual(await lockCounts(successor), { held: 1, pending: 0 })
    console.log('PASS tab closed after native lock grant and before validation; successor read the same durable bytes')
  })
} finally {
  await browser.close()
}
