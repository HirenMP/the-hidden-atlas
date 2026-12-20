// Offline field-notes assistant: deterministic, read-only, spoiler-safe, never solves, never "AI".
// Campaign states come from the game's own restore logic, as in the investigation fixtures.
import assert from 'node:assert/strict'
import { createOfflineProvider, SUGGESTED } from './src/game/assistant/fieldAssistant.ts'
import { restoreCampaignProgress } from './src/game/story/campaignProgress.ts'
import { createInitialStoryState } from './src/game/story/storyManager.ts'
import { createInitialQuests } from './src/game/quests/questManager.ts'
import { CODEX_ENTRIES } from './src/game/story/storyData.ts'
import { catalogue } from './src/components/journal/catalogue.ts'
import { DEDUCTIONS, availableDeductions, createInvestigation } from './src/game/investigation/investigation.ts'

const provider = createOfflineProvider()

function campaign({ chapter5Partial = false } = {}) {
  const save = {
    version: 4, player: { x: 545, y: 460, xp: 2550, level: 9, stamina: 95, relics: [] },
    quests: { states: {}, completedQuestIds: ['site_sunken_gate', 'site_whispering_aqueduct', 'site_silent_reservoir'], activeQuestId: null },
    discoveredSiteIds: ['site_sunken_gate'], unlockedLocationIds: [1, 2, 3, 4, 5, 6],
    threshold: { version: 1, entered: true, rootFeed: true, emergencySpill: true, completed: true, inRoute: true,
      checkpoint: 'sanctuary', rotations: {} },
    sanctuary: chapter5Partial
      ? { version: 1, entered: true, allocations: true, crossingReturn: true, completed: false, rotations: {}, records: [], room: 'surface', checkpoint: 'entry', floodMarks: false }
      : { version: 1, entered: true, allocations: true, crossingReturn: true, completed: true, rotations: {},
        records: ['roots', 'spill', 'lower', 'cap', 'basin'], room: 'surface', checkpoint: 'entry', floodMarks: true,
        basin: { solved: true, rotations: {} }, ending: { version: 1, outcome: 'living_water', presentation: 'seen' } },
  }
  const c = restoreCampaignProgress(save)
  return { story: c.story, quests: c.quests, activeQuestId: null, investigation: createInvestigation() }
}

const fresh = { story: createInitialStoryState(), quests: createInitialQuests(), activeQuestId: null, investigation: createInvestigation() }
const partial = campaign({ chapter5Partial: true })
const late = campaign()
// Review G: also an active mission, and a state with every opened line of inquiry verified.
const withQuest = { ...campaign({ chapter5Partial: true }) }
withQuest.activeQuestId = withQuest.quests.find((q) => q.state !== 'completed' && q.state !== 'locked')?.id ?? null
const verified = { ...campaign() }
verified.investigation = { ...createInvestigation(), deductions: availableDeductions(verified.story.unlockedCodexIds).map((d) => d.id) }
const states = { fresh, partial, late, withQuest, verified }

const QUESTIONS = [
  ...SUGGESTED.map((s) => s.question),
  'where do I go next?', 'I am stuck', 'what did I find lately', 'any open mysteries?', 'are you an AI?',
  'HA-OBS-020', 'tell me about HA-INS-001', 'HA-XYZ-999', 'gibberish words here', '',
  ...CODEX_ENTRIES.map((e) => e.title), ...Object.values(catalogue),
]

const textOf = (a) => [...a.paragraphs, ...a.citations.map((c) => `${c.catalogueId} ${c.title}`)].join('\n')

// 1. Read-only: the context is deep-frozen and every question still answers.
const deepFreeze = (o) => { if (o && typeof o === 'object' && !Object.isFrozen(o)) { Object.freeze(o); Object.values(o).forEach(deepFreeze) } return o }
for (const [name, ctx] of Object.entries(states)) {
  const before = JSON.stringify(ctx)
  deepFreeze(ctx)
  for (const q of QUESTIONS) provider.ask(q, ctx)
  assert.equal(JSON.stringify(ctx), before, `${name}: context changed`)
}
console.log(`PASS read-only: ${QUESTIONS.length} questions × 5 campaign states against a deep-frozen context`)

// 2. Deterministic: the same question and state give the same answer.
for (const ctx of Object.values(states)) for (const q of QUESTIONS) {
  assert.deepEqual(provider.ask(q, ctx), provider.ask(q, ctx))
}
console.log('PASS deterministic: identical answers for identical inputs')

// 3. Spoiler-safe: citations are recorded records only; no locked title or catalogue number appears.
let checkedLocked = 0
for (const [name, ctx] of Object.entries(states)) {
  const recorded = new Set(ctx.story.unlockedCodexIds)
  const recordedTitles = CODEX_ENTRIES.filter((e) => recorded.has(e.id)).map((e) => e.title)
  const locked = CODEX_ENTRIES.filter((e) => !recorded.has(e.id))
  for (const q of QUESTIONS) {
    const a = provider.ask(q, ctx)
    const out = textOf(a)
    for (const c of a.citations) assert.ok(recorded.has(c.id), `${name}: cited unrecorded ${c.id} for "${q}"`)
    for (const e of locked) {
      // A locked title is never named, unless the player typed it or recorded text shares those words.
      // Some region names are also codex titles; a recorded entry's own location may carry one.
      const recordedPlaces = CODEX_ENTRIES.filter((r) => recorded.has(r.id)).map((r) => r.location)
      const sharedWords = recordedTitles.some((t) => t.includes(e.title)) || q.includes(e.title)
        || recordedPlaces.some((l) => l.includes(e.title))
      if (!sharedWords) assert.ok(!out.includes(e.title), `${name}: locked title "${e.title}" named for "${q}"`)
      assert.ok(!out.includes(catalogue[e.id]), `${name}: locked catalogue ${catalogue[e.id]} named for "${q}"`)
      assert.ok(!out.includes(e.description.slice(0, 60)), `${name}: locked text leaked for "${q}"`)
      checkedLocked++
    }
  }
}
// Asking for a locked record by catalogue number says nothing about it.
const lockedId = CODEX_ENTRIES.find((e) => !fresh.story.unlockedCodexIds.includes(e.id)).id
const refusal = provider.ask(catalogue[lockedId], fresh)
assert.equal(refusal.citations.length, 0)
assert.match(refusal.paragraphs[0], /No entry in your Journal has that catalogue number/)
console.log(`PASS spoiler-safe: ${checkedLocked} locked-record checks; locked catalogue lookups are refused without detail`)

// 4. Never solves: no supported reading, conclusion or follow-up of any line of inquiry appears.
for (const [name, ctx] of Object.entries(states)) for (const q of QUESTIONS) {
  const out = textOf(provider.ask(q, ctx))
  for (const d of DEDUCTIONS) {
    const supported = d.readings.find((r) => r.id === d.supported).text
    assert.ok(!out.includes(supported), `${name}: supported reading of ${d.id} revealed for "${q}"`)
    assert.ok(!out.includes(d.conclusion), `${name}: conclusion of ${d.id} revealed for "${q}"`)
  }
}
const inquiries = provider.ask('Which questions are still open?', late)
assert.equal(inquiries.intent, 'inquiries')
assert.ok(inquiries.paragraphs.some((p) => /will not choose a reading/.test(p)))
console.log('PASS never solves: no supported reading or conclusion in any answer')

// 5. Honest about what it is.
assert.equal(provider.mode, 'offline-rules')
const about = provider.ask('are you an AI?', late)
assert.equal(about.intent, 'about')
assert.match(about.paragraphs[0], /No AI model and no network are involved/)
for (const ctx of Object.values(states)) for (const q of QUESTIONS) {
  const a = provider.ask(q, ctx)
  assert.equal(a.source, 'offline-rules')
  assert.ok(!/\b(live AI|AI assistant|I think|I believe)\b/i.test(textOf(a)), `answer claims to be AI for "${q}"`)
}
console.log('PASS discloses offline rules; never claims to be live AI')

// 6. Useful: each intent answers from the right data.
const recordedCat = catalogue[late.story.unlockedCodexIds.find((id) => catalogue[id])]
const rec = provider.ask(`tell me about ${recordedCat.toLowerCase()}`, late)
assert.equal(rec.intent, 'record')
assert.equal(rec.citations[0].catalogueId, recordedCat)
assert.ok(rec.paragraphs.some((p) => /not (recorded|reproduced)/.test(p)), 'record answer states what is not recorded')
assert.equal(provider.ask('What is my current objective?', fresh).intent, 'next')
assert.ok(provider.ask('What have I recorded lately?', late).citations.length > 0)
assert.ok(['nudge', 'next'].includes(provider.ask('Which records should I reread?', late).intent))
assert.equal(provider.ask('Which questions are still open?', verified).paragraphs[0],
  'Every line of inquiry your records have opened is verified in your Evidence section.')
// Review G: keyword routing.
assert.equal(provider.ask('are you a bot?', late).intent, 'about')
assert.notEqual(provider.ask('how do I open the gate', late).intent, 'inquiries')
assert.equal(provider.ask('any open questions left?', late).intent, 'inquiries')
console.log('PASS answers objective, latest entries, open questions and recorded entries; routes bot / open-gate questions correctly')
console.log('6 field-assistant checks passed')
