import * as THREE from 'three'

type Rig = {scene: THREE.Group; animations: THREE.AnimationClip[]}

// One attempt per document, shared by the world, temples and Strict Mode remounts.
export function onceWithin<T>(load: () => Promise<T>, milliseconds: number) {
  let cached: Promise<T> | undefined
  return () => cached ??= new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Explorer load timed out')), milliseconds)
    Promise.resolve().then(load).then(resolve, reject).finally(() => clearTimeout(timer))
  })
}

export function validateExplorer(asset: Rig): Rig {
  const {scene, animations} = asset
  scene.updateMatrixWorld(true)
  const bones = new Set<string>()
  let visibleSkin = false
  scene.traverseVisible(node => {
    const mesh = node as THREE.SkinnedMesh
    if (!mesh.isSkinnedMesh) return
    const g = mesh.geometry
    const p = g.getAttribute('position')
    const weights = g.getAttribute('skinWeight')
    const indices = g.getAttribute('skinIndex')
    if (!p || p.count < 3 || weights?.itemSize !== 4 || indices?.itemSize !== 4 || weights.count !== p.count || indices?.count !== p.count ||
        !mesh.skeleton?.bones.length || !mesh.skeleton.bones.every(bone => bone?.isBone)) {
      throw new Error('Invalid explorer skin')
    }
    for (let i = 0; i < p.count; i++) {
      let sum = 0
      for (let j = 0; j < 4; j++) {
        const weight = weights.getComponent(i, j)
        const index = indices.getComponent(i, j)
        if (!Number.isInteger(index) || index < 0 || index >= mesh.skeleton.bones.length ||
            !Number.isFinite(weight) || weight < 0) throw new Error('Invalid explorer joint')
        sum += weight
      }
      if (Math.abs(1 - sum) > 0.02) throw new Error('Invalid explorer weights')
    }
    for (const bone of mesh.skeleton.bones) bones.add(bone.name.replace(/:/g,'').toLowerCase())
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    if (mats.some(m => m?.visible && m.opacity > 0)) visibleSkin = true
  })
  const box = new THREE.Box3().setFromObject(scene)
  const height = box.max.y - box.min.y
  if (!visibleSkin || !Number.isFinite(height) || height < 1.4 || height > 2.2 ||
      Math.abs(box.min.y) > 0.2 || !bones.has('mixamorighips')) throw new Error('Incompatible explorer rig or scale')
  for (const name of ['idle','walk','run']) {
    const clip = animations.find(c => c.name.toLowerCase() === name)
    if (!clip || !Number.isFinite(clip.duration) || clip.duration <= 0 || !clip.validate() ||
        !clip.tracks.length || !clip.tracks.every(track => {
          const [target, property, extra] = track.name.split('.')
          return !extra && bones.has(target.replace(/:/g, '').toLowerCase()) &&
            scene.getObjectByName(target)?.type === 'Bone' &&
            (property === 'quaternion' ? track.getValueSize() === 4 :
              (property === 'position' || property === 'scale') && track.getValueSize() === 3) &&
            track.values.every(Number.isFinite) && track.times.every(Number.isFinite)
        })) {
      throw new Error('Missing or incompatible explorer animation: ' + name)
    }
  }
  return asset
}
