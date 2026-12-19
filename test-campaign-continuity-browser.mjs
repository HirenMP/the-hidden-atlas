import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { DISCOVERY_SITES_PHASE1 } from './src/game/engine/forestMap.ts'
import { SURVEY_CHART_ID, SURVEY_CHART_TITLE } from './src/game/observatory/silentMeridian.ts'
import { puzzleLevels } from './src/game/puzzleLevels.ts'
import { simulateWater } from './src/game/puzzleLogic.ts'
import { SAVE_KEY } from './src/game/save/saveManager.ts'
import { createInitialStoryState, unlockCodexEntry } from './src/game/story/storyManager.ts'

const url = process.env.TIDELINE_TEST_URL ?? 'http://127.0.0.1:3012/'
const browser = await chromium.launch({
  executablePath: process.env.TIDELINE_CHROMIUM ?? '/usr/bin/chromium',
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
})

const reservoir = 'site_silent_reservoir'
const approach = DISCOVERY_SITES_PHASE1.find((site) => site.id === reservoir).worldPosition
const reservoirQuest = 'quest_silent_reservoir'
const aqueduct = 'site_whispering_aqueduct'
const core = 'Core of the Deep Cistern'
const chapterOne = {
  version: 4,
  timestamp: 1,
  activeScreen: 'puzzle',
  player: { ...approach, stamina: 100, xp: 300, level: 2, relics: ['Verdant Sluice Talisman'] },
  quests: {
    states: { quest_sunken_gate: 'completed', [reservoirQuest]: 'active' },
    activeQuestId: reservoir,
    completedQuestIds: ['site_sunken_gate'],
  },
  unlockedLocationIds: [1, 2, 3, 4],
  discoveredSiteIds: ['site_sunken_gate'],
}

async function withPage(fixture, mode, run) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(40_000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(({ key, fixture, mode }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(fixture))
      localStorage.setItem('tideline_renderer_mode', mode)
      localStorage.setItem('tideline_graphics_prefs_v1', JSON.stringify({ quality: 'low', autoDetectDone: true }))
      localStorage.setItem('tideline_audio_prefs_v1', JSON.stringify({ reducedMotion: true }))
    }, { key: SAVE_KEY, fixture, mode })
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
    await run(page)
    assert.deepEqual(errors, [])
  } finally {
    await context.close()
  }
}

const readSave = (page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE_KEY)
const waitForChapter = (page, chapter) => page.waitForFunction(
  ({ key, chapter }) => JSON.parse(localStorage.getItem(key))?.story?.currentChapterId === chapter,
  { key: SAVE_KEY, chapter },
)
const mapCard = (page, name) => page.locator('.an-list--index').getByRole('button', { name: new RegExp(name, 'i') })
async function goToMap(page) {
  await page.getByTitle('Open Forest Expedition Map [M]', { exact: true }).click()
  const survey=page.getByRole('region',{name:'Survey map of the Forest Basin'})
  const open=page.getByRole('button',{name:/Open the Forest Basin/})
  await survey.or(open).waitFor()
  if(await open.isVisible()) await open.click()
  await survey.waitFor()
}

async function openDossier(page) {
  await page.getByRole('button', { name: /Investigate/i }).first().waitFor()
  await page.keyboard.press('e')
  const dossier = page.getByRole('dialog', { name: 'Mission Dossier: The Silent Reservoir' })
  await dossier.waitFor()
  return dossier
}

async function rotateToSolution(page, boardId) {
  const authored = puzzleLevels.find((level) => level.id === boardId)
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
  assert.ok(findSolution(0), boardId)
  const tiles = page.locator('.puzzle-board .puzzle-tile')
  for (const { row, col, tile } of movable) {
    const index = row * level.cols + col
    const turns = (tile.rotation - authored.tiles[index].tile.rotation + 4) % 4
    for (let i = 0; i < turns; i++) await tiles.nth(index).click()
  }
}

async function startBriefing(page) {
  await page.getByRole('button', { name: /View Mission Briefing/i }).click()
  await page.getByRole('button', { name: /Start Mission/i }).click()
}

function assertCompleted(save) {
  assert.equal(save.player.xp, 1550)
  assert.equal(save.player.relics.filter((name) => name === core).length, 1)
  assert.equal(save.quests.completedQuestIds.filter((site) => site === reservoir).length, 1)
  assert.equal(save.quests.states[reservoirQuest], 'completed')
  assert.equal(save.story.chapters.chapter_3, 'completed')
  assert.equal(save.story.chapters.chapter_4, 'available')
  assert.equal(save.story.currentChapterId, 'chapter_4')
  assert.ok(save.unlockedLocationIds.includes(4))
}

try {
  for (const mode of ['3d', '2d']) {
    await withPage(chapterOne, mode, async (page) => {
      const dossier = await openDossier(page)
      assert.match(await dossier.getByRole('alert').innerText(), /Complete the Whispering Aqueduct/)
      assert.ok(await dossier.getByRole('button', { name: /Expedition Locked/i }).isDisabled())
      await dossier.getByRole('button', { name: 'Close dossier' }).click()
      await page.reload({ waitUntil: 'domcontentloaded' })
      await page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
      const restoredDossier = await openDossier(page)
      assert.ok(await restoredDossier.getByRole('button', { name: /Expedition Locked/i }).isDisabled())
      assert.equal(await page.locator('.puzzle-board').count(), 0)
      await waitForChapter(page, 'chapter_1')
      const saved = await readSave(page)
      assert.ok(!saved.unlockedLocationIds.includes(3))
      assert.ok(!saved.unlockedLocationIds.includes(4))
      assert.ok(!saved.quests.completedQuestIds.includes(reservoir))
      assert.equal(saved.player.xp, 300)
      if (mode === '2d') {
        await restoredDossier.getByRole('button', { name: 'Close dossier' }).click()
        await goToMap(page)
        assert.ok(await mapCard(page, 'The Silent Reservoir').isDisabled())
        assert.ok(await mapCard(page, 'The Forbidden Threshold').isDisabled())
        await mapCard(page, 'The Whispering Aqueduct').click()
        await page.getByRole('button',{name:/Open dossier/}).click()
        await startBriefing(page)
        await rotateToSolution(page, 'whispering-aqueduct')
        await page.getByRole('button', { name: 'Release the Water' }).click()
        await waitForChapter(page, 'chapter_2')
        await page.getByRole('button', { name: /Move to Next Section/i }).click()
        await startBriefing(page)
        await page.locator('.puzzle-board').waitFor()
        await waitForChapter(page, 'chapter_3')
        assert.ok((await readSave(page)).quests.completedQuestIds.includes(aqueduct))
      }
      console.log(`PASS ${mode} early dossier and reload${mode === '2d' ? ', map gate and Aqueduct-to-Reservoir briefing transition' : ''}`)
    })
  }

  const late = {
    ...chapterOne,
    activeScreen: 'world',
    player: { ...chapterOne.player, xp: 800, level: 3, relics: [...chapterOne.player.relics, 'Prism of Still Waters'] },
    quests: {
      states: { quest_sunken_gate: 'completed', quest_whispering_aqueduct: 'completed' },
      activeQuestId: null,
      completedQuestIds: ['site_sunken_gate', aqueduct],
    },
    unlockedLocationIds: [1, 2],
    story: unlockCodexEntry(createInitialStoryState(), SURVEY_CHART_ID),
  }
  await withPage(late, '2d', async (page) => {
    const dossier = await openDossier(page)
    await dossier.getByRole('button', { name: /Descend & Align Conduits/i }).click()
    await waitForChapter(page, 'chapter_3')
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
    await waitForChapter(page, 'chapter_3')
    await goToMap(page)
    await mapCard(page, 'The Silent Reservoir').click()
    await page.getByRole('button',{name:/Open dossier/}).click()
    await startBriefing(page)
    await rotateToSolution(page, 'silent-reservoir')

    // Read storage in the same event task as the click, before a render or debounce can save.
    const immediate = await page.getByRole('button', { name: 'Release the Water' }).evaluate((button, key) => {
      button.click()
      button.click()
      return JSON.parse(localStorage.getItem(key))
    }, SAVE_KEY)
    assertCompleted(immediate)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
    await waitForChapter(page, 'chapter_4')
    assertCompleted(await readSave(page))

    const restoredDossier = await openDossier(page)
    await restoredDossier.getByRole('button', { name: /Re-examine Conduit Matrix/i }).click()
    await rotateToSolution(page, 'silent-reservoir')
    await page.getByRole('button', { name: 'Release the Water' }).click()
    await page.getByRole('button', { name: /Move to Next Section/i }).click()
    assertCompleted(await readSave(page))

    await page.getByTitle('Open Explorer Field Journal [J]', { exact: true }).click()
    const journal = page.getByRole('dialog', { name: 'Expedition Field Journal' })
    await journal.getByRole('tab', { name: 'Observations' }).click()
    assert.equal(await journal.getByRole('heading', { name: SURVEY_CHART_TITLE }).count(), 1)
    await page.keyboard.press('Escape')

    await goToMap(page)
    await mapCard(page, 'The Forbidden Threshold').click()
    await page.getByRole('button',{name:/Open dossier/}).click()
    await page.getByRole('button', { name: /View Mission Briefing/i }).click()
    await page.getByRole('button', { name: /Follow the southern overflow/i }).click()
    await page.getByRole('button', { name: /Leave the Abyssal Wilds/ }).waitFor()
    assert.equal(await page.locator('.puzzle-board').count(), 0)
    const saved = await readSave(page)
    assertCompleted(saved)
    assert.equal(saved.story.chapters.chapter_5, 'locked')
    console.log('PASS legitimate dossier and briefing access, immediate save, reload, replay, 2D chart and guarded Chapter 4 route')
  })
} finally {
  await browser.close()
}
