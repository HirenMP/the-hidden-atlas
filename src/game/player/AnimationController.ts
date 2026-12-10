import * as THREE from 'three'

export type PlayerAnimationState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'sprint'
  | 'jump'
  | 'fall'
  | 'land'
  | 'interact'
  | 'inspect'

export interface AnimationUpdateInput {
  horizontalSpeed: number
  verticalVelocity: number
  grounded: boolean
  isSprinting: boolean
  isInspecting: boolean
  isInteracting: boolean
  turnDeltaRad: number
  slopeAngleRad: number
}

const WALK_REFERENCE_SPEED = 2.45
const RUN_REFERENCE_SPEED = 5.95
const CROSSFADE_LOCOMOTION_SEC = 0.16
const CROSSFADE_AIR_SEC = 0.1

function normalizeTrackBone(trackName: string): { boneKey: string; prop: string } {
  const dotIdx = trackName.lastIndexOf('.')
  const rawBone = dotIdx >= 0 ? trackName.slice(0, dotIdx) : trackName
  const prop = dotIdx >= 0 ? trackName.slice(dotIdx + 1) : ''
  const boneKey = rawBone.replace(/:/g, '').toLowerCase()
  return { boneKey, prop }
}

function buildOverlayClipFromIdle(
  name: string,
  idleClip: THREE.AnimationClip,
  duration: number,
  keyframeTimes: number[],
  boneDeltaBuilder: (
    boneKey: string,
    frameIndex: number
  ) => { euler?: [number, number, number]; hipOffsetCm?: [number, number, number] } | null
): THREE.AnimationClip {
  const tracks: THREE.KeyframeTrack[] = []
  const deltaQuat = new THREE.Quaternion()
  const baseQuat = new THREE.Quaternion()
  const eulerTmp = new THREE.Euler()

  for (const track of idleClip.tracks) {
    const { boneKey, prop } = normalizeTrackBone(track.name)
    if (prop === 'quaternion' && track.values.length >= 4) {
      baseQuat.set(
        track.values[0],
        track.values[1],
        track.values[2],
        track.values[3]
      )
      const values = new Float32Array(keyframeTimes.length * 4)
      for (let f = 0; f < keyframeTimes.length; f++) {
        const mod = boneDeltaBuilder(boneKey, f)
        const outQuat = baseQuat.clone()
        if (mod?.euler) {
          eulerTmp.set(mod.euler[0], mod.euler[1], mod.euler[2], 'XYZ')
          deltaQuat.setFromEuler(eulerTmp)
          outQuat.multiply(deltaQuat)
        }
        values[f * 4] = outQuat.x
        values[f * 4 + 1] = outQuat.y
        values[f * 4 + 2] = outQuat.z
        values[f * 4 + 3] = outQuat.w
      }
      tracks.push(new THREE.QuaternionKeyframeTrack(track.name, keyframeTimes, values))
    } else if (prop === 'position' && track.values.length >= 3) {
      const bx = track.values[0]
      const by = track.values[1]
      const bz = track.values[2]
      const values = new Float32Array(keyframeTimes.length * 3)
      for (let f = 0; f < keyframeTimes.length; f++) {
        const mod = boneDeltaBuilder(boneKey, f)
        const ox = mod?.hipOffsetCm?.[0] ?? 0
        const oy = mod?.hipOffsetCm?.[1] ?? 0
        const oz = mod?.hipOffsetCm?.[2] ?? 0
        values[f * 3] = bx + ox
        values[f * 3 + 1] = by + oy
        values[f * 3 + 2] = bz + oz
      }
      tracks.push(new THREE.VectorKeyframeTrack(track.name, keyframeTimes, values))
    }
  }

  return new THREE.AnimationClip(name, duration, tracks)
}

export class ExplorerAnimationController {
  readonly mixer: THREE.AnimationMixer
  private readonly actions = new Map<PlayerAnimationState, THREE.AnimationAction>()
  private readonly root: THREE.Object3D
  private hipsNode: THREE.Object3D | null = null
  private spineNode: THREE.Object3D | null = null
  private headNode: THREE.Object3D | null = null
  private rightArmNode: THREE.Object3D | null = null
  private activeState: PlayerAnimationState = 'idle'
  private landCooldown = 0
  private interactCooldown = 0
  private wasGrounded = true
  private smoothBank = 0
  private smoothSlopePitch = 0
  private breathClock = 0
  private readonly tmpQuat = new THREE.Quaternion()
  private readonly tmpEuler = new THREE.Euler()

  constructor(root: THREE.Object3D, sourceClips: THREE.AnimationClip[]) {
    this.root = root
    this.mixer = new THREE.AnimationMixer(root)

    root.traverse((obj) => {
      const key = obj.name.replace(/:/g, '').toLowerCase()
      if (key === 'mixamorighips') this.hipsNode = obj
      else if (key === 'mixamorigspine1') this.spineNode = obj
      else if (key === 'mixamorighead') this.headNode = obj
      else if (key === 'mixamorigrightarm') this.rightArmNode = obj
    })

    const clipByLower = new Map<string, THREE.AnimationClip>()
    for (const clip of sourceClips) {
      clipByLower.set(clip.name.toLowerCase(), clip)
    }

    const idleClip = clipByLower.get('idle') ?? sourceClips[0]
    const walkClip = clipByLower.get('walk') ?? idleClip
    const runClip = clipByLower.get('run') ?? walkClip

    const registerAction = (
      state: PlayerAnimationState,
      clip: THREE.AnimationClip,
      loopOnce = false
    ) => {
      const action = this.mixer.clipAction(clip)
      if (loopOnce) {
        action.setLoop(THREE.LoopOnce, 1)
        action.clampWhenFinished = true
      } else {
        action.setLoop(THREE.LoopRepeat, Infinity)
      }
      this.actions.set(state, action)
    }

    registerAction('idle', idleClip)
    registerAction('walk', walkClip)
    registerAction('run', runClip)
    registerAction('sprint', runClip)

    // Synthesize airborne, landing, interact, and inspection poses from Idle keyframes
    const jumpClip = buildOverlayClipFromIdle('Jump', idleClip, 0.45, [0, 0.16, 0.45], (b, f) => {
      const t = f === 0 ? 0.35 : 1.0
      if (b === 'mixamorighips') return { hipOffsetCm: [0, 0, 5 * t] }
      if (b === 'mixamorigleftupleg') return { euler: [-0.42 * t, 0, 0.08 * t] }
      if (b === 'mixamorigleftleg') return { euler: [0.68 * t, 0, 0] }
      if (b === 'mixamorigrightupleg') return { euler: [-0.18 * t, 0, -0.06 * t] }
      if (b === 'mixamorigrightleg') return { euler: [0.35 * t, 0, 0] }
      if (b === 'mixamorigleftarm') return { euler: [0, 0, -0.35 * t] }
      if (b === 'mixamorigspine1') return { euler: [0.12 * t, 0, 0] }
      return null
    })

    const fallClip = buildOverlayClipFromIdle('Fall', idleClip, 0.5, [0, 0.25, 0.5], (b, f) => {
      const sway = f === 1 ? 0.06 : -0.04
      if (b === 'mixamorigleftupleg') return { euler: [-0.28 + sway, 0, 0.1] }
      if (b === 'mixamorigleftleg') return { euler: [0.55, 0, 0] }
      if (b === 'mixamorigrightupleg') return { euler: [-0.22 - sway, 0, -0.1] }
      if (b === 'mixamorigrightleg') return { euler: [0.48, 0, 0] }
      if (b === 'mixamorigleftarm') return { euler: [-0.15, 0, -0.45 - sway] }
      if (b === 'mixamorigrightarm') return { euler: [-0.2, 0, 0.28 + sway] }
      return null
    })

    const landClip = buildOverlayClipFromIdle('Land', idleClip, 0.24, [0, 0.09, 0.24], (b, f) => {
      const k = f === 1 ? 1.0 : 0.18
      if (b === 'mixamorighips') return { hipOffsetCm: [0, 0, -14 * k] }
      if (b === 'mixamorigspine1') return { euler: [0.22 * k, 0, 0] }
      if (b === 'mixamorigleftupleg' || b === 'mixamorigrightupleg') {
        return { euler: [-0.45 * k, 0, 0] }
      }
      if (b === 'mixamorigleftleg' || b === 'mixamorigrightleg') {
        return { euler: [0.78 * k, 0, 0] }
      }
      return null
    })

    const inspectClip = buildOverlayClipFromIdle('Inspect', idleClip, 1.2, [0, 0.6, 1.2], (b, f) => {
      const p = f === 1 ? 1.0 : 0.72
      if (b === 'mixamorigspine1') return { euler: [0.08 * p, 0.08 * p, 0] }
      if (b === 'mixamorighead') return { euler: [-0.12 * p, -0.12 * p, 0] }
      if (b === 'mixamorigrightarm') return { euler: [-0.62 * p, 0.12 * p, 0.15] }
      if (b === 'mixamorigrightforearm') return { euler: [-0.45 * p, 0, 0] }
      return null
    })

    const interactClip = buildOverlayClipFromIdle('Interact', idleClip, 0.55, [0, 0.26, 0.55], (b, f) => {
      const p = f === 1 ? 1.0 : 0.12
      if (b === 'mixamorigspine1') return { euler: [0.28 * p, 0.1 * p, 0] }
      if (b === 'mixamorigrightarm') return { euler: [-0.85 * p, 0.2 * p, 0.1] }
      if (b === 'mixamorigrightforearm') return { euler: [-0.4 * p, 0, 0] }
      return null
    })

    registerAction('jump', jumpClip, true)
    registerAction('fall', fallClip)
    registerAction('land', landClip, true)
    registerAction('inspect', inspectClip)
    registerAction('interact', interactClip, true)

    const initial = this.actions.get('idle')
    initial?.reset().play()
  }

  get currentState(): PlayerAnimationState {
    return this.activeState
  }

  triggerInteract(): void {
    this.interactCooldown = 0.52
    this.transitionTo('interact', 0.1)
  }

  private transitionTo(next: PlayerAnimationState, fadeSec = CROSSFADE_LOCOMOTION_SEC): void {
    if (next === this.activeState) return
    const currentAction = this.actions.get(this.activeState)
    const nextAction = this.actions.get(next)
    if (!nextAction) return

    nextAction.enabled = true
    nextAction.reset()
    nextAction.setEffectiveWeight(1)
    nextAction.play()

    if (currentAction && currentAction !== nextAction) {
      currentAction.crossFadeTo(nextAction, fadeSec, false)
    }
    this.activeState = next
  }

  update(delta: number, input: AnimationUpdateInput): void {
    const dt = Math.min(delta, 0.05)
    if (this.landCooldown > 0) this.landCooldown = Math.max(0, this.landCooldown - dt)
    if (this.interactCooldown > 0) this.interactCooldown = Math.max(0, this.interactCooldown - dt)

    // Detect landing impulse
    if (!this.wasGrounded && input.grounded && input.verticalVelocity < -2.4) {
      this.landCooldown = 0.2
    }
    this.wasGrounded = input.grounded

    let targetState: PlayerAnimationState = 'idle'
    if (!input.grounded) {
      targetState = input.verticalVelocity > 0.75 ? 'jump' : 'fall'
    } else if (this.interactCooldown > 0 || input.isInteracting) {
      targetState = 'interact'
    } else if (this.landCooldown > 0 && input.horizontalSpeed < 2.5) {
      targetState = 'land'
    } else if (input.horizontalSpeed > 0.32) {
      if (input.isSprinting && input.horizontalSpeed > 5.0) targetState = 'sprint'
      else if (input.horizontalSpeed > 4.2) targetState = 'run'
      else targetState = 'walk'
    } else if (input.isInspecting) {
      targetState = 'inspect'
    }

    const fade = !input.grounded || targetState === 'land' ? CROSSFADE_AIR_SEC : CROSSFADE_LOCOMOTION_SEC
    this.transitionTo(targetState, fade)

    const activeAction = this.actions.get(this.activeState)
    if (activeAction) {
      if (this.activeState === 'walk') {
        activeAction.timeScale = THREE.MathUtils.clamp(
          input.horizontalSpeed / WALK_REFERENCE_SPEED,
          0.55,
          1.45
        )
      } else if (this.activeState === 'run' || this.activeState === 'sprint') {
        activeAction.timeScale = THREE.MathUtils.clamp(
          input.horizontalSpeed / RUN_REFERENCE_SPEED,
          0.68,
          1.52
        )
      } else {
        activeAction.timeScale = 1.0
      }
    }

    this.mixer.update(dt)
    this.breathClock += dt

    // Additive organic turn banking, slope lean, breathing & slope foot-grounding hip sink
    const targetBank = THREE.MathUtils.clamp(input.turnDeltaRad * 0.42, -0.18, 0.18)
    this.smoothBank = THREE.MathUtils.lerp(this.smoothBank, targetBank, Math.min(1, dt * 10))
    const targetPitch = THREE.MathUtils.clamp(input.slopeAngleRad * 0.28, -0.16, 0.16)
    this.smoothSlopePitch = THREE.MathUtils.lerp(
      this.smoothSlopePitch,
      targetPitch,
      Math.min(1, dt * 8)
    )

    // Keep explorer boots grounded cleanly into slanted terrain via slight hip sink (Character Z = world Y)
    if (this.hipsNode && input.grounded) {
      const slopeSinkCm = Math.min(9.0, Math.abs(input.slopeAngleRad) * 14.0)
      this.hipsNode.position.z -= slopeSinkCm
    }

    if (this.spineNode) {
      const breathPitch =
        this.activeState === 'idle' ? Math.sin(this.breathClock * 2.1) * 0.018 : 0
      this.tmpEuler.set(this.smoothSlopePitch + breathPitch, 0, -this.smoothBank, 'XYZ')
      this.tmpQuat.setFromEuler(this.tmpEuler)
      this.spineNode.quaternion.multiply(this.tmpQuat)
    }
    if (this.headNode && Math.abs(this.smoothBank) > 0.002) {
      this.tmpEuler.set(-this.smoothSlopePitch * 0.5, this.smoothBank * 0.45, 0, 'XYZ')
      this.tmpQuat.setFromEuler(this.tmpEuler)
      this.headNode.quaternion.multiply(this.tmpQuat)
    }
    // Keep lantern arm gently poised forward while holding light
    if (this.rightArmNode && input.grounded && !input.isInspecting && this.activeState === 'idle') {
      const idleSway = Math.sin(this.breathClock * 1.4) * 0.025
      this.tmpEuler.set(-0.2 + idleSway, 0, 0, 'XYZ')
      this.tmpQuat.setFromEuler(this.tmpEuler)
      this.rightArmNode.quaternion.multiply(this.tmpQuat)
    }

    void this.root
  }

  dispose(): void {
    this.mixer.stopAllAction()
    this.mixer.uncacheRoot(this.root)
  }
}
