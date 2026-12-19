import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {SAVE_KEY} from './src/game/save/saveManager.ts'
const url=process.env.TIDELINE_TEST_URL
assert.equal(new URL(url).hostname,'127.0.0.1')
const b=await chromium.launch({executablePath:process.env.TIDELINE_CHROMIUM??'/usr/bin/chromium'})
const context=await b.newContext({viewport:{width:1180,height:757},hasTouch:true})
const p=await context.newPage()
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
const button=name=>p.getByRole('button',{name})
const click=async name=>button(name).click()
const read=()=>p.evaluate(key=>localStorage.getItem(key),SAVE_KEY)
async function download(name){
 const event=p.waitForEvent('download')
 await click(name)
 const stream=await (await event).createReadStream()
 stream.setEncoding('utf8')
 let result=''
 for await(const chunk of stream)result+=chunk
 return result
}
try{
 await p.addInitScript(()=>localStorage.setItem('tideline_renderer_mode','2d'))
 await p.goto(url,{waitUntil:'domcontentloaded'})
 await p.getByRole('dialog',{name:'Adventure Home'}).waitFor()
 await click(/Explorer Profile/)
 await p.locator('dialog[open]:not(.expedition-layer)').waitFor()
 await p.keyboard.press('Escape')
 await p.locator('dialog[open]:not(.expedition-layer)').waitFor({state:'hidden'})
 await click(/Settings/)
 await p.locator('dialog[open]:not(.expedition-layer)').getByRole('button',{name:'Close'}).click()
 await click(/Journal/)
 await p.getByRole('tab',{name:'Evidence'}).click()
 const evidence=await p.locator('.hj-evidence').innerText()
 assert.match(evidence,/Read-only/)
 assert.doesNotMatch(evidence,/Basin Convergence|The Crossing Record|Last Closing Order/)
 await p.keyboard.press('Escape')
 await p.locator('dialog[open]:not(.expedition-layer)').waitFor({state:'hidden'})
 await click(/Forest Basin Expedition/)
 await click(/Open the Forest Basin/)
 await p.locator('.an-list--index').getByRole('button',{name:/Sunken Gate/}).click()
 await click(/Open dossier/)
 await click(/View mission briefing/i)
 await click(/^Location dossier$/)
 await click(/Back Survey map/)
 await p.getByRole('region',{name:'Survey map of the Forest Basin'}).waitFor()
 await click(/^Global atlas$/)
 await click(/^Home$/)
 await click(/Start Expedition/)
 await p.locator('.forest-canvas').waitFor()
 await p.waitForFunction(key=>localStorage.getItem(key)!==null,SAVE_KEY)
 const fresh=JSON.parse(await read())
 assert.equal(fresh.version,5)
 assert.equal(fresh.player.xp,0)
 console.log('PASS fresh Home, profile, settings, Evidence, Atlas, survey, briefing and return')
 await p.goto(url+'tideline-notices.txt')
 const raw=JSON.stringify({...fresh,version:4},null,2)
 await p.evaluate(([key,raw])=>localStorage.setItem(key,raw),[SAVE_KEY,raw])
 await p.addInitScript(key=>{
   const set=Storage.prototype.setItem
   Storage.prototype.setItem=function(k,v){
     if(k===key)throw new DOMException('full','QuotaExceededError')
     return set.call(this,k,v)
   }
 },SAVE_KEY)
 await p.goto(url)
 assert.equal(await download('Export original save'),raw)
 const other=await p.context().newPage()
 const old=process.env.TIDELINE_V4_URL
 if(old){
   assert.equal(new URL(old).hostname,'127.0.0.1')
   await other.route(url+'**',async r=>{
     const target=new URL(r.request().url())
     if(target.pathname.includes('forgotten-valley'))return r.abort()
     target.host=new URL(old).host
     await r.fulfill({response:await r.fetch({url:target.href})})
   })
   await other.goto(url)
   await other.waitForFunction(([key,raw])=>localStorage.getItem(key)!==raw,[SAVE_KEY,raw])
   assert.equal(JSON.parse(await read()).version,4)
   assert.equal(await download('Export original save'),raw)
 }
 await other.goto(url+'tideline-notices.txt')
 const broken='{bad\ud800'
 await other.evaluate(([key,value])=>localStorage.setItem(key,value),[SAVE_KEY,broken])
 await click('Retry loading save')
 assert.equal(await download('Export original save'),raw)
 assert.equal(JSON.parse(await download('Export stored save')),broken)
 assert.equal(await read(),broken)
 assert.deepEqual(errors,[])
 console.log('PASS failed migration export survives replacement and retry, damaged code units recovered',old?'with v4 owner':'')
} catch(e){
 console.log((await p.locator('body').innerText()).slice(0,650),errors)
 throw e
} finally{await b.close()}
