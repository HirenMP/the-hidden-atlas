// Investigation system: canon grounding, concealment, reasoning outcomes, editing rules,
// deterministic serialization and the reader's invalid/unsupported split.
import assert from 'node:assert/strict'
import {
  DEDUCTIONS, INVESTIGATION_LIMITS, INVESTIGATION_VERSION, addHypothesis, addLink, availableDeductions,
  createInvestigation, editLinkNote, findLink, isEmptyInvestigation, normalizeInvestigation, readInvestigation,
  recordDeduction, removeHypothesis, removeLink, testDeduction, toSaved, updateHypothesis,
} from './src/game/investigation/investigation.ts'
import { CODEX_ENTRIES } from './src/game/story/storyData.ts'
import { catalogue } from './src/components/journal/catalogue.ts'
import { CANON_LINKS, getConfirmedRelationships, getRecordedRecords } from './src/components/journal/journalData.ts'
import { createInitialStoryState } from './src/game/story/storyManager.ts'
import { SURVEY_CHART_ID } from './src/game/observatory/silentMeridian.ts'

const byId = new Map(CODEX_ENTRIES.map((e) => [e.id, e]))
const text = (id) => `${byId.get(id).description} ${byId.get(id).historicalSignificance}`

// 1. Every deduction rests on real records, and every quoted basis is verbatim record text.
const ids = new Set()
for (const d of DEDUCTIONS) {
  assert.ok(!ids.has(d.id), `duplicate deduction ${d.id}`)
  ids.add(d.id)
  for (const id of [...d.requires, ...d.supports]) assert.ok(byId.has(id), `${d.id}: unknown record ${id}`)
  assert.ok(d.requires.length > 0)
  assert.ok(d.readings.some((r) => r.id === d.supported))
  for (const r of d.readings) if (r.id !== d.supported) assert.ok(r.feedback.length > 0, `${d.id}/${r.id} needs feedback`)
  assert.ok(d.basis.length > 0)
  for (const b of d.basis) {
    assert.ok(d.requires.includes(b.recordId), `${d.id}: basis must come from a required record`)
    assert.ok(text(b.recordId).includes(b.quote), `${d.id}: quote not verbatim in ${b.recordId}: ${b.quote}`)
    assert.ok(catalogue[b.recordId], `${d.id}: basis record has no catalogue number`)
  }
}
assert.equal(DEDUCTIONS.length, 5)
console.log(`PASS ${DEDUCTIONS.length} deductions cite verbatim text from required, catalogued records`)

// 2. The Silent Meridian bearing stays unresolved: its only supported reading is "unknown".
const meridian = DEDUCTIONS.find((d) => d.id === 'meridian_bearing')
assert.equal(meridian.outcome, 'unresolved')
assert.equal(meridian.supported, 'unknown')
assert.deepEqual(DEDUCTIONS.filter((d) => d.outcome === 'unresolved').map((d) => d.id), ['meridian_bearing'])
assert.match(meridian.conclusion, /open question/)
for (const r of meridian.readings) if (r.id !== 'unknown') {
  assert.equal(testDeduction(meridian, r.id, [SURVEY_CHART_ID], [SURVEY_CHART_ID]).result, 'not_supported')
}
console.log('PASS the 315° bearing can only be verified as unresolved')

// 3. Canon relationships: each stated link's basis is verbatim text of the record that states it.
for (const link of CANON_LINKS) {
  for (const id of [link.a, link.b, link.statedIn]) assert.ok(byId.has(id), id)
  assert.ok([link.a, link.b].includes(link.statedIn))
  if (link.basis) assert.ok(text(link.statedIn).includes(link.basis), link.basis)
}
const story = createInitialStoryState()
story.unlockedCodexIds = ['codex_crossing_allocations', 'codex_crossing_return']
assert.equal(getConfirmedRelationships(getRecordedRecords(story), story).length, 1)
story.unlockedCodexIds = ['codex_convergence_cap', 'codex_crossing_return']
const capLinks = getConfirmedRelationships(getRecordedRecords(story), story)
assert.equal(capLinks.length, 1)
assert.equal(capLinks[0].basis, 'Seli counted all three ward seals at the high crossing.')
console.log(`PASS ${CANON_LINKS.length} canon links are stated verbatim and appear only when both ends are recorded`)

// 4. Concealment: a line of inquiry exists only once all its required records are recorded.
assert.deepEqual(availableDeductions([]), [])
assert.deepEqual(availableDeductions(['codex_crossing_allocations']), [])
assert.deepEqual(availableDeductions(['codex_crossing_allocations', 'codex_crossing_return']).map((d) => d.id), ['crossing_arrivals'])
assert.equal(availableDeductions(CODEX_ENTRIES.map((e) => e.id)).length, DEDUCTIONS.length)
const fresh = createInitialStoryState()
assert.deepEqual(availableDeductions(getRecordedRecords(fresh).map((r) => r.id)), [])
console.log('PASS lines of inquiry stay concealed until their records are recorded')

// 5. Reasoning outcomes.
const crossing = DEDUCTIONS.find((d) => d.id === 'crossing_arrivals')
const both = ['codex_crossing_allocations', 'codex_crossing_return']
assert.equal(testDeduction(crossing, 'all', both, ['codex_crossing_allocations']).result, 'unavailable')
assert.equal(testDeduction(crossing, '', both, both).result, 'not_supported')
assert.equal(testDeduction(crossing, 'missing', both, both).result, 'not_supported')
assert.match(testDeduction(crossing, 'missing', both, both).message, /All three ward seals received/)
assert.equal(testDeduction(crossing, 'all', ['codex_crossing_return'], both).result, 'needs_evidence')
assert.equal(testDeduction(crossing, 'all', [], both).result, 'needs_evidence')
assert.equal(testDeduction(crossing, 'all', both, both).result, 'verified')
for (const d of DEDUCTIONS) {
  assert.equal(testDeduction(d, d.supported, [...d.requires], [...d.requires]).result, 'verified', d.id)
  assert.equal(testDeduction(d, d.supported, [...d.requires].slice(1), [...d.requires]).result, 'needs_evidence', d.id)
}
console.log('PASS unavailable / unsupported / needs-evidence / verified outcomes')

// 6. Links: validation, duplicates (either order), self links, limits, edit and removal.
let s = createInvestigation()
assert.ok(isEmptyInvestigation(s))
assert.equal(toSaved(s), undefined)
assert.equal(addLink(s, 'codex_crossing_return', 'codex_crossing_return', '').ok, false)
assert.equal(addLink(s, 'codex_crossing_return', 'codex_not_a_record', '').ok, false)
assert.equal(addLink(s, 'codex_crossing_return', 'codex_crossing_allocations', 'x'.repeat(INVESTIGATION_LIMITS.note + 1)).ok, false)
let r = addLink(s, 'codex_crossing_return', 'codex_crossing_allocations', '  both name the wards  ')
assert.ok(r.ok)
s = r.state
assert.deepEqual(s.links, [{ a: 'codex_crossing_allocations', b: 'codex_crossing_return', note: 'both name the wards' }])
assert.equal(addLink(s, 'codex_crossing_allocations', 'codex_crossing_return', '').ok, false)
assert.ok(findLink(s, 'codex_crossing_return', 'codex_crossing_allocations'))
r = editLinkNote(s, 'codex_crossing_return', 'codex_crossing_allocations', 'revised')
assert.ok(r.ok)
assert.equal(r.state.links[0].note, 'revised')
assert.equal(editLinkNote(s, 'codex_crossing_return', 'codex_last_closing_order', 'x').ok, false)
assert.equal(removeLink(s, 'codex_crossing_return', 'codex_last_closing_order'), s)
assert.equal(removeLink(s, 'codex_crossing_return', 'codex_crossing_allocations').links.length, 0)
let full = createInvestigation()
const all = CODEX_ENTRIES.map((e) => e.id)
for (let i = 1; full.links.length < INVESTIGATION_LIMITS.links; i++) full = addLink(full, all[0], all[i], '').state
assert.equal(addLink(full, all[1], all[2], '').ok, false)
console.log('PASS link validation, duplicate either-order, self link, note bound, link limit, edit and remove')

// 7. Hypotheses: bounded text, distinct recorded citations, status changes, removal, limit.
assert.equal(addHypothesis(s, '   ', []).ok, false)
assert.equal(addHypothesis(s, 'x'.repeat(INVESTIGATION_LIMITS.hypothesis + 1), []).ok, false)
assert.equal(addHypothesis(s, 'ok', ['codex_crossing_return', 'codex_crossing_return']).ok, false)
assert.equal(addHypothesis(s, 'ok', ['codex_not_a_record']).ok, false)
assert.equal(addHypothesis(s, 'ok', all.slice(0, INVESTIGATION_LIMITS.cites + 1)).ok, false)
r = addHypothesis(s, ' The wards went north. ', ['codex_crossing_return'])
assert.ok(r.ok)
s = r.state
assert.deepEqual(s.hypotheses, [{ id: 1, text: 'The wards went north.', cites: ['codex_crossing_return'], status: 'open' }])
assert.equal(updateHypothesis(s, 1, { status: 'proven' }).ok, false, 'a hypothesis can never be marked as fact')
assert.equal(updateHypothesis(s, 9, { status: 'set_aside' }).ok, false)
s = updateHypothesis(s, 1, { status: 'set_aside', text: 'Revised' }).state
assert.equal(s.hypotheses[0].status, 'set_aside')
assert.equal(s.hypotheses[0].text, 'Revised')
s = addHypothesis(s, 'Speculation', []).state
assert.equal(s.hypotheses[1].id, 2)
assert.equal(removeHypothesis(s, 1).hypotheses.length, 1)
let many = createInvestigation()
for (let i = 0; i < INVESTIGATION_LIMITS.hypotheses; i++) many = addHypothesis(many, `h${i}`, []).state
assert.equal(addHypothesis(many, 'one more', []).ok, false)
console.log('PASS hypothesis bounds, citations, status (open/set aside only), revision and limit')

// 8. Deductions record once; serialization is deterministic regardless of edit order.
s = recordDeduction(s, 'safe_outlets')
s = recordDeduction(s, 'crossing_arrivals')
assert.equal(recordDeduction(s, 'crossing_arrivals'), s)
assert.deepEqual(s.deductions, ['crossing_arrivals', 'safe_outlets'])
let a = createInvestigation()
a = addLink(a, 'codex_crossing_return', 'codex_last_closing_order', '').state
a = addLink(a, 'codex_crossing_allocations', 'codex_crossing_return', '').state
let b = createInvestigation()
b = addLink(b, 'codex_crossing_return', 'codex_crossing_allocations', '').state
b = addLink(b, 'codex_last_closing_order', 'codex_crossing_return', '').state
assert.equal(JSON.stringify(toSaved(a)), JSON.stringify(toSaved(b)))
const shuffled = { deductions: ['safe_outlets', 'crossing_arrivals'], hypotheses: [{ status: 'open', cites: [], text: 'b', id: 2 }, { text: 'a', id: 1, cites: [], status: 'open' }], links: [], version: 1 }
assert.equal(JSON.stringify(normalizeInvestigation(shuffled)),
  '{"version":1,"links":[],"hypotheses":[{"id":1,"text":"a","cites":[],"status":"open"},{"id":2,"text":"b","cites":[],"status":"open"}],"deductions":["crossing_arrivals","safe_outlets"]}')
console.log('PASS deduction recording is idempotent and serialization is deterministic')

// 9. Reader: round trip, damage → invalid, anything newer or unknown → unsupported.
const saved = toSaved(s)
assert.deepEqual(readInvestigation(JSON.parse(JSON.stringify(saved))), { status: 'ok', value: saved })
assert.equal(INVESTIGATION_VERSION, 1)
for (const raw of [null, 3, 'x', [], { ...saved, version: 0 }, { ...saved, version: '1' }, { ...saved, links: {} },
  { ...saved, hypotheses: [{ ...saved.hypotheses[0], cites: 'x' }] }, { ...saved, deductions: [1] }]) {
  assert.equal(readInvestigation(raw).status, 'invalid', JSON.stringify(raw))
}
for (const raw of [{ ...saved, version: 2 }, { ...saved, extra: 1 }, { ...saved, deductions: ['future'] },
  { ...saved, hypotheses: [{ ...saved.hypotheses[0], status: 'confirmed' }] }]) {
  assert.equal(readInvestigation(raw).status, 'unsupported', JSON.stringify(raw))
}
console.log('PASS reader round trip and invalid/unsupported classification')

// 10. Nothing in the module can touch rewards: it imports no player, quest or relic writers.
const source = (await import('node:fs')).readFileSync(new URL('./src/game/investigation/investigation.ts', import.meta.url), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '') // code only, not comments
for (const forbidden of ['xp', 'relics', 'completeQuest', 'setPlayer', 'living_water', 'localStorage']) {
  assert.ok(!new RegExp(`\\b${forbidden}\\b`).test(source), `investigation.ts must not reference ${forbidden}`)
}
console.log('PASS investigation logic never references XP, relics, quests, the ending or storage')
