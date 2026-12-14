import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { SAVE_VERSION, SAVE_KEY, readGameSave, saveGame } from './src/game/save/saveManager.ts'
import { waitForSaveSession } from './src/game/save/saveSession.ts'
import { restoreCampaignProgress } from './src/game/story/campaignProgress.ts'
import { galleryCodex } from './src/game/sanctuary/convergence.ts'
import { CROSSING_RECORD, FINAL_QUEST, FINAL_SITE } from './src/game/ending/ending.ts'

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
for (const version of [1,2,3,4,5]) {
  for (const presentation of ['epilogue_pending','credits_pending','seen']) {
    const source=structuredClone(fixture)
    source.version=version
    source.sanctuary.ending.presentation=presentation
    bytes=JSON.stringify(source)
    if (old && version===4) assert.equal(old.readGameSave().status,'loaded')
    const before=writes
    const session=await acquire()
    assert.equal(session.initialSave?.version,5)
    session.release()
    assert.equal(session.write(source),false)
    const migrated=bytes
    assert.deepEqual(JSON.parse(bytes),{...source,version:SAVE_VERSION})
    if (old) assert.equal(old.readGameSave().status,'invalid')
    const retry=await acquire()
    assert.equal(bytes,migrated)
    assert.equal(writes-before,version===5?0:1)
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
console.log('PASS 15 migrations, phases, proof, repeat grants and released writer')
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
  assert.deepEqual(JSON.parse(bytes),{...source,version:5})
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
  {...fixture,version:6}, {...fixture, future:{keep:true}},
  ...[4,5].map(version => ({...fixture,version,sanctuary:{...fixture.sanctuary,records:[...fixture.sanctuary.records,'future_station']}})),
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
  const newer=JSON.stringify({...fixture,version:6})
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
