import assert from 'node:assert/strict'
import { waitForSaveSession } from './src/game/save/saveSession.ts'
import { SAVE_KEY } from './src/game/save/saveManager.ts'
let raw = null
let reject = false
let writes = 0
globalThis.window = {localStorage:{
  getItem: key => key === SAVE_KEY ? raw : null,
  setItem(key, value) {
    assert.equal(key,SAVE_KEY)
    if (reject) throw new DOMException('full','QuotaExceededError')
    raw = value
    writes++
  }
}}
Object.defineProperty(navigator,'locks',{value:{request:(_name,_opts,fn)=>fn()}})
const acquire = () => new Promise((resolve,fail)=>waitForSaveSession(resolve,fail))
const first = await acquire()
assert.equal(first.replaceExpedition(),null)
const prior = {version:5,timestamp:1,player:{x:720,y:400,xp:300,level:2,relics:['Verdant Sluice Talisman'],stamina:80},
  quests:{states:{},completedQuestIds:['site_sunken_gate'],activeQuestId:null},discoveredSiteIds:[],unlockedLocationIds:[1,2]}
assert.ok(first.write(prior))
const durable = raw
reject=true
assert.equal(first.replaceExpedition(),null)
assert.equal(raw,durable)
assert.equal(first.lastIssue(),'quota')
reject=false
raw='{"version":7}'
assert.equal(first.replaceExpedition(),null)
assert.equal(raw,'{"version":7}')
raw=durable
const next=first.replaceExpedition()
assert.ok(next)
const fresh=raw
assert.equal(JSON.parse(raw).player.xp,0)
assert.equal(JSON.parse(raw).version,6)
first.release()
assert.equal(first.write(prior),false)
assert.equal(first.replaceExpedition(),null)
assert.equal(raw,fresh)
assert.equal(writes,2)
assert.ok(next.write(JSON.parse(raw)))
next.release()
assert.equal(next.replaceExpedition(),null)
assert.equal(next.write(prior),false)
console.log('PASS atomic replacement, stale closures, conflict, quota, lost ownership')

const {gameNow,gameInterval,gameTimeout,suspendGame}=await import('./src/game/expeditionClock.ts')
Object.assign(window,{dispatchEvent:()=>true, setTimeout, clearTimeout})
let ticks=0, fired=false
const stop=gameInterval(()=>ticks++,10)
gameTimeout(()=>{fired=true},40)
suspendGame(true)
const frozen=gameNow()
await new Promise(resolve=>setTimeout(resolve,90))
assert.equal(gameNow(),frozen)
assert.equal(ticks,0)
assert.equal(fired,false)
suspendGame(false)
await new Promise(resolve=>setTimeout(resolve,100))
stop()
assert.ok(ticks>0 && fired)
console.log('PASS virtual time, suspended interval and deferred timeout')
