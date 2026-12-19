import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { getTerrainHeight3D } from './src/game/engine/WorldCoords.ts'
import { SAVE_KEY, SAVE_VERSION } from './src/game/save/saveManager.ts'
const url=process.env.TIDELINE_DEV_URL
assert.equal(new URL(url).hostname,'127.0.0.1')
const browser=await chromium.launch({executablePath:process.env.TIDELINE_CHROMIUM??'/usr/bin/chromium',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
// Optional diagnostic for slow software rasterizers. Leaves physics, scene
// loading and compile intact, draws only the mannequin during world passes.
const isolated=process.env.TIDELINE_PROXY_ONLY==='1'
console.log(isolated?'PROXY DRAW ONLY':'FULL SCENE')
const cases={low:[-64,-28],medium:[60,-24],high:[-120,100],ultra:[160,40],cinematic:[0,-230]}
try{
for(const quality of process.argv.length>2?process.argv.slice(2):Object.keys(cases)){
 const p=await browser.newPage({viewport:{width:400,height:300}})
 p.setDefaultTimeout(100000)
 const errors=[]
 let requests=0
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(/Shader Error|VALIDATE_STATUS|WebGLProgram:|context lost/i.test(m.text()))errors.push(m.text().slice(0,400))})
 await p.route('**/explorer_base.glb',r=>{
   requests++
   return quality==='medium'?r.fulfill({body:'broken',contentType:'model/gltf-binary'}):r.fulfill({status:404,body:''})
 })
 await p.addInitScript(quality=>{
   localStorage.setItem('tideline_renderer_mode','3d')
   localStorage.setItem('tideline_graphics_prefs_v1',JSON.stringify({quality,autoDetectDone:true,showPerformanceMetrics:true}))
 },quality)
 await p.route('**/src/game/player/PlayerController.tsx*',async r=>{
   const res=await r.fetch(),code=await res.text()
   const anchor='useFrame((_, delta) => {'
   assert.ok(code.includes(anchor))
   await r.fulfill({response:res,body:code.replace(anchor,anchor+`
     if (${isolated} && !isUnderground && !_.gl.proxyOnly) {
       const render = _.gl.render.bind(_.gl)
       _.gl.proxyOnly = true
       _.gl.render = (scene,camera) => {
         const proxy = scene.getObjectByName('DevelopmentExplorerProxy')
         if (proxy) render(proxy,camera)
         else render(scene,camera)
       }
     }
     if(bodyRef.current) globalThis.q={body:bodyRef.current,scene:_.scene,gl:_.gl,camera:_.camera}
   `)})
 })
 try{
 await p.goto(url,{waitUntil:'domcontentloaded'})
 await p.getByRole('button', { name: /Start Expedition|Continue Adventure/ }).click()
 await p.waitForFunction(()=>window.q?.scene.getObjectByName('DevelopmentExplorerProxy')?.parent.visible)
 const skip=p.locator('.cinematic-skip-btn')
 if(await skip.isVisible()){await p.keyboard.press('Escape');console.log('cinematic skip',quality)}
 await p.locator('.world-loading-badge').waitFor({state:'hidden'})
 const observe=()=>p.evaluate(()=>{
   const {body,scene,gl,camera}=window.q
   const proxy=scene.getObjectByName('DevelopmentExplorerProxy')
   return {pos:body.translation(),camera:camera.position.toArray(),frame:gl.info.render.frame,
    visible:proxy?.parent.visible,shadows:gl.shadowMap.enabled,
    programs:gl.info.programs.length,triangles:gl.info.render.triangles}
 })
 await p.locator('.forest-3d-container .forest-canvas canvas').waitFor()
 const start=await observe()
 console.log(quality,'spawn',start)
 assert.equal(start.shadows,quality!=='low')
 assert.equal(start.visible,true)
 if(quality==='low'){
   await p.keyboard.down('w')
   await p.waitForFunction(pos=>{const b=window.q.body.translation();return Math.hypot(b.x-pos.x,b.z-pos.z)>0.3},start.pos)
   await p.keyboard.up('w')
   console.log('moved',await observe())
 }
 for(const [x,z] of quality==='low'?[cases.low,[-45,200]]:[cases[quality]]){
   const y=getTerrainHeight3D(x,z)+0.3
   const frame=await p.evaluate(pos=>{window.q.body.setTranslation(pos,true);return window.q.gl.info.render.frame},{x,y,z})
   await p.waitForFunction(frame=>window.q.gl.info.render.frame>=frame+6,frame)
   const sample=await observe()
   console.log(quality,'seed',sample)
   assert.ok(Math.hypot(sample.pos.x-x,sample.pos.z-z)<5)
   assert.ok(sample.visible && sample.programs>0)
 }
 if(quality==='low'){
   const x=-58.8,z=-110
   await p.evaluate(pos=>window.q.body.setTranslation(pos,true),{x,z,y:getTerrainHeight3D(x,z)+0.3})
   await p.getByRole('button',{name:/Investigate/i}).waitFor({timeout:30000})
   await p.keyboard.press('e')
   await p.getByRole('button',{name:/DESCEND & ALIGN CONDUITS/}).press('Enter',{timeout:30000})
   const gate=p.getByRole('region',{name:'The Sunken Water Gate',exact:true})
   await gate.locator('canvas').first().waitFor({timeout:40000})
   await gate.locator('.world-loading-badge').waitFor({state:'hidden'})
   console.log('Sunken Water Gate canvas mounted')
 }
 await p.waitForFunction(([key,version])=>JSON.parse(localStorage.getItem(key))?.version===version,[SAVE_KEY,SAVE_VERSION])
 assert.equal(requests,1)
 assert.deepEqual(errors,[])
 console.log('PASS',quality)
 }catch(e){console.log('FAIL',quality,e.message,errors,(await p.locator('body').innerText()).slice(0,300));process.exitCode=1}
 finally{await p.close()}
}
}finally{await browser.close()}
