import { memo, useEffect, useMemo, useRef } from 'react'
import type { RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  CapsuleCollider,
  RigidBody,
  useRapier,
} from '@react-three/rapier'
import type { RapierRigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import {
  detectGroundY,
  getSafeRecoveryPosition3D,
} from '../engine/PhysicsManager.ts'
import {
  clampInsideWorldBounds3D,
  getStreamWaterHeight3D,
  getTerrainHeight3D,
  PLAYABLE_HALF_EXTENT_3D,
  to3DCoords,
} from '../engine/WorldCoords.ts'
import { playFootstep, playJumpSound } from '../audioSynth.ts'
import { PlayerModel } from './PlayerModel.tsx'
import type { PlayerMotionSnapshot } from './PlayerModel.tsx'

export interface PlayerRuntimeState {
  position3D: THREE.Vector3
  facingYaw: number
  horizontalSpeed: number
  verticalVelocity: number
  grounded: boolean
  stamina: number
  isSprinting: boolean
  isInspecting: boolean
  inWater: boolean
  bodyHandle: number | null
}

export interface CameraControlState {
  yaw: number
  pitch: number
  distance: number
  highAngleView: boolean
}

interface PlayerControllerProps {
  initialPos2D: { x: number; y: number }
  initialPos3D?: { x: number; y: number; z: number }
  cameraControlRef: RefObject<CameraControlState>
  runtimeRef: RefObject<PlayerRuntimeState>
  virtualKeysRef?: RefObject<Record<string, boolean>>
  joystickVectorRef?: RefObject<{ x: number; y: number }>
  controlsLocked?: boolean
  isInspecting?: boolean
  isUnderground?: boolean
  undergroundBounds?: { halfWidth: number; minZ: number; maxZ: number }
  footstepType?: 'leaves' | 'stone' | 'mud' | 'water'
  lanternIntensity?: number
  onInteract?: () => void
  onTelemetryTick?: (data: {
    x3d: number
    y3d: number
    z3d: number
    facingYaw: number
    stamina: number
    speed: number
    grounded: boolean
  }) => void
}

const TEMPLE_BOUNDS = { halfWidth: 15, minZ: -34, maxZ: 22 }

const WALK_SPEED = 2.55
const JOG_SPEED = 4.75
const SPRINT_SPEED = 7.8
const ACCEL_GROUND = 15.0
const DECEL_GROUND = 13.0
const ACCEL_AIR = 4.8
const JUMP_VELOCITY = 6.2
const COYOTE_TIME_SEC = 0.13
const JUMP_BUFFER_SEC = 0.14
const MAX_CLIMB_SLOPE_RAD = 0.74 // ~42 deg
const TELEMETRY_INTERVAL_MS = 100

function normalizeAngleDelta(target: number, current: number): number {
  let diff = target - current
  while (diff > Math.PI) diff -= Math.PI * 2
  while (diff < -Math.PI) diff += Math.PI * 2
  return diff
}

export const PlayerController = memo(function PlayerController({
  initialPos2D,
  initialPos3D,
  cameraControlRef,
  runtimeRef,
  virtualKeysRef,
  joystickVectorRef,
  controlsLocked = false,
  isInspecting = false,
  isUnderground = false,
  undergroundBounds = TEMPLE_BOUNDS,
  footstepType = 'leaves',
  lanternIntensity = 1.6,
  onInteract,
  onTelemetryTick,
}: PlayerControllerProps) {
  const { world, rapier } = useRapier()
  const bodyRef = useRef<RapierRigidBody | null>(null)
  const facingGroupRef = useRef<THREE.Group | null>(null)

  const keysRef = useRef<Record<string, boolean>>({})
  const coyoteTimerRef = useRef(0)
  const jumpBufferRef = useRef(0)
  const staminaRef = useRef(100)
  const sprintingExhaustedRef = useRef(false)
  const footstepTimerRef = useRef(0)
  const facingYawRef = useRef(-1.15)
  const wasVirtualSpaceRef = useRef(false)
  const telemetryClockRef = useRef(0)

  const controlsLockedRef = useRef(controlsLocked)
  const isInspectingRef = useRef(isInspecting)
  const onInteractRef = useRef(onInteract)
  const onTelemetryTickRef = useRef(onTelemetryTick)

  useEffect(() => {
    controlsLockedRef.current = controlsLocked
    isInspectingRef.current = isInspecting
    onInteractRef.current = onInteract
    onTelemetryTickRef.current = onTelemetryTick
    if (controlsLocked) {
      keysRef.current = {}
      jumpBufferRef.current = 0
    }
  }, [controlsLocked, isInspecting, onInteract, onTelemetryTick])

  const initial3D = useMemo(() => {
    if (initialPos3D) {
      return { x: initialPos3D.x, y: initialPos3D.y, z: initialPos3D.z }
    }
    const mapped = to3DCoords(initialPos2D.x, initialPos2D.y)
    const clamped = clampInsideWorldBounds3D(mapped.x, mapped.z)
    const ground = getTerrainHeight3D(clamped.x, clamped.z)
    return { x: clamped.x, y: ground + 0.12, z: clamped.z }
    // Initial spawn position is fixed on mount; runtime teleport/save updates do not recreate RigidBody
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    runtimeRef.current.position3D.set(initial3D.x, initial3D.y, initial3D.z)
  }, [initial3D, runtimeRef])

  const motionSnapshotRef = useRef<PlayerMotionSnapshot>({
    horizontalSpeed: 0,
    verticalVelocity: 0,
    grounded: true,
    isSprinting: false,
    isInspecting: false,
    isInteracting: false,
    turnDeltaRad: 0,
    slopeAngleRad: 0,
    facingYaw: -1.15,
    interactPulseId: 0,
  })

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLElement && e.target.isContentEditable ||
        controlsLockedRef.current
      ) {
        return
      }
      keysRef.current[e.code] = true

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault()
        jumpBufferRef.current = JUMP_BUFFER_SEC
      }

      if (e.code === 'KeyE' && !e.repeat) {
        motionSnapshotRef.current.interactPulseId += 1
        onInteractRef.current?.()
      }

      // Emergency unstuck / ground snap hotkey
      if (e.code === 'KeyH' && !e.repeat && bodyRef.current) {
        if (isUnderground) {
          bodyRef.current.setTranslation({ x: 0, y: 0.85, z: 6.0 }, true)
          bodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true)
        } else {
          const pos = bodyRef.current.translation()
          const clamped = clampInsideWorldBounds3D(pos.x, pos.z)
          const gy = getTerrainHeight3D(clamped.x, clamped.z)
          bodyRef.current.setTranslation({ x: clamped.x, y: gy + 0.45, z: clamped.z }, true)
          bodyRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true)
        }
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false
    }

    const onBlur = () => {
      jumpBufferRef.current = 0
      if (virtualKeysRef) virtualKeysRef.current = {}
      if (joystickVectorRef) joystickVectorRef.current = { x: 0, y: 0 }
      keysRef.current = {}
    }

    const stopTravel = () => {
      const body = bodyRef.current
      if (body?.isValid()) body.setLinvel({ x: 0, y: body.linvel().y, z: 0 }, true)
    }
    window.addEventListener('atlas-pause', stopTravel)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('atlas-pause', stopTravel)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [isUnderground, virtualKeysRef, joystickVectorRef])

  useFrame((_, delta) => {
    const body = bodyRef.current
    if (!body) return
    const dt = Math.min(delta, 0.05)

    const pos = body.translation()
    const vel = body.linvel()

    // Safe boundary / fall-through guard
    if (isUnderground) {
      if (
        pos.y < -3.5 ||
        Math.abs(pos.x) > undergroundBounds.halfWidth ||
        pos.z < undergroundBounds.minZ ||
        pos.z > undergroundBounds.maxZ
      ) {
        body.setTranslation({ x: 0, y: 0.85, z: 6.0 }, true)
        body.setLinvel({ x: 0, y: 0, z: 0 }, true)
        pos.x = 0
        pos.y = 0.85
        pos.z = 6.0
      }
    } else {
      const recovery = getSafeRecoveryPosition3D(pos.x, pos.y, pos.z)
      if (recovery.needsRecovery) {
        body.setTranslation({ x: recovery.x, y: recovery.y, z: recovery.z }, true)
        body.setLinvel({ x: 0, y: 0, z: 0 }, true)
        pos.x = recovery.x
        pos.y = recovery.y
        pos.z = recovery.z
      }
    }

    // Read unified keyboard + virtual gamepad inputs
    const keys = keysRef.current
    const vKeys = virtualKeysRef?.current ?? {}
    const isDown = (code: string) => Boolean(keys[code] || vKeys[code])

    let rawForward = 0
    let rawRight = 0
    if (!controlsLockedRef.current) {
      if (isDown('KeyW') || isDown('ArrowUp')) rawForward += 1
      if (isDown('KeyS') || isDown('ArrowDown')) rawForward -= 1
      if (isDown('KeyD') || isDown('ArrowRight')) rawRight += 1
      if (isDown('KeyA') || isDown('ArrowLeft')) rawRight -= 1

      const joy = joystickVectorRef?.current
      if (joy && (Math.abs(joy.x) > 0.05 || Math.abs(joy.y) > 0.05)) {
        rawRight += joy.x
        rawForward -= joy.y
      }
    }

    const vSpace = Boolean(vKeys['Space'])
    if (vSpace && !wasVirtualSpaceRef.current) {
      jumpBufferRef.current = JUMP_BUFFER_SEC
    }
    wasVirtualSpaceRef.current = vSpace

    // Ground & slope probing via Rapier ball shape-cast
    const groundHit = detectGroundY(world, rapier, body.handle, pos.x, pos.y, pos.z, 0.45)
    const grounded = groundHit.grounded && vel.y < 3.6

    if (grounded) {
      coyoteTimerRef.current = COYOTE_TIME_SEC
    } else {
      coyoteTimerRef.current = Math.max(0, coyoteTimerRef.current - dt)
    }
    jumpBufferRef.current = Math.max(0, jumpBufferRef.current - dt)

    // Local terrain slope calculation (only when on outdoor terrain, not on elevated bridges/platforms)
    let slopeAngle = 0
    let gradX = 0
    let gradZ = 0
    let gradLen = 0
    const onElevatedStructure =
      !isUnderground && grounded && groundHit.groundY > getTerrainHeight3D(pos.x, pos.z) + 0.35
    if (!isUnderground && !onElevatedStructure) {
      const hL = getTerrainHeight3D(pos.x - 0.5, pos.z)
      const hR = getTerrainHeight3D(pos.x + 0.5, pos.z)
      const hD = getTerrainHeight3D(pos.x, pos.z - 0.5)
      const hU = getTerrainHeight3D(pos.x, pos.z + 0.5)
      gradX = hR - hL
      gradZ = hU - hD
      gradLen = Math.hypot(gradX, gradZ)
      slopeAngle = Math.atan(gradLen)
    }

    // Camera-relative horizontal direction
    const camYaw = cameraControlRef.current.yaw
    const forwardX = -Math.sin(camYaw)
    const forwardZ = -Math.cos(camYaw)
    const rightX = Math.cos(camYaw)
    const rightZ = -Math.sin(camYaw)

    let moveX = forwardX * rawForward + rightX * rawRight
    let moveZ = forwardZ * rawForward + rightZ * rawRight
    const inputLen = Math.hypot(moveX, moveZ)
    const inputMag = Math.min(1, inputLen)
    if (inputLen > 0.001) {
      moveX /= inputLen
      moveZ /= inputLen
    }

    // Block climbing impossible cliff ridges while preserving clean sideways slide
    if (grounded && slopeAngle > MAX_CLIMB_SLOPE_RAD && gradLen > 0.001 && inputLen > 0.01) {
      const uphillX = gradX / gradLen
      const uphillZ = gradZ / gradLen
      const intoSlope = moveX * uphillX + moveZ * uphillZ
      if (intoSlope > 0) {
        moveX -= uphillX * intoSlope
        moveZ -= uphillZ * intoSlope
      }
    }

    // Stamina & sprint state
    const shiftHeld = isDown('ShiftLeft') || isDown('ShiftRight')
    const walkToggled = isDown('KeyC')
    if (staminaRef.current >= 22) sprintingExhaustedRef.current = false
    const wantsSprint =
      shiftHeld &&
      inputMag > 0.25 &&
      !walkToggled &&
      !sprintingExhaustedRef.current &&
      staminaRef.current > 1

    if (wantsSprint) {
      staminaRef.current = Math.max(0, staminaRef.current - dt * 24)
      if (staminaRef.current <= 0.5) {
        sprintingExhaustedRef.current = true
      }
    } else {
      staminaRef.current = Math.min(100, staminaRef.current + dt * (inputMag > 0.1 ? 10 : 19))
    }

    // Water wading drag
    const waterY = getStreamWaterHeight3D(pos.x, pos.z)
    const inWater = waterY !== null && pos.y < waterY - 0.06
    const terrainMult = inWater ? 0.82 : 1.0

    let targetSpeed = 0
    if (inputMag > 0.05) {
      if (wantsSprint) targetSpeed = SPRINT_SPEED
      else if (walkToggled || inputMag < 0.5) targetSpeed = WALK_SPEED
      else targetSpeed = JOG_SPEED * inputMag
    }
    targetSpeed *= terrainMult

    // Softly steer inward near playable mountain ridge edge
    const edgeLimit = PLAYABLE_HALF_EXTENT_3D - 3.5
    if (pos.x > edgeLimit && moveX > 0) moveX = 0
    if (pos.x < -edgeLimit && moveX < 0) moveX = 0
    if (pos.z > edgeLimit && moveZ > 0) moveZ = 0
    if (pos.z < -edgeLimit && moveZ < 0) moveZ = 0

    const targetVx = moveX * targetSpeed
    const targetVz = moveZ * targetSpeed
    const rate =
      inputMag > 0.05
        ? grounded
          ? ACCEL_GROUND
          : ACCEL_AIR
        : DECEL_GROUND
    const blend = Math.min(1, dt * rate)

    const nextVx = THREE.MathUtils.lerp(vel.x, targetVx, blend)
    const nextVz = THREE.MathUtils.lerp(vel.z, targetVz, blend)

    // Jump impulse with coyote time & input buffer
    let nextVy = vel.y
    if (jumpBufferRef.current > 0 && coyoteTimerRef.current > 0 && !controlsLockedRef.current) {
      nextVy = JUMP_VELOCITY
      jumpBufferRef.current = 0
      coyoteTimerRef.current = 0
      playJumpSound()
    } else if (grounded && nextVy < -0.5 && slopeAngle < MAX_CLIMB_SLOPE_RAD) {
      // Gently stick downward slightly when walking down gentle slopes
      nextVy = Math.max(nextVy, -1.6)
    }

    body.setLinvel({ x: nextVx, y: nextVy, z: nextVz }, true)

    // Smooth character yaw rotation toward travel direction
    const horizSpeed = Math.hypot(nextVx, nextVz)
    let turnDelta = 0
    if (horizSpeed > 0.35 && inputMag > 0.05) {
      const targetYaw = Math.atan2(-moveX, -moveZ)
      const diff = normalizeAngleDelta(targetYaw, facingYawRef.current)
      turnDelta = diff
      facingYawRef.current += diff * Math.min(1, dt * 11.5)
    }
    if (facingGroupRef.current) {
      facingGroupRef.current.rotation.y = facingYawRef.current
    }

    // Footstep sound cadence synchronized with actual grounded travel speed
    if (grounded && horizSpeed > 0.85) {
      const interval = wantsSprint ? 0.27 : horizSpeed > 3.5 ? 0.38 : 0.52
      footstepTimerRef.current += dt
      if (footstepTimerRef.current >= interval) {
        footstepTimerRef.current = 0
        playFootstep(footstepType)
      }
    } else {
      footstepTimerRef.current = 0.22
    }

    // Compute signed uphill pitch along player facing direction
    const fDirX = -Math.sin(facingYawRef.current)
    const fDirZ = -Math.cos(facingYawRef.current)
    const signedSlope = Math.atan((gradX * fDirX + gradZ * fDirZ) * 0.8)

    // Update zero-churn motion refs
    const snap = motionSnapshotRef.current
    snap.horizontalSpeed = horizSpeed
    snap.verticalVelocity = nextVy
    snap.grounded = grounded
    snap.isSprinting = wantsSprint
    snap.isInspecting = isInspectingRef.current
    snap.isInteracting = isDown('KeyE')
    snap.turnDeltaRad = turnDelta
    snap.slopeAngleRad = signedSlope
    snap.facingYaw = facingYawRef.current

    const runtime = runtimeRef.current
    runtime.position3D.set(pos.x, pos.y, pos.z)
    runtime.facingYaw = facingYawRef.current
    runtime.horizontalSpeed = horizSpeed
    runtime.verticalVelocity = nextVy
    runtime.grounded = grounded
    runtime.stamina = staminaRef.current
    runtime.isSprinting = wantsSprint
    runtime.isInspecting = isInspectingRef.current
    runtime.inWater = inWater
    runtime.bodyHandle = body.handle

    // Throttled UI/telemetry sync (<= 10 Hz)
    telemetryClockRef.current += dt * 1000
    if (telemetryClockRef.current >= TELEMETRY_INTERVAL_MS) {
      telemetryClockRef.current = 0
      onTelemetryTickRef.current?.({
        x3d: pos.x,
        y3d: pos.y,
        z3d: pos.z,
        facingYaw: facingYawRef.current,
        stamina: staminaRef.current,
        speed: horizSpeed,
        grounded,
      })
    }
  })

  return (
    <RigidBody
      ref={bodyRef}
      type="dynamic"
      position={[initial3D.x, initial3D.y, initial3D.z]}
      colliders={false}
      enabledRotations={[false, false, false]}
      linearDamping={0.35}
      friction={0}
      restitution={0}
      ccd
      canSleep={false}
      name="ExplorerPhysicsBody"
    >
      <CapsuleCollider args={[0.48, 0.34]} position={[0, 0.82, 0]} friction={0} restitution={0} />
      <group ref={facingGroupRef}>
        <PlayerModel motionRef={motionSnapshotRef} lanternIntensity={lanternIntensity} />
      </group>
    </RigidBody>
  )
})
