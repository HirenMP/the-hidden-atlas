import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { SAVE_VERSION, SAVE_KEY, readGameSave, saveGame } from './src/game/save/saveManager.ts'
import { waitForSaveSession } from './src/game/save/saveSession.ts'
import { restoreCampaignProgress } from './src/game/story/campaignProgress.ts'
import { galleryCodex } from './src/game/sanctuary/convergence.ts'
import { CROSSING_RECORD, FINAL_QUEST, FINAL_SITE } from './src/game/ending/ending.ts'
import { INVESTIGATION_LIMITS } from './src/game/investigation/investigation.ts'

const fixture = {
  version: 4, timestamp: 17, activeScreen: 'world',
  player: { x: 545, y: 460, xp: 2550, level: 9, stamina: 95,
    relics: ['Verdant Sluice Talisman','Prism of Still Waters','Core of the Deep Cistern',
      "Tributary Warden's Seal",'Sanctuary Counterseal'] },
  quests: { states: {}, completedQuestIds: ['site_sunken_gate','site_whispering_aqueduct','site_silent_reservoir'], activeQuestId: null },
  discoveredSiteIds: ['site_sunken_gate'], unlockedLocationIds: [1,2,3,4,5,6],
  threshold: { version:1, entered:true, rootFeed:true, emergencySpill:true, completed:true, inRoute:true,
    checkpoint:'sanctuary', rotations:{ps01:2, ps11:0, ps21:0, ps22:1, ps23:2, ps33:0, ps43:0} },
  sanctuary: { version:1, entered:true, allocations:true, crossingReturn:true, completed:true,
    rotations:{sc30:1,sc31:1,sc32:3,sc22:0,sc12:1,sc13:1,sc14:3,sc21:0},
    records:['roots','spill','lower','cap','basin'], room:'convergence',checkpoint:'basin',floodMarks:true,
    basin:{solved:true,rotations:{b11:1,b12:3,b21:0,b22:2,b23:1,b32:0,b33:2}},
    ending:{version:1,outcome:'living_water',presentation:'epilogue_pending'} },
}
const campaign = restoreCampaignProgress(fixture)
fixture.story = campaign.story
fixture.quests.completedQuestIds = campaign.completedSiteIds
fixture.quests.states = Object.fromEntries(campaign.quests.map(q=>[q.id,q.state]))
assert.equal(fixture.story.chapters.final_chapter,'completed')
let bytes = null
let failure
let writes = 0
globalThis.window = {localStorage:{
  getItem(key) {
    assert.equal(key,SAVE_KEY)
    if (failure==='read') throw new Error('denied')
    return bytes
  },
  setItem(key,value) {
    assert.equal(key,SAVE_KEY)
    if (failure==='quota') throw new DOMException('full','QuotaExceededError')
    if (failure==='write') throw new Error('interrupted before atomic replacement')
    bytes=value
    writes++
  }
}}
Object.defineProperty(globalThis,'navigator',{value:{locks:{request:async (_,opts,grant)=>grant()}}})
const acquire = () => new Promise(resolve=>waitForSaveSession(resolve,resolve))
const old = process.env.TIDELINE_V4_ROOT
  ? await import(pathToFileURL(process.env.TIDELINE_V4_ROOT+'/src/game/save/saveManager.ts')) : null
if (old) assert.equal(old.SAVE_VERSION,4)
else console.log('SKIP real v4 reader (set TIDELINE_V4_ROOT)')
for (const version of [1,2,3,4,5,6]) {
  for (const presentation of ['epilogue_pending','credits_pending','seen']) {
    const source=structuredClone(fixture)
    source.version=version
    source.sanctuary.ending.presentation=presentation
    bytes=JSON.stringify(source)
    if (old && version===4) assert.equal(old.readGameSave().status,'loaded')
    const before=writes
    const session=await acquire()
    assert.equal(session.initialSave?.version,SAVE_VERSION)
    session.release()
    assert.equal(session.write(source),false)
    const migrated=bytes
    assert.deepEqual(JSON.parse(bytes),{...source,version:SAVE_VERSION})
    if (old) assert.equal(old.readGameSave().status,'invalid')
    const retry=await acquire()
    assert.equal(bytes,migrated)
    assert.equal(writes-before,version===SAVE_VERSION?0:1)
    const save=retry.initialSave
    assert.deepEqual(save.player,fixture.player)
    const restored=restoreCampaignProgress(save)
    assert.deepEqual(restored.sanctuary.ending,source.sanctuary.ending)
    assert.equal(restored.completedSiteIds.filter(id=>id===FINAL_SITE).length,1)
    for (const id of [CROSSING_RECORD,...fixture.sanctuary.records.map(galleryCodex)]) {
      assert.equal(restored.story.unlockedCodexIds.filter(key=>key===id).length,1)
    }
    retry.release()
  }
}
console.log('PASS 18 migrations (v1-v6), phases, proof, repeat grants and released writer')
for (const checkpoint of ['partial','draft','released']) {
  const source=structuredClone(fixture)
  const room=source.sanctuary
  delete room.ending
  if (checkpoint==='partial') {
    room.checkpoint='roots'
    room.records=['roots']
    delete room.basin
  } else if (checkpoint==='draft') {
    room.basin.solved=false
    room.basin.rotations.b23=2
  }
  source.story.chapters.final_chapter='in_progress'
  source.story.unlockedCodexIds=source.story.unlockedCodexIds.filter(id=>
    id!==CROSSING_RECORD && (!id.startsWith('codex_convergence_') || room.records.map(galleryCodex).includes(id)))
  source.quests.states[FINAL_QUEST]='active'
  source.quests.completedQuestIds=source.quests.completedQuestIds.filter(id=>id!==FINAL_SITE)
  bytes=JSON.stringify(source)
  const owner=await acquire()
  assert.deepEqual(JSON.parse(bytes),{...source,version:SAVE_VERSION})
  assert.ok(owner.write(owner.initialSave))
  owner.release()
  if (old) assert.equal(old.readGameSave().status,'invalid')
  const next=await acquire()
  const restored=restoreCampaignProgress(next.initialSave)
  assert.deepEqual(restored.sanctuary.basin,room.basin)
  assert.deepEqual(restored.sanctuary.records,room.records)
  assert.equal(restored.sanctuary.ending,undefined)
  assert.equal(restored.story.chapters.final_chapter,'in_progress')
  assert.deepEqual(next.initialSave.player,fixture.player)
  next.release()
}
console.log('PASS partial Gallery, draft Basin and M2 win survive migration without awarding completion')
for (const data of [
  {...fixture,version:SAVE_VERSION+1}, {...fixture, future:{keep:true}},
  ...[4,5,6].map(version => ({...fixture,version,sanctuary:{...fixture.sanctuary,records:[...fixture.sanctuary.records,'future_station']}})),
  {...fixture, player:{...fixture.player,newSkill:7}},
  {...fixture, sanctuary:{...fixture.sanctuary, ending:{...fixture.sanctuary.ending, future:1}}},
  {...fixture, story:{...fixture.story,chapters:{...fixture.story.chapters,chapter_7:'in_progress'}}},
]) {
  const original=JSON.stringify(data)
  bytes=original
  assert.equal(await acquire(),'unsupported')
  assert.equal(saveGame(fixture),false)
  assert.equal(bytes,original)
}
console.log('PASS future envelopes and unknown fields remain byte-identical')
for (const raw of ['','{','{"version":5}',JSON.stringify({...fixture,sanctuary:{...fixture.sanctuary,basin:null}})]) {
  bytes=raw
  assert.equal(await acquire(),'invalid')
  assert.equal(saveGame(fixture),false)
  assert.equal(bytes,raw)
}
for (const [fault,issue] of [['read','read_failed'],['quota','quota'],['write','write_failed']]) {
  const original=JSON.stringify(fixture,null,2)
  bytes=original
  failure=fault
  assert.equal(await acquire(),issue)
  assert.equal(bytes,original)
  failure=undefined
  const owner=await acquire()
  const lastGood=bytes
  failure=fault
  assert.equal(owner.write(fixture),false)
  assert.equal(bytes,lastGood)
  failure=undefined
  assert.equal(owner.write(owner.initialSave),true)
  assert.equal(readGameSave().status,'loaded')
  const newer=JSON.stringify({...fixture,version:SAVE_VERSION+1})
  bytes=newer
  assert.equal(owner.write(fixture),false)
  assert.equal(owner.lastIssue(),'conflict')
  assert.equal(bytes,newer)
  owner.release()
}
console.log('PASS corruption, failed migration, interrupted write, retry and stale owner')

const {exportSave} = await import('./src/game/save/exportSave.ts')
for (const raw of ['🌊','{broken','\ud800','\udc00','\ud800🌊\udfff']) {
  const file = exportSave(raw)
  const downloaded = await new Blob([file.text]).text()
  assert.equal(file.damaged ? JSON.parse(downloaded) : downloaded,raw)
  assert.equal(file.damaged,!raw.isWellFormed())
}
bytes=JSON.stringify(fixture,null,2)
failure='quota'
const blocked=await new Promise(resolve=>waitForSaveSession(()=>assert.fail('unexpected owner'),
  (issue,original)=>resolve({issue,original})))
const expected=bytes
bytes='overwritten'
assert.deepEqual(blocked,{issue:'quota',original:expected})
console.log('PASS lossless exports and immutable migration recovery input')

// ---------------------------------------------------------------------------------------------
// v6: the optional, validated `investigation` field (player notes). Same key, same writer lock.
// ---------------------------------------------------------------------------------------------
failure=undefined
const inv={version:1,
  links:[{a:'codex_crossing_allocations',b:'codex_crossing_return',note:'Dawn list and dusk return.'}],
  hypotheses:[{id:1,text:'All three wards reached the high crossing.',cites:['codex_crossing_allocations'],status:'open'}],
  deductions:['crossing_arrivals']}
const v6={...structuredClone(fixture),version:SAVE_VERSION,investigation:inv}
bytes=JSON.stringify(v6)
let before=writes
let owner=await acquire()
assert.equal(writes-before,0,'a current v6 envelope is not rewritten on load')
assert.deepEqual(owner.initialSave.investigation,inv)
assert.ok(owner.write(owner.initialSave))
assert.deepEqual(JSON.parse(bytes).investigation,inv)
const stored=JSON.parse(bytes)
// writeInvestigation amends only the notes: every gameplay field stays exactly as stored.
assert.ok(owner.writeInvestigation(undefined))
const cleared=JSON.parse(bytes)
assert.equal('investigation' in cleared,false)
const strip=({timestamp:_t,investigation:_i,...rest})=>rest
assert.deepEqual(strip(cleared),strip(stored))
const edited={...inv,hypotheses:[{...inv.hypotheses[0],status:'set_aside'}]}
assert.ok(owner.writeInvestigation(edited))
assert.deepEqual(JSON.parse(bytes).investigation,edited)
assert.deepEqual(strip(JSON.parse(bytes)),strip(stored))
assert.equal(readGameSave().status,'loaded')
owner.release()
const afterRelease=bytes
assert.equal(owner.writeInvestigation(inv),false,'no write without ownership')
assert.equal(bytes,afterRelease)
const reopened=await acquire()
assert.deepEqual(reopened.initialSave.investigation,edited)
assert.deepEqual(reopened.initialSave.player,fixture.player)
assert.deepEqual(reopened.initialSave.sanctuary.ending,fixture.sanctuary.ending)
reopened.release()
// A writer for an empty slot has no checkpoint to amend yet.
bytes=null
const blank=await acquire()
assert.equal(blank.writeInvestigation(inv),false)
assert.equal(bytes,null)
blank.release()
console.log('PASS v6 investigation round-trip, amend-only writes, released writer and empty slot')

// Qualification: failed, conflicting and stale investigation writes never change the slot, and a
// later write carries the notes it is given (the App always passes its latest notes).
bytes=JSON.stringify(v6)
const q=await acquire()
const baseline=bytes
failure='quota'
assert.equal(q.writeInvestigation(edited),false)
assert.equal(q.lastIssue(),'quota')
assert.equal(bytes,baseline,'a refused notes write leaves the stored bytes untouched')
failure='write'
assert.equal(q.writeInvestigation(edited),false)
assert.equal(q.lastIssue(),'write_failed')
assert.equal(bytes,baseline)
failure=undefined
assert.ok(q.writeInvestigation(edited),'the next notes write after a refusal succeeds')
assert.equal(q.lastIssue(),undefined)
assert.deepEqual(JSON.parse(bytes).investigation,edited)
// Overlap with gameplay saves: notes then a full snapshot then notes, in any order, keep the last of each.
const moved={...q.initialSave,player:{...q.initialSave.player,x:700},investigation:edited}
assert.ok(q.write(moved))
const third={...edited,hypotheses:[...edited.hypotheses,{id:2,text:'Second reading.',cites:[],status:'open'}]}
assert.ok(q.writeInvestigation(third))
assert.equal(JSON.parse(bytes).player.x,700,'a notes write keeps the latest gameplay snapshot')
assert.deepEqual(JSON.parse(bytes).investigation,third)
// The slot changed underneath (another writer without the lock): refuse, report a conflict, keep its bytes.
const foreign=JSON.stringify({...v6,player:{...v6.player,x:111}})
bytes=foreign
assert.equal(q.writeInvestigation(inv),false)
assert.equal(q.lastIssue(),'conflict')
assert.equal(bytes,foreign)
assert.equal(q.write(moved),false)
assert.equal(bytes,foreign)
q.release()
// A replaced expedition makes every earlier writer stale, notes included.
bytes=JSON.stringify(v6)
const r=await acquire()
const replacement=r.replaceExpedition()
assert.ok(replacement)
const reset=bytes
assert.equal('investigation' in JSON.parse(reset),false,'New Expedition starts without notes')
assert.equal(r.writeInvestigation(inv),false,'the replaced writer can no longer amend notes')
assert.equal(r.write(v6),false)
assert.equal(bytes,reset)
assert.ok(replacement.writeInvestigation(inv),'the new expedition amends its own checkpoint')
assert.equal(JSON.parse(bytes).player.xp,0)
replacement.release()
assert.equal(replacement.writeInvestigation(edited),false)
console.log('PASS refused, conflicting, overlapping and stale notes writes')

const long='x'.repeat(INVESTIGATION_LIMITS.note+1)
const unsupportedInvestigation=[
  {...v6,version:5},                                   // an older writer never produced this field
  {...v6,investigation:{...inv,version:2}},            // newer notes format
  {...v6,investigation:{...inv,future:[]}},            // unknown key
  {...v6,investigation:{...inv,deductions:['crossing_arrivals','future_deduction']}},
  {...v6,investigation:{...inv,links:[{a:'codex_crossing_allocations',b:'codex_future_record',note:''}]}},
  {...v6,investigation:{...inv,links:[{...inv.links[0],weight:2}]}},
  {...v6,investigation:{...inv,hypotheses:[{...inv.hypotheses[0],status:'confirmed'}]}},
  {...v6,investigation:{...inv,hypotheses:[{...inv.hypotheses[0],cites:['codex_future_record']}]}},
]
for (const data of unsupportedInvestigation) {
  const original=JSON.stringify(data)
  bytes=original
  assert.equal(await acquire(),'unsupported',original.slice(-160))
  assert.equal(saveGame(fixture),false)
  assert.equal(bytes,original)
}
const invalidInvestigation=[
  {...v6,investigation:null},
  {...v6,investigation:[]},
  {...v6,investigation:{...inv,version:0}},
  {...v6,investigation:{...inv,links:'none'}},
  {...v6,investigation:{...inv,links:[{a:'codex_crossing_return',b:'codex_crossing_return',note:''}]}},
  {...v6,investigation:{...inv,links:[inv.links[0],{a:inv.links[0].b,b:inv.links[0].a,note:''}]}},
  {...v6,investigation:{...inv,links:[{...inv.links[0],note:long}]}},
  {...v6,investigation:{...inv,hypotheses:[{...inv.hypotheses[0],text:'   '}]}},
  {...v6,investigation:{...inv,hypotheses:[inv.hypotheses[0],{...inv.hypotheses[0]}]}},
  {...v6,investigation:{...inv,hypotheses:[{...inv.hypotheses[0],id:1.5}]}},
  {...v6,investigation:{...inv,deductions:['crossing_arrivals','crossing_arrivals']}},
  {...v6,investigation:{...inv,links:Array.from({length:INVESTIGATION_LIMITS.links+1},()=>inv.links[0])}},
]
for (const data of invalidInvestigation) {
  const original=JSON.stringify(data)
  bytes=original
  assert.equal(await acquire(),'invalid',original.slice(-160))
  assert.equal(saveGame(fixture),false)
  assert.equal(bytes,original)
}
console.log(`PASS ${unsupportedInvestigation.length} unsupported and ${invalidInvestigation.length} damaged investigation envelopes stay byte-identical`)

// The real v5 reader (the integration checkpoint before this change) must refuse a v6 save, so an
// older tab or build can never strip the notes by rewriting the envelope.
const v5 = process.env.TIDELINE_V5_ROOT
  ? await import(pathToFileURL(process.env.TIDELINE_V5_ROOT+'/src/game/save/saveManager.ts')) : null
if (v5) {
  assert.equal(v5.SAVE_VERSION,5)
  for (const data of [v6,{...v6,investigation:undefined}]) {
    const original=JSON.stringify(data)
    bytes=original
    assert.equal(v5.readGameSave().status,'unsupported')
    assert.equal(v5.saveGame(fixture),false)
    assert.equal(bytes,original)
  }
  console.log('PASS real v5 reader refuses v6 envelopes without writing')
} else console.log('SKIP real v5 reader (set TIDELINE_V5_ROOT)')
