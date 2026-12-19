// Discovery presentation: canon grounding, classification, concealment, notices and relic memories.
// Fixture-free: everything is derived from the game's own data modules.
import assert from 'node:assert/strict'
import {
  CLASS_LABEL, MAJOR_REASON, SCIENCE_IDS, TIER_LABEL, describeDiscovery, getRecordedDiscovery, latestRecorded,
  memoryForCinematic, memoryForRelic, newlyRecorded, noticeFor, splitSentences,
} from './src/game/discovery/discovery.ts'
import { CODEX_ENTRIES, RELIC_MEMORIES } from './src/game/story/storyData.ts'
import { catalogue } from './src/components/journal/catalogue.ts'
import { getRecordedRecords } from './src/components/journal/journalData.ts'
import { createInitialStoryState } from './src/game/story/storyManager.ts'
import { inspections } from './src/game/sanctuary/convergence.ts'
import { WARD_ROSTER } from './src/game/sanctuary/sanctuaryProgress.ts'
import { SURVEY_CHART_ID } from './src/game/observatory/silentMeridian.ts'
import { CROSSING_RECORD } from './src/game/ending/ending.ts'

const text = (e) => `${e.description} ${e.historicalSignificance}`

// 1. The 58 catalogue numbers are unchanged and every record has a presentation.
assert.equal(CODEX_ENTRIES.length, 58)
assert.equal(Object.keys(catalogue).length, 58)
assert.equal(new Set(Object.values(catalogue)).size, 58)
for (const e of CODEX_ENTRIES) assert.ok(catalogue[e.id], `${e.id} lost its catalogue number`)
console.log('PASS 58 records keep their 58 unique catalogue numbers')

// 2. Every statement, open question and inspection item is verbatim record text.
let statements = 0
for (const e of CODEX_ENTRIES) {
  const d = describeDiscovery(e.id)
  assert.ok(d, `${e.id} has no presentation`)
  assert.ok(d.statements.length > 0)
  for (const s of d.statements) {
    assert.ok(TIER_LABEL[s.tier], `${e.id}: unknown tier ${s.tier}`)
    assert.ok(text(e).includes(s.text), `${e.id}: statement is not verbatim record text: ${s.text}`)
    statements++
  }
  for (const q of d.open) assert.ok(text(e).includes(q.text), `${e.id}: open question not verbatim: ${q.text}`)
  for (const item of d.inspection.items) assert.ok(e.description.includes(item), `${e.id}: inspection item not verbatim: ${item}`)
  if (d.inspection.context) assert.ok(e.description.startsWith(d.inspection.context), `${e.id}: context not verbatim`)
  if (d.inspection.mark) {
    assert.ok(Object.values(inspections).some((i) => i.mark === d.inspection.mark), `${e.id}: unknown mark`)
  }
  assert.ok(d.notRecorded.length > 0)
  // Nothing in the presentation invents a measurement: numbers only appear where the record has them.
  for (const n of JSON.stringify({ s: d.statements, o: d.open, i: d.inspection.items }).match(/\d+/g) ?? []) {
    assert.ok(text(e).includes(n), `${e.id}: number ${n} does not appear in the record`)
  }
}
console.log(`PASS ${statements} statements and every inspection item are verbatim record text`)

// 3. Each of the five discovery classes is represented; science is an audited subset.
const classes = new Map()
for (const e of CODEX_ENTRIES) {
  const d = describeDiscovery(e.id)
  classes.set(d.cls, (classes.get(d.cls) ?? 0) + 1)
}
for (const cls of Object.keys(CLASS_LABEL)) assert.ok(classes.get(cls) > 0, `no ${cls} records`)
assert.equal(SCIENCE_IDS.size, 9)
for (const id of SCIENCE_IDS) assert.ok(CODEX_ENTRIES.some((e) => e.id === id), `science id ${id} is not a record`)
assert.equal(describeDiscovery('relic_verdant_sluice_talisman').cls, 'artefact')
assert.equal(describeDiscovery('stela_seal').cls, 'inscription')
assert.equal(describeDiscovery('history_sacred_water').cls, 'account')
assert.equal(describeDiscovery('codex_emerald_cascade').cls, 'field')
assert.equal(describeDiscovery(SURVEY_CHART_ID).cls, 'science')
console.log(`PASS five classes: ${[...classes].map(([k, v]) => `${k} ${v}`).join(', ')}`)

// 4. Major discoveries are an explicit, small set; everything else is routine.
assert.deepEqual(Object.keys(MAJOR_REASON).sort(), [
  'codex_last_closing_order', 'codex_reservoir_southern_lead', 'codex_silent_meridian_chart',
  'codex_warden_transit_order', 'history_crossing_record', 'relic_prism_still_waters', 'relic_verdant_sluice_talisman',
])
assert.equal(CODEX_ENTRIES.filter((e) => describeDiscovery(e.id).major).length, 7)
console.log('PASS 7 major discoveries; 51 routine records')

// 5. Observation, claim, canon, explanation, hypothesis and open questions stay apart.
const crossing = describeDiscovery(CROSSING_RECORD)
assert.deepEqual(crossing.statements.map((s) => s.tier), ['observed', 'stated', 'hypothesis'])
assert.equal(crossing.open[0].status, 'open')
const chart = describeDiscovery(SURVEY_CHART_ID)
assert.deepEqual(chart.statements.map((s) => s.tier), ['observed', 'explanation', 'hypothesis'])
assert.deepEqual(chart.open, [{ text: 'Its destination remains unknown.', status: 'open' }])
assert.ok(chart.statements[0].text.includes('315°'))
assert.equal(chart.inspection.drawing, 'survey-chart')
assert.equal(describeDiscovery('history_great_silence').open[0].status, 'as-recorded')
assert.equal(describeDiscovery('codex_convergence_roots').statements[1].tier, 'explanation')
assert.equal(describeDiscovery('codex_convergence_cap').statements[1].tier, 'canon')
assert.equal(describeDiscovery('stela_seal').statements[0].tier, 'stated')
assert.equal(describeDiscovery('history_aqualith_founding').placeLabel, 'Compiled from')
assert.equal(describeDiscovery('codex_sunken_gate_site').placeLabel, 'Recorded at')
assert.deepEqual(describeDiscovery('codex_crossing_allocations').inspection.roster, WARD_ROSTER)
// The 315° bearing is never given a destination anywhere in the presentation.
for (const e of CODEX_ENTRIES) {
  const d = describeDiscovery(e.id)
  for (const s of d.statements) {
    if (s.text.includes('315') || s.text.includes('northwest')) assert.notEqual(s.tier, 'canon', `${e.id} states the bearing as fact`)
  }
}
console.log('PASS tiers kept apart; the 315° bearing remains unresolved')

// 6. Concealment: locked records are never described through the guarded lookup.
const fresh = createInitialStoryState()
const recorded = new Set(getRecordedRecords(fresh).map((r) => r.id))
for (const e of CODEX_ENTRIES) {
  const got = getRecordedDiscovery(e.id, fresh)
  assert.equal(Boolean(got), recorded.has(e.id) || fresh.unlockedCodexIds.includes(e.id), `${e.id} concealment mismatch`)
}
assert.equal(getRecordedDiscovery(SURVEY_CHART_ID, fresh), undefined)
assert.equal(describeDiscovery('not_a_record'), undefined)
console.log(`PASS a fresh expedition exposes ${recorded.size} record(s); every other record stays concealed`)

// 7. Notices: only new, known ids; a major record leads its group; latest entries are derived.
assert.deepEqual(newlyRecorded(['a', 'stela_seal'], ['a', 'stela_seal', 'stela_sanctum', 'bogus', 'relic_verdant_sluice_talisman']),
  ['stela_sanctum', 'relic_verdant_sluice_talisman'])
assert.deepEqual(newlyRecorded(['stela_seal'], ['stela_seal']), [])
assert.deepEqual(noticeFor(['stela_sanctum', 'relic_verdant_sluice_talisman']),
  { primary: 'relic_verdant_sluice_talisman', ids: ['stela_sanctum', 'relic_verdant_sluice_talisman'], major: true })
assert.deepEqual(noticeFor(['codex_emerald_cascade']), { primary: 'codex_emerald_cascade', ids: ['codex_emerald_cascade'], major: false })
assert.equal(noticeFor([]), undefined)
const later = { ...fresh, unlockedCodexIds: [...fresh.unlockedCodexIds, 'codex_camp_crystal', 'stela_seal', 'codex_camp_crystal'] }
assert.deepEqual(latestRecorded(later, 2), ['codex_camp_crystal', 'stela_seal'])
console.log('PASS notices name only newly recorded, known records; a major record leads')

// 8. Relic memories match their own relic and cinematic.
assert.equal(memoryForRelic(CODEX_ENTRIES.find((e) => e.id === 'relic_verdant_sluice_talisman')).id, 'memory_verdant_sluice')
assert.equal(memoryForRelic(CODEX_ENTRIES.find((e) => e.id === 'relic_prism_still_waters')).id, 'memory_rivers_beneath')
assert.equal(memoryForRelic(CODEX_ENTRIES.find((e) => e.id === 'stela_seal')), undefined)
assert.equal(memoryForCinematic('sanctum_relic_memory').id, 'memory_verdant_sluice')
assert.equal(memoryForCinematic('aqueduct_relic_memory').id, 'memory_rivers_beneath')
assert.equal(memoryForCinematic('opening_prologue'), undefined)
for (const m of RELIC_MEMORIES) assert.equal(memoryForCinematic(m.cinematicId), m)
const both = { ...fresh, unlockedCodexIds: [...fresh.unlockedCodexIds, 'relic_prism_still_waters'], unlockedMemories: ['memory_rivers_beneath'] }
const prism = getRecordedRecords(both).find((r) => r.id === 'relic_prism_still_waters')
assert.equal(prism.memory.id, 'memory_rivers_beneath')
assert.equal(prism.memoryUnlocked, true)
console.log('PASS both relics resolve to their own memory and cinematic')

// 9. Sentence splitting never rewords.
assert.deepEqual(splitSentences('“One. Two.” Three.'), ['“One.', 'Two.”', 'Three.'])
assert.deepEqual(splitSentences('A 13-meter fall.'), ['A 13-meter fall.'])
console.log('PASS sentence splitting keeps text verbatim')

console.log('\nAll discovery checks passed.')
