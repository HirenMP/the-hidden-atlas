import { DevelopmentExplorer } from './DevelopmentExplorer'
import { onceWithin, validateExplorer } from './ExplorerAsset'
import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import {
  loadGLTFWithAnimations,
  loadGLTFWithDecoders,
} from '../engine/AssetManager.ts'
import { ExplorerAnimationController } from './AnimationController.ts'

export interface PlayerMotionSnapshot {
  horizontalSpeed: number
  verticalVelocity: number
  grounded: boolean
  isSprinting: boolean
  isInspecting: boolean
  isInteracting: boolean
  turnDeltaRad: number
  slopeAngleRad: number
  facingYaw: number
  interactPulseId: number
}

interface PlayerModelProps {
  motionRef: RefObject<PlayerMotionSnapshot>
  lanternIntensity?: number
  onReady?: () => void
}

const EXPLORER_URL = '/assets/models/explorer_base.glb'
const BACKPACK_URL = '/assets/models/camp/backpack.glb'
const LANTERN_URL = '/assets/models/props/wooden_lantern_01/wooden_lantern_01_1k.gltf'

const loadRig = onceWithin(() => loadGLTFWithAnimations(EXPLORER_URL).then(validateExplorer), 15000)
const loadPack = onceWithin(() => loadGLTFWithDecoders(BACKPACK_URL), 7000)
const loadLantern = onceWithin(() => loadGLTFWithDecoders(LANTERN_URL), 7000)
let warned = false

function findBone(root: THREE.Object3D, shortName: string): THREE.Object3D | null {
  const target = `mixamorig${shortName}`.toLowerCase()
  let found: THREE.Object3D | null = null
  root.traverse((obj) => {
    // Equipment offsets are authored for centimetre-scale bones only.
    if (!found && obj.name.replace(/:/g, '').toLowerCase() === target && Math.abs(obj.getWorldScale(new THREE.Vector3()).y - 0.01) < 0.001) {
      found = obj
    }
  })
  return found
}

function fitAttachmentToWorldMeters(
  obj: THREE.Object3D,
  desiredHeightMeters: number,
  parentBoneWorldScale = 0.01
): void {
  obj.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(obj)
  const size = new THREE.Vector3()
  box.getSize(size)
  const maxDim = Math.max(size.x, size.y, size.z, 0.001)
  const scaleFactor = desiredHeightMeters / (maxDim * parentBoneWorldScale)
  obj.scale.multiplyScalar(scaleFactor)
}

export function PlayerModel({
  motionRef,
  lanternIntensity = 1.6,
  onReady,
}: PlayerModelProps) {
  const proxyRef = useRef<THREE.Group>(null)
  const containerRef = useRef<THREE.Group>(null)
  const animControllerRef = useRef<ExplorerAnimationController | null>(null)
  const lanternLightRef = useRef<THREE.PointLight | null>(null)
  const backpackRef = useRef<THREE.Object3D | null>(null)
  const lanternHolderRef = useRef<THREE.Group | null>(null)
  const amuletMatRef = useRef<THREE.MeshStandardMaterial | null>(null)
  const lastInteractIdRef = useRef(0)
  const lanternIntensityRef = useRef(lanternIntensity)
  const onReadyRef = useRef(onReady)

  useEffect(() => {
    lanternIntensityRef.current = lanternIntensity
    onReadyRef.current = onReady
  }, [lanternIntensity, onReady])

  useEffect(() => {
    let cancelled = false
    const container = containerRef.current
    if (!container) return

    let activeModel: THREE.Object3D | null = null
    let controller: ExplorerAnimationController | null = null

    const proxy = proxyRef.current
    if (proxy) proxy.visible = true
    onReadyRef.current?.()
    const owned = new Set<{dispose: () => void}>()
    const ownMesh = (mesh: THREE.Mesh) => {
      owned.add(mesh.geometry)
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) owned.add(m)
    }
    Promise.all([
      loadRig(),
      loadPack().catch(() => null),
      loadLantern().catch(() => null),
    ])
      .then(([explorerAsset, backpackAsset, lanternAsset]) => {
        if (cancelled || !containerRef.current) return

        const clonedRoot = cloneSkinned(explorerAsset.scene)
        clonedRoot.name = 'TidelineExplorerRig'

        // Recolor tactical base material into moss-woodland explorer attire
        clonedRoot.traverse((child) => {
          const mesh = child as THREE.Mesh
          if (!mesh.isMesh) return
          if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) owned.add((mesh as THREE.SkinnedMesh).skeleton)
          mesh.castShadow = true
          mesh.receiveShadow = true
          mesh.frustumCulled = false

          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
          const clonedMats = mats.map((mat) => {
            if (!mat) return mat
            const clonedMat = mat.clone()
            if (clonedMat instanceof THREE.MeshStandardMaterial) {
              if (clonedMat.name.toLowerCase().includes('visor')) {
                clonedMat.color.set('#1a2826')
                clonedMat.roughness = 0.42
                clonedMat.metalness = 0.3
                clonedMat.emissive.set('#0e3133')
                clonedMat.emissiveIntensity = 0.25
              } else {
                clonedMat.color.set('#5c7356')
                clonedMat.roughness = Math.max(clonedMat.roughness, 0.72)
                clonedMat.metalness = Math.min(clonedMat.metalness, 0.18)
              }
            }
            owned.add(clonedMat)
            return clonedMat
          })
          mesh.material = Array.isArray(mesh.material) ? clonedMats : clonedMats[0]
        })

        // Explorer backpack anchored on upper torso spine
        const spine2 = findBone(clonedRoot, 'Spine2')
        if (spine2) {
          if (backpackAsset) {
            const pack = backpackAsset.clone(true)
            pack.traverse((n: THREE.Object3D) => {
              const m = n as THREE.Mesh
              if (m.isMesh) {
                m.castShadow = true
                m.receiveShadow = true
              }
            })
            fitAttachmentToWorldMeters(pack, 0.48, 0.01)
            // Soldier Mixamo bone local -Z faces back, +Z faces chest
            pack.position.set(0, -3, -15)
            pack.rotation.set(0.06, Math.PI, 0)
            backpackRef.current = pack
            spine2.add(pack)
          }

          // Glowing Aquifer Crystal chest amulet
          const amuletMat = new THREE.MeshStandardMaterial({
            color: '#4de8ff',
            emissive: '#22d3ee',
            emissiveIntensity: 1.4,
            roughness: 0.22,
            metalness: 0.35,
          })
          amuletMatRef.current = amuletMat
          const amuletGroup = new THREE.Group()
          const rim = new THREE.Mesh(
            new THREE.TorusGeometry(3.1, 0.75, 8, 18),
            new THREE.MeshStandardMaterial({
              color: '#8f7443',
              roughness: 0.5,
              metalness: 0.6,
            })
          )
          ownMesh(rim)
          const crystal = new THREE.Mesh(
            new THREE.OctahedronGeometry(2.3, 0),
            amuletMat
          )
          ownMesh(crystal)
          crystal.scale.set(0.85, 1.3, 0.65)
          amuletGroup.add(rim, crystal)
          amuletGroup.position.set(0, 4.5, 13)
          spine2.add(amuletGroup)
        }

        // Utility belt & satchel buckle on hips
        const hips = findBone(clonedRoot, 'Hips')
        if (hips) {
          const belt = new THREE.Mesh(
            new THREE.CylinderGeometry(14.5, 14.8, 4.6, 16),
            new THREE.MeshStandardMaterial({
              color: '#3e2c1d',
              roughness: 0.85,
              metalness: 0.08,
            })
          )
          ownMesh(belt)
          belt.position.set(0, 1.5, 0)
          hips.add(belt)
        }

        // Field wooden lantern carried from right hand
        const rightHand = findBone(clonedRoot, 'RightHand')
        if (rightHand) {
          const lanternHolder = new THREE.Group()
          lanternHolder.position.set(2, 9, 4)
          // Hang lantern upright relative to relaxed right arm orientation
          lanternHolder.rotation.set(0.15, 0, Math.PI)

          if (lanternAsset) {
            const lantern = lanternAsset.clone(true)
            lantern.traverse((n: THREE.Object3D) => {
              const m = n as THREE.Mesh
              if (m.isMesh) {
                m.castShadow = false
                if (
                  m.material instanceof THREE.MeshStandardMaterial &&
                  m.material.name.includes('glass')
                ) {
                  const glowGlass = m.material.clone()
                  glowGlass.color.set('#ffd89a')
                  glowGlass.emissive.set('#ff9b3d')
                  glowGlass.emissiveIntensity = 1.8
                  owned.add(glowGlass)
                  m.material = glowGlass
                }
              }
            })
            fitAttachmentToWorldMeters(lantern, 0.28, 0.01)
            lantern.position.set(0, -18, 0)
            lanternHolder.add(lantern)
          }

          const flameCore = new THREE.Mesh(
            new THREE.SphereGeometry(2.6, 8, 8),
            new THREE.MeshBasicMaterial({ color: '#ffcb77' })
          )
          ownMesh(flameCore)
          flameCore.position.set(0, -11, 0)
          lanternHolder.add(flameCore)

          const pLight = new THREE.PointLight('#ffaa52', lanternIntensityRef.current, 13, 1.75)
          pLight.position.set(0, -11, 0)
          lanternLightRef.current = pLight
          lanternHolder.add(pLight)

          lanternHolderRef.current = lanternHolder
          rightHand.add(lanternHolder)
        }


        controller = new ExplorerAnimationController(
          clonedRoot,
          explorerAsset.animations
        )
        animControllerRef.current = controller
        container.add(clonedRoot)
        activeModel = clonedRoot
        if (proxy) proxy.visible = false
      })
      .catch((err) => {
        if (!cancelled && !warned) {
          warned = true
          console.warn('[PlayerModel] Using procedural development proxy', err)
        }
      })

    return () => {
      cancelled = true
      animControllerRef.current = null
      controller?.dispose()
      for (const item of owned) item.dispose()
      if (activeModel && activeModel.parent === container) {
        container.remove(activeModel)
      }
      lanternLightRef.current = null
      backpackRef.current = null
      lanternHolderRef.current = null
      amuletMatRef.current = null
    }
  }, [])

  useFrame(({ clock }, delta) => {
    const controller = animControllerRef.current
    const snap = motionRef.current
    if (!controller || !snap) return

    if (snap.interactPulseId !== lastInteractIdRef.current) {
      lastInteractIdRef.current = snap.interactPulseId
      controller.triggerInteract()
    }

    controller.update(delta, {
      horizontalSpeed: snap.horizontalSpeed,
      verticalVelocity: snap.verticalVelocity,
      grounded: snap.grounded,
      isSprinting: snap.isSprinting,
      isInspecting: snap.isInspecting,
      isInteracting: snap.isInteracting,
      turnDeltaRad: snap.turnDeltaRad,
      slopeAngleRad: snap.slopeAngleRad,
    })

    const t = clock.getElapsedTime()
    if (backpackRef.current) {
      const speedRatio = Math.min(1, snap.horizontalSpeed / 7.8)
      const bobY = snap.grounded ? Math.sin(t * (snap.isSprinting ? 14.0 : 9.2)) * speedRatio * 0.75 : 0
      const airOffset = snap.grounded ? 0 : THREE.MathUtils.clamp(-snap.verticalVelocity * 0.25, -1.2, 1.4)
      backpackRef.current.position.y = -3 + bobY + airOffset
      backpackRef.current.rotation.z = THREE.MathUtils.clamp(snap.turnDeltaRad * 0.14, -0.14, 0.14)
    }
    if (lanternHolderRef.current) {
      const speedRatio = Math.min(1, snap.horizontalSpeed / 7.8)
      const swing = Math.sin(t * (snap.isSprinting ? 11.5 : 6.5)) * (0.04 + speedRatio * 0.14)
      lanternHolderRef.current.rotation.x = 0.15 + swing
    }
    if (lanternLightRef.current) {
      const flicker =
        0.92 + Math.sin(t * 7.3) * 0.05 + Math.sin(t * 17.1) * 0.03
      lanternLightRef.current.intensity = lanternIntensityRef.current * flicker
    }
    if (amuletMatRef.current) {
      amuletMatRef.current.emissiveIntensity =
        1.15 + Math.sin(t * 2.4) * 0.25 + (snap.isInspecting ? 0.85 : 0)
    }
  })

  return <group ref={containerRef} name="PlayerModelRoot">
    <group ref={proxyRef}><DevelopmentExplorer motion={motionRef} /></group>
  </group>
}
