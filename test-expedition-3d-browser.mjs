import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {SAVE_KEY,SAVE_VERSION} from './src/game/save/saveManager.ts'
import {createInitialAqueductSaveData} from './src/game/temple/aqueductTypes.ts'
const url=process.env.TIDELINE_DEV_URL ?? 'http://127.0.0.1:3381/'
assert.equal(new URL(url).hostname,'127.0.0.1')
const checkpoint={...createInitialAqueductSaveData(),entered:true,stage:'western_valves',checkpointId:'west_chamber',westValves:[1,0,0],hintLevel:1}
const save={
 version:5,timestamp:1,activeScreen:'aqueduct_temple',aqueductTemple:checkpoint,
 player:{x:1530,y:735,xp:300,level:2,stamina:100,relics:['Verdant Sluice Talisman']},
 quests:{activeQuestId:'quest_whispering_aqueduct',completedQuestIds:['site_sunken_gate'],
 states:{quest_sunken_gate:'completed',quest_whispering_aqueduct:'active'}},
 discoveredSiteIds:['site_sunken_gate','site_whispering_aqueduct'],unlockedLocationIds:[1,2]
}
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const p=await browser.newPage({viewport:{width:640,height:480}})
p.setDefaultTimeout(100000)
const errors=[]
p.on('pageerror',e=>errors.push(e.message))
const button=name=>p.getByRole('button',{name}).first()
const raw=()=>p.evaluate(k=>localStorage.getItem(k),SAVE_KEY)
try {
 await p.addInitScript(({save,key})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(save))
  localStorage.setItem('tideline_renderer_mode','3d')
  localStorage.setItem('tideline_graphics_prefs_v1',JSON.stringify({quality:'low',autoDetectDone:true}))
  localStorage.setItem('tideline_audio_prefs_v1',JSON.stringify({reducedMotion:true}))
 },{save,key:SAVE_KEY})
 await p.route('**/src/game/player/PlayerController.tsx*',async route=>{
  const response=await route.fetch()
  const source=await response.text()
  const anchor='useFrame((_, delta) => {'
  assert.ok(source.includes(anchor))
  await route.fulfill({response,body:source.replace(anchor,anchor+`
    if (isUnderground && bodyRef.current) {
      globalThis.ticks=(globalThis.ticks??0)+1
      globalThis.probe=()=>[globalThis.ticks, bodyRef.current.translation(), _.camera.position.toArray()]
    }`)})
 })
 await p.goto(url,{waitUntil:'domcontentloaded'})
 await button(/Continue Adventure/).waitFor()
 // Loading migrates the v5 fixture under the lock: only the version changes, byte for byte.
 assert.equal(await raw(),JSON.stringify({...save,version:SAVE_VERSION}))
 await button(/Continue Adventure/).click()
 await p.getByRole('region',{name:'The Whispering Aqueduct'}).waitFor()
 await p.waitForFunction(()=>globalThis.ticks>12)
 await p.locator('.world-loading-badge').waitFor({state:'hidden'})
 await p.keyboard.down('d')
 await p.waitForFunction(x=>Math.abs(globalThis.probe()[1].x-x)>.15,await p.evaluate(()=>globalThis.probe()[1].x))
 await p.keyboard.press('Escape')
 await button('Resume').waitFor()
 await p.waitForTimeout(1500)
 const pose=()=>p.evaluate(()=>globalThis.probe())
 const before=await pose()
 await p.keyboard.press('e')
 await p.waitForTimeout(1200)
 assert.deepEqual(await pose(),before)
 await p.keyboard.up('d')
 await button('Resume').click()
 await p.waitForFunction(n=>globalThis.ticks>n+4,before[0])
 const after=await pose()
 assert.ok(Math.hypot(after[1].x-before[1].x,after[1].z-before[1].z)<0.1)
 await button(/Pause expedition/).click()
 await button('Return to Home').click()
 await button(/Continue Adventure/).waitFor()
 const durable=JSON.parse(await raw())
 assert.equal(durable.activeScreen,'aqueduct_temple')
 assert.deepEqual(durable.aqueductTemple,checkpoint)
 await button(/Continue Adventure/).click()
 await p.getByRole('region',{name:'The Whispering Aqueduct'}).waitFor()
 await p.getByTitle('Return to Shadow Thicket').click()
 await p.getByRole('region',{name:'The Whispering Aqueduct'}).waitFor({state:'hidden'})
 await p.getByRole('button',{name:/Investigate/i}).waitFor()
 await p.keyboard.press('e')
 await button(/DESCEND & ALIGN CONDUITS/).press('Enter')
 await p.getByRole('region',{name:'The Whispering Aqueduct'}).waitFor()
 assert.deepEqual(JSON.parse(await raw()).aqueductTemple,checkpoint)
 assert.deepEqual(errors,[])
 console.log('PASS full Low Aqueduct, seeded checkpoint, movement, frozen frame ticks, body and camera, resume and Home')
} catch(e){console.error(errors,(await p.locator('body').innerText()).slice(-500));throw e}
finally{await browser.close()}
