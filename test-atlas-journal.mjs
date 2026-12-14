import assert from 'node:assert/strict'
import {CODEX_ENTRIES} from './src/game/story/storyData.ts'
import {createInitialStoryState} from './src/game/story/storyManager.ts'
import {catalogue} from './src/components/journal/catalogue.ts'
import {getRecordedRecords,getConfirmedRelationships,getOpenObjectives,getKnownClues} from './src/components/journal/journalData.ts'
const ids=CODEX_ENTRIES.map(e=>e.id)
assert.deepEqual(Object.keys(catalogue).sort(),[...ids].sort())
assert.equal(new Set(Object.values(catalogue)).size,ids.length)
assert.equal(catalogue.codex_last_closing_order,'HA-INS-003')
assert.equal(catalogue.history_crossing_record,'HA-HIS-006')
const story=createInitialStoryState()
story.unlockedCodexIds=['codex_crossing_allocations']
const one=getRecordedRecords(story)
assert.equal(one.length,1)
assert.deepEqual(getConfirmedRelationships(one,story),[])
assert.deepEqual(getKnownClues(story),[])
assert.deepEqual(getOpenObjectives([{state:'locked',objectives:[{description:'spoiler'}]}]),[])
story.unlockedCodexIds.push('codex_crossing_return')
assert.equal(getConfirmedRelationships(getRecordedRecords(story),story).length,1)
story.unlockedCodexIds=ids.toReversed()
story.chapters.final_chapter='completed'
const before=JSON.stringify(story)
const all=getRecordedRecords(story)
assert.equal(all.length,ids.length)
assert.equal(all.filter(r=>r.id.startsWith('codex_convergence_')).length,5)
assert.equal(all.find(r=>r.id===one[0].id).catalogueId,one[0].catalogueId)
assert.equal(JSON.stringify(story),before)
console.log('PASS catalogue uniqueness, stable display references, Gallery and read-only Evidence filtering')
