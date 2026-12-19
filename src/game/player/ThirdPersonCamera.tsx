import { memo, useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useRapier } from '@react-three/rapier'
import * as THREE from 'three'
import { resolveCameraObstruction3D } from '../engine/PhysicsManager.ts'
import type { ExplorationCameraMode } from '../settings/GraphicsSettings.ts'
import type { CameraControlState, PlayerRuntimeState } from './PlayerController.tsx'

interface ThirdPersonCameraProps {
  runtimeRef: RefObject<PlayerRuntimeState>
  cameraControlRef: RefObject<CameraControlState>
  controlsLocked?: boolean
  disabled?: boolean
  isUnderground?: boolean
  cameraMode?: ExplorationCameraMode
  reducedMotion?: boolean
  onToggleViewMode?: (highAngle: boolean) => void
}

const MIN_PITCH = 0.08
const MAX_PITCH = 0.8
const MIN_DISTANCE = 3.8
const MAX_DISTANCE = 20.0
const LOOK_HEIGHT_OFFSET = 1.54

export const ThirdPersonCamera = memo(function ThirdPersonCamera({
  runtimeRef,
  cameraControlRef,
  controlsLocked = false,
  disabled = false,
  isUnderground = false,
  cameraMode = 'standard',
  reducedMotion = false,
  onToggleViewMode,
}: ThirdPersonCameraProps) {
  const { camera, gl } = useThree()
  const { world, rapier } = useRapier()

  const draggingRef = useRef(false)
  const lastPointerRef = useRef({ x: 0, y: 0 })
  const targetDistanceRef = useRef(6.8)
  const smoothPivotRef = useRef(new THREE.Vector3())
  const smoothCamPosRef = useRef(new THREE.Vector3())
  const initializedRef = useRef(false)

  const controlsLockedRef = useRef(controlsLocked)
  const onToggleViewModeRef = useRef(onToggleViewMode)

  useEffect(() => {
    controlsLockedRef.current = controlsLocked
    onToggleViewModeRef.current = onToggleViewMode
  }, [controlsLocked, onToggleViewMode])

  useEffect(() => {
    const dom = gl.domElement

    const onPointerDown = (e: PointerEvent) => {
      if (controlsLockedRef.current) return
      if (e.button === 0 || e.button === 2) {
        draggingRef.current = true
        lastPointerRef.current = { x: e.clientX, y: e.clientY }
      }
    }

    const onPointerMove = (e: PointerEvent) => {
      if (!draggingRef.current || controlsLockedRef.current) return
      const dx = e.clientX - lastPointerRef.current.x
      const dy = e.clientY - lastPointerRef.current.y
      lastPointerRef.current = { x: e.clientX, y: e.clientY }

      const ctrl = cameraControlRef.current
      ctrl.yaw -= dx * 0.0056
      ctrl.pitch = THREE.MathUtils.clamp(ctrl.pitch + dy * 0.0044, MIN_PITCH, MAX_PITCH)
    }

    const onPointerUp = () => {
      draggingRef.current = false
    }

    const onWheel = (e: WheelEvent) => {
      if (controlsLockedRef.current) return
      e.preventDefault()
      targetDistanceRef.current = THREE.MathUtils.clamp(
        targetDistanceRef.current + e.deltaY * 0.0065,
        MIN_DISTANCE,
        MAX_DISTANCE
      )
    }

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault()
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        controlsLockedRef.current
      ) {
        return
      }
      if (e.code === 'KeyV' && !e.repeat) {
        const ctrl = cameraControlRef.current
        ctrl.highAngleView = !ctrl.highAngleView
        if (ctrl.highAngleView) {
          targetDistanceRef.current = 14.5
          ctrl.pitch = 0.56
        } else {
          targetDistanceRef.current = 6.8
          ctrl.pitch = 0.19
        }
        onToggleViewModeRef.current?.(ctrl.highAngleView)
      }
    }

    dom.addEventListener('pointerdown', onPointerDown)
    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('blur', onPointerUp)
    dom.addEventListener('wheel', onWheel, { passive: false })
    dom.addEventListener('contextmenu', onContextMenu)
    window.addEventListener('keydown', onKeyDown)

    return () => {
      dom.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('blur', onPointerUp)
      dom.removeEventListener('wheel', onWheel)
      dom.removeEventListener('contextmenu', onContextMenu)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [gl, cameraControlRef])

  useFrame((_, delta) => {
    if (disabled) {
      initializedRef.current = false
      return
    }
    const dt = Math.min(delta, 0.05)
    const runtime = runtimeRef.current
    const ctrl = cameraControlRef.current

    const modeTargetDist =
      cameraMode === 'elevated'
        ? 12.5
        : cameraMode === 'cinematic'
          ? 5.6
          : cameraMode === 'photo'
            ? 4.4
            : targetDistanceRef.current
    ctrl.distance = THREE.MathUtils.lerp(
      ctrl.distance,
      modeTargetDist,
      Math.min(1, dt * 8.5)
    )

    if ((camera as THREE.PerspectiveCamera).isPerspectiveCamera) {
      const persp = camera as THREE.PerspectiveCamera
      const targetFov =
        !reducedMotion && runtime.isSprinting && runtime.horizontalSpeed > 5.0
          ? 54
          : cameraMode === 'cinematic'
            ? 47
            : 50
      if (Math.abs(persp.fov - targetFov) > 0.05) {
        const nextFov = THREE.MathUtils.lerp(persp.fov, targetFov, Math.min(1, dt * 5.0))
        Object.assign(persp, { fov: nextFov })
        persp.updateProjectionMatrix()
      }
    }

    const p = runtime.position3D
    const desiredPivotX = p.x
    const desiredPivotY = p.y + LOOK_HEIGHT_OFFSET
    const desiredPivotZ = p.z

    if (!initializedRef.current) {
      smoothPivotRef.current.set(desiredPivotX, desiredPivotY, desiredPivotZ)
    } else {
      const pivotBlend = 1 - Math.exp(-16 * dt)
      smoothPivotRef.current.x = THREE.MathUtils.lerp(
        smoothPivotRef.current.x,
        desiredPivotX,
        pivotBlend
      )
      smoothPivotRef.current.y = THREE.MathUtils.lerp(
        smoothPivotRef.current.y,
        desiredPivotY,
        pivotBlend
      )
      smoothPivotRef.current.z = THREE.MathUtils.lerp(
        smoothPivotRef.current.z,
        desiredPivotZ,
        pivotBlend
      )
    }

    const horizDist = Math.cos(ctrl.pitch) * ctrl.distance
    const vertDist = Math.sin(ctrl.pitch) * ctrl.distance
    const rawCamX = smoothPivotRef.current.x + Math.sin(ctrl.yaw) * horizDist
    const rawCamY = smoothPivotRef.current.y + vertDist
    const rawCamZ = smoothPivotRef.current.z + Math.cos(ctrl.yaw) * horizDist

    const safeCam = resolveCameraObstruction3D(
      world,
      rapier,
      runtime.bodyHandle,
      smoothPivotRef.current.x,
      smoothPivotRef.current.y,
      smoothPivotRef.current.z,
      rawCamX,
      rawCamY,
      rawCamZ,
      1.35,
      isUnderground
    )

    if (!initializedRef.current) {
      smoothCamPosRef.current.set(safeCam.x, safeCam.y, safeCam.z)
      initializedRef.current = true
    } else {
      const camSpeed = safeCam.obstructed ? 18 : 9.5
      const camBlend = 1 - Math.exp(-camSpeed * dt)
      smoothCamPosRef.current.x = THREE.MathUtils.lerp(
        smoothCamPosRef.current.x,
        safeCam.x,
        camBlend
      )
      smoothCamPosRef.current.y = THREE.MathUtils.lerp(
        smoothCamPosRef.current.y,
        safeCam.y,
        camBlend
      )
      smoothCamPosRef.current.z = THREE.MathUtils.lerp(
        smoothCamPosRef.current.z,
        safeCam.z,
        camBlend
      )
    }

    camera.position.copy(smoothCamPosRef.current)
    camera.lookAt(
      smoothPivotRef.current.x,
      smoothPivotRef.current.y - 0.12,
      smoothPivotRef.current.z
    )
  })

  return null
})
