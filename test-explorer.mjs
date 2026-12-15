import assert from 'node:assert/strict'
import * as T from 'three'
import { onceWithin, validateExplorer } from './src/game/player/ExplorerAsset.ts'

function sample() {
  const scene = new T.Group()
  const hips = new T.Bone()
  hips.name = 'mixamorigHips'
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([0,0,0,1,0,0,0,1.8,0],3))
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(new Uint16Array(12),4))
  g.setAttribute('skinWeight', new T.Float32BufferAttribute([1,0,0,0,1,0,0,0,1,0,0,0],4))
  const mesh = new T.SkinnedMesh(g, new T.MeshStandardMaterial())
  mesh.add(hips)
  mesh.bind(new T.Skeleton([hips]))
  scene.add(mesh)
  const animations = ['Idle','Walk','Run'].map(name => new T.AnimationClip(name,1,[
    new T.QuaternionKeyframeTrack('mixamorigHips.quaternion',[0,1],[0,0,0,1,0,0,0,1])
  ]))
  return {scene, animations, mesh}
}
const rig = sample()
assert.equal(validateExplorer(rig),rig)
for (const change of [
  r => r.animations.pop(),
  r => r.mesh.visible = false,
  r => r.mesh.material.opacity = 0,
  r => r.mesh.scale.setScalar(100),
  r => r.mesh.skeleton.bones.length = 0,
  r => r.mesh.geometry.attributes.skinWeight.setX(1,0),
  r => r.mesh.geometry.attributes.skinIndex.setX(1,3),
  r => r.animations[0].tracks[0].name = 'mixamorigHips.invalid',
]) {
  const bad = sample()
  change(bad)
  assert.throws(() => validateExplorer(bad), /explorer/)
}
for (const mode of ['ok','error','timeout']) {
  let calls = 0
  const get = onceWithin(async () => {
    calls++
    if (mode === 'error') throw Error('missing')
    if (mode === 'timeout') return new Promise(()=>{})
    return rig
  },10)
  const first = get()
  assert.equal(get(), first)
  if (mode === 'ok') assert.equal(await first,rig)
  else await assert.rejects(first, /missing|timed out/)
  assert.equal(get(), first)
  assert.equal(calls,1)
}
console.log('PASS synthetic skin, clip compatibility, cached success, rejection and timeout')

const { PerformanceMonitor } = await import('./src/game/settings/PerformanceSettings.ts')
const monitor = new PerformanceMonitor()
for (const ms of [NaN,0,-1,Infinity]) monitor.recordFrame(ms)
assert.equal(monitor.getMetrics().fps,0)
for (let i=0;i<19;i++) monitor.recordFrame(10)
monitor.recordFrame(810)
assert.deepEqual(monitor.getMetrics(22,500),{
  fps:20, onePercentLowFps:1, frameTimeMs:50, p95FrameTimeMs:10, drawCalls:22, triangles:500
})
console.log('PASS empty samples, long frames and percentile boundary')
