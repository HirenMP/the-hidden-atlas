import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const baseUrl = process.env.TIDELINE_TEST_URL ?? 'http://127.0.0.1:3011/'
const sizes = [
  { width: 360, height: 640 },
  { width: 390, height: 844 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1440, height: 900 },
]
const browser = await chromium.launch({
  executablePath: process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})

const baseSave = {
  version: 4, timestamp: 1,
  player: { x: 570, y: 480, stamina: 100, xp: 300, level: 2, relics: ['Verdant Sluice Talisman'] },
  quests: {
    states: { quest_sunken_gate: 'completed', quest_whispering_aqueduct: 'available' },
    activeQuestId: 'quest_whispering_aqueduct',
    completedQuestIds: ['site_sunken_gate'],
  },
  discoveredSiteIds: [],
  unlockedLocationIds: [1, 2],
  activeScreen: 'world',
}
const saveKey = 'tideline_forest_save_v2'

async function checkBounds(locator, targetSize) {
  await locator.first().waitFor({ timeout: 30000 })
  const failures = await locator.evaluateAll((elements, minSize) => elements.flatMap(element => {
    const { left, right, top, bottom, width, height } = element.getBoundingClientRect()
    if (!width || !height) return []
    if (left < -1 || right > innerWidth + 1 || top < -1 || bottom > innerHeight + 1 ||
        width < minSize - 1 || height < minSize - 1) {
      return [{ label: element.title || element.textContent.trim(), left, right, top, bottom, width, height }]
    }
    return []
  }), targetSize)
  assert.deepEqual(failures, [])
}

async function openPage({ save, mode, touch = true }) {
  const context = await browser.newContext({ viewport: sizes[0], hasTouch: touch, isMobile: touch })
  const page = await context.newPage()
  await page.addInitScript(({ save, mode, key }) => {
    if (save && !localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(save))
    localStorage.setItem('tideline_renderer_mode', mode)
    localStorage.setItem('tideline_graphics_prefs_v1', JSON.stringify({ quality: 'low', autoDetectDone: true }))
  }, { save, mode, key: saveKey })
  await page.goto(baseUrl, { waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
  return { context, page }
}

try {
  for (const [name, save, expected] of [
    ['fresh', undefined, [480, 436]],
    ['legacy tent overlap', { ...baseSave, player: { ...baseSave.player, x: 482, y: 480 } }, [482, 436]],
    ['valid returning position', baseSave, [570, 480]],
  ]) {
    const { context, page } = await openPage({ save, mode: '2d', touch: false })
    try {
      const coords = page.locator('.gps-readout').first()
      await page.waitForFunction(() => document.querySelector('.gps-readout')?.textContent.includes('Top-Down'))
      const original = await coords.textContent()
      assert.ok(original.includes(`[${expected.join(', ')}]`), original)
      await page.keyboard.down('w')
      try {
        await page.waitForFunction(previous => document.querySelector('.gps-readout')?.textContent !== previous, original)
      } finally {
        await page.keyboard.up('w')
      }
      await page.waitForFunction(({ key, y }) => JSON.parse(localStorage.getItem(key))?.player?.y < y,
        { key: saveKey, y: expected[1] })
      assert.ok(await page.locator('canvas.forest-canvas').first().isVisible())
      console.log(`PASS 2D ${name}: valid placement, movement and save position update`)
    } finally {
      await context.close()
    }
  }

  const forest = await openPage({ save: baseSave, mode: '3d' })
  try {
    const { page } = forest
    for (const size of sizes) {
      await page.setViewportSize(size)
      await checkBounds(page.locator('.hud-action-buttons > button'), size.width <= 1100 ? 44 : 0)
      for (const [title, dialogName, close] of [
        ['Open Forest Expedition Map [M]', 'Archaeological World Map', /Close/],
        ['Open Explorer Field Journal [J]', 'Expedition Field Journal', /Close journal/i],
        // The settings sheet was renamed "Settings" with a plain "Close" in cd9832b.
        ['Graphics Quality, Brightness & Settings [G]', 'Settings', /^Close$/],
      ]) {
        await page.getByTitle(title, { exact: true }).tap()
        const dialog = page.getByRole('dialog', { name: dialogName, exact: true })
        await dialog.waitFor()
        await dialog.getByRole('button', { name: close }).tap()
        await dialog.waitFor({ state: 'hidden' })
      }
      console.log(`PASS forest HUD and touch navigation ${size.width}×${size.height}`)
    }
  } finally {
    await forest.context.close()
  }

  const aqueduct = await openPage({
    mode: '3d',
    save: {
      ...baseSave,
      activeScreen: 'aqueduct_temple',
      aqueductTemple: {
        entered: true, stage: 'master_console', checkpointId: 'master_console',
        westValves: [1, 2, 1], westRestored: true,
        eastPressures: [2, 3, 1], eastRestored: true,
      },
    },
  })
  try {
    const { page, context } = aqueduct
    const touch = await context.newCDPSession(page)
    const move = await page.getByRole('button', { name: 'Move forward' }).boundingBox()
    assert.ok(move)
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: move.x + move.width / 2, y: move.y + move.height / 2 }],
    })
    const master = page.locator('[data-mechanism-id="master_console"]')
    try {
      await master.waitFor({ timeout: 30000 })
    } finally {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    }
    await master.tap()
    const dialog = page.getByRole('dialog', { name: 'Master Hydraulic Console' })
    await dialog.waitFor()
    for (const size of sizes) {
      await page.setViewportSize(size)
      const release = dialog.getByRole('button', { name: 'Release the Water' })
      await release.scrollIntoViewIfNeeded()
      await checkBounds(release, 44)
      await dialog.getByRole('button', { name: 'Hint', exact: true }).tap()
      // 29f5eda moved the hint from .puzzle-feedback into a field note in the live status region.
      assert.ok(await dialog.locator('.puzzle-live .mech-note--hint').first().isVisible())
      const tile = dialog.locator('.puzzle-tile:not(:disabled)').first()
      await tile.scrollIntoViewIfNeeded()
      await checkBounds(tile, 44)
      const before = await tile.locator('svg').innerHTML()
      await tile.tap()
      assert.notEqual(await tile.locator('svg').innerHTML(), before)
      console.log(`PASS Aqueduct touch puzzle controls and scroll access ${size.width}×${size.height}`)
    }
  } finally {
    await aqueduct.context.close()
  }
} finally {
  await browser.close()
}
