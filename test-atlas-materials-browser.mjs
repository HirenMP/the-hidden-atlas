import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
const url=process.env.TIDELINE_DEV_URL
assert.equal(new URL(url).hostname,'127.0.0.1')
const b=await chromium.launch({executablePath:process.env.TIDELINE_CHROMIUM??'/usr/bin/chromium',
 args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage()
 await p.goto(url+'tideline-notices.txt')
 const result=await p.evaluate(async()=>{
   const T=await import('/node_modules/three/build/three.module.js')
   const {applyStoneWeathering,ensureProjectedUVs}=await import('/src/game/engine/stoneWeathering.ts')
   const renderer=new T.WebGLRenderer()
   renderer.setSize(64,64)
   const errors=[]
   renderer.debug.onShaderError=(gl,program,vs,fs)=>errors.push([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)])
   const scene=new T.Scene(), camera=new T.PerspectiveCamera(60,1,0.1,100)
   camera.position.z=4
   scene.add(new T.HemisphereLight(0xffffff,0x777777,2))
   const source=new T.BoxGeometry()
   source.deleteAttribute('uv')
   const g=ensureProjectedUVs(source)
   const m=applyStoneWeathering(new T.MeshStandardMaterial(),{waterlineY:0.1})
   const mesh=new T.Mesh(g,m)
   mesh.scale.set(0.4,1.5,1)
   const instances=new T.InstancedMesh(g,m,1)
   instances.setMatrixAt(0,new T.Matrix4().makeScale(0.5,0.3,0.2).setPosition(1,0,0))
   scene.add(mesh,instances)
   renderer.render(scene,camera)
   const pixels=new Uint8Array(64*64*4)
   const gl=renderer.getContext()
   gl.readPixels(0,0,64,64,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   return {errors,glError:gl.getError(),source:!!source.attributes.uv,cached:g===ensureProjectedUVs(source),
     preserved:g===ensureProjectedUVs(g),finite:Array.from(g.attributes.uv.array).every(Number.isFinite),
     lit:pixels.some((v,i)=>i%4!==3&&v>0),programs:renderer.info.programs.length}
 })
 assert.deepEqual(result,{errors:[],glError:0,source:false,cached:true,preserved:true,finite:true,lit:true,programs:2})
 console.log('PASS procedural UV cache and software rendering of ordinary and instanced stone')
}finally{await b.close()}
