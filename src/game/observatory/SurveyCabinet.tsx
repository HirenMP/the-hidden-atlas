import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, RigidBody } from '@react-three/rapier'
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { paintSurveyChart } from './surveyChartArt.ts'
import {
  BOARD_CENTER, BOARD_SCALE, CABINET_BASE, CABINET_SIZE, DECK_COLLISION_Y,
  EMITTER, MIRRORS, RECEIVER, RECEIVER_SURFACE, TRAY_DEPTH, TRAY_WIDTH, mirrorSurface, normalAngle,
  type SurveyAlignment, type SurveyBeam,
} from './silentMeridian.ts'

const TRAY_Y = 0.98
const BEAM_Y = TRAY_Y + 0.04
const CHART_Z = 0.60 - CABINET_BASE[2]
const SHUTTER_TRAVEL = 0.80
const SHADOW_EXCLUSION = { excludeLandmarkShadow: true }
const CABINET_TOP = CABINET_BASE[1] + CABINET_SIZE[1]
const COLLIDER_HALF_Y = (CABINET_TOP - DECK_COLLISION_Y) / 2

type Box = [x: number, y: number, z: number, depth: number, height: number, width: number]

function mergeBoxes(boxes: Box[]) {
  const parts = boxes.map(([x, y, z, depth, height, width]) =>
    new THREE.BoxGeometry(depth, height, width).translate(x, y, z))
  const merged = mergeGeometries(parts)
  parts.forEach((part) => part.dispose())
  return merged
}

function trayPoint([u, v]: readonly [number, number], y: number): [number, number, number] {
  return [-(v - BOARD_CENTER[1]) * BOARD_SCALE, y, -(u - BOARD_CENTER[0]) * BOARD_SCALE]
}

function beamGeometry({ segments }: SurveyBeam) {
  const strips = segments.map(({ from, to }) => {
    const [x, y, z] = trayPoint(from, BEAM_Y)
    const [endX, , endZ] = trayPoint(to, BEAM_Y)
    const dx = endX - x
    const dz = endZ - z
    return new THREE.BoxGeometry(Math.hypot(dx, dz), 0.008, 0.012)
      .rotateY(Math.atan2(-dz, dx)).translate(x + dx / 2, y, z + dz / 2)
  })
  const merged = mergeGeometries(strips)
  strips.forEach((strip) => strip.dispose())
  return merged
}

interface Props {
  alignment: SurveyAlignment
  beam: SurveyBeam
  eligible: boolean
  chartVisible: boolean
  reducedMotion: boolean
  stoneMaterial: THREE.Material
  playerPosRef?: React.RefObject<THREE.Vector3>
}

export function SurveyCabinet({ alignment, beam, eligible, chartVisible, reducedMotion, stoneMaterial, playerPosRef }: Props) {
  const visual = useRef<THREE.Group>(null)
  const shutter = useRef<THREE.Mesh>(null)
  const chart = useRef<THREE.Mesh>(null)
  const [initialShutterZ] = useState(() => CHART_Z + (chartVisible ? SHUTTER_TRAVEL : 0))
  const center = useMemo(() => new THREE.Vector3(), [])

  const cabinet = useMemo(() => mergeBoxes([
    [0, 0.15, 0, 0.90, 0.30, 1.90],
    [0, 0.87, 0, 0.90, 0.14, 1.90],
    [0, 0.96, -0.775, 0.90, 0.04, 0.35],
    [0, 0.96, 0.775, 0.90, 0.04, 0.35],
    [0.435, 0.96, 0, 0.03, 0.04, TRAY_WIDTH],
    [-0.435, 0.96, 0, 0.03, 0.04, TRAY_WIDTH],
    [-0.39, 0.55, 0, 0.12, 0.50, 1.90],
    [0, 0.55, -0.87, 0.90, 0.50, 0.16],
    [0.423, 0.55, 0.47, 0.054, 0.50, 0.96],
    [0, 0.55, 0.89, 0.90, 0.50, 0.12],
    [-0.4375, 1.09, 0, 0.025, 0.22, 1.90],
  ]), [])
  const lightPath = useMemo(() => beamGeometry(beam), [beam])
  const chartTexture = useMemo(() => {
    const canvas = document.createElement('canvas')
    paintSurveyChart(canvas)
    const texture = new THREE.CanvasTexture(canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    return texture
  }, [])
  useEffect(() => () => cabinet.dispose(), [cabinet])
  useEffect(() => () => lightPath.dispose(), [lightPath])
  useEffect(() => () => chartTexture.dispose(), [chartTexture])

  useFrame((_, delta) => {
    if (visual.current && playerPosRef) {
      visual.current.getWorldPosition(center)
      visual.current.visible = Math.hypot(
        playerPosRef.current.x - center.x, playerPosRef.current.z - center.z,
      ) <= 56
    }
    if (!shutter.current || !chart.current) return
    const target = chartVisible ? CHART_Z + SHUTTER_TRAVEL : CHART_Z
    const position = shutter.current.position
    position.z = reducedMotion || Math.abs(position.z - target) < 0.001
      ? target
      : THREE.MathUtils.damp(position.z, target, 18, delta)
    chart.current.visible = position.z > CHART_Z + 0.025
  })

  return (
    <group name="silent-meridian-cabinet" position={CABINET_BASE}>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider
          position={[0, DECK_COLLISION_Y + COLLIDER_HALF_Y - CABINET_BASE[1], 0]}
          args={[CABINET_SIZE[0] / 2, COLLIDER_HALF_Y, CABINET_SIZE[2] / 2]}
        />
      </RigidBody>
      <group ref={visual}>
        <mesh geometry={cabinet} material={stoneMaterial} userData={SHADOW_EXCLUSION} />
        <mesh position={[0, TRAY_Y - 0.02, 0]} userData={SHADOW_EXCLUSION}>
          <boxGeometry args={[TRAY_DEPTH, 0.04, TRAY_WIDTH]} />
          <meshStandardMaterial color="#173129" roughness={0.75} />
        </mesh>
        <mesh name="survey-chart" ref={chart} visible={chartVisible} position={[0.33, 0.55, CHART_Z]}
          rotation={[0, Math.PI / 2, 0]} userData={SHADOW_EXCLUSION}>
          <planeGeometry args={[0.78, 0.50]} />
          <meshBasicMaterial map={chartTexture} toneMapped={false} />
        </mesh>
        <mesh name="survey-chart-shutter" ref={shutter} position={[0.37, 0.55, initialShutterZ]} userData={SHADOW_EXCLUSION}>
          <boxGeometry args={[0.04, 0.50, 0.78]} />
          <meshStandardMaterial color="#776543" roughness={0.5} metalness={0.3} />
        </mesh>
        {(['mirrorA', 'mirrorB'] as const).map((id) => {
          const { start, end } = mirrorSurface(id, alignment[id])
          const length = Math.hypot(end[0] - start[0], end[1] - start[1]) * BOARD_SCALE
          return (
            <mesh key={id} position={trayPoint(MIRRORS[id], BEAM_Y)}
              rotation={[0, normalAngle(alignment[id]), 0]} userData={SHADOW_EXCLUSION}>
              <boxGeometry args={[length, 0.08, 0.015]} />
              <meshStandardMaterial color="#aac6be" metalness={0.48} roughness={0.25} />
            </mesh>
          )
        })}
        <mesh position={trayPoint(EMITTER, BEAM_Y)} userData={SHADOW_EXCLUSION}>
          <sphereGeometry args={[0.025, 8, 6]} />
          <meshBasicMaterial color={eligible ? '#f9d68a' : '#5e665a'} />
        </mesh>
        <mesh position={trayPoint(RECEIVER, BEAM_Y)} rotation={[0, Math.PI / 4, 0]} userData={SHADOW_EXCLUSION}>
          <boxGeometry args={[
            Math.hypot(RECEIVER_SURFACE.end[0] - RECEIVER_SURFACE.start[0],
              RECEIVER_SURFACE.end[1] - RECEIVER_SURFACE.start[1]) * BOARD_SCALE, 0.08, 0.024,
          ]} />
          <meshBasicMaterial color={eligible && beam.solved ? '#ffdc83' : '#697c73'} />
        </mesh>
        {eligible && <mesh geometry={lightPath} userData={SHADOW_EXCLUSION}>
          <meshBasicMaterial color="#ffe7a0" toneMapped={false} />
        </mesh>}
      </group>
    </group>
  )
}
