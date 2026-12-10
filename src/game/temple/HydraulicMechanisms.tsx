import { memo, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier'

interface StoneMaterialProps {
  stoneMat: THREE.Material
  bronzeMat: THREE.Material
}

/**
 * Interactive Quarter-Turn Stone Valve Wheel (Western Branch).
 * Smoothly rotates to value * 90deg and spins continuously once branch is restored.
 */
export const RotatingValveWheel = memo(function RotatingValveWheel({
  position,
  value,
  targetValue,
  isRestored,
  label,
  stoneMat,
  bronzeMat,
}: {
  position: [number, number, number]
  value: number
  targetValue: number
  isRestored: boolean
  label: string
} & StoneMaterialProps) {
  const wheelRef = useRef<THREE.Group | null>(null)
  const angleRef = useRef(value * (Math.PI / 2))
  const isMatched = value === targetValue

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    if (!wheelRef.current) return
    if (isRestored) {
      angleRef.current += dt * 1.45
    } else {
      const targetAngle = value * (Math.PI / 2)
      angleRef.current = THREE.MathUtils.lerp(angleRef.current, targetAngle, Math.min(1, dt * 8.0))
    }
    wheelRef.current.rotation.z = -angleRef.current
  })

  const indicatorColor = isRestored ? '#34d399' : isMatched ? '#22d3ee' : '#fbbf24'

  return (
    <group position={position} name={label}>
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[0.75, 0.72]} position={[0, 0.75, 0]} />
        {/* Stone Plinth */}
        <mesh position={[0, 0.55, 0]} castShadow receiveShadow material={stoneMat}>
          <cylinderGeometry args={[0.62, 0.76, 1.1, 10]} />
        </mesh>
      </RigidBody>

      {/* Notch Halo Ring (shows active calibration state visually) */}
      <mesh position={[0, 1.14, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.56, 0.72, 16]} />
        <meshStandardMaterial
          color={indicatorColor}
          emissive={indicatorColor}
          emissiveIntensity={isRestored ? 1.5 : 0.9}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* Rotating Wheel Assembly */}
      <group ref={wheelRef} position={[0, 1.75, 0]}>
        <mesh castShadow receiveShadow material={bronzeMat}>
          <torusGeometry args={[0.72, 0.09, 10, 24]} />
        </mesh>
        <mesh castShadow receiveShadow material={stoneMat} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.2, 0.2, 0.24, 12]} />
        </mesh>
        {/* 4 Spokes + Distinct Marker Pip at Top */}
        {[0, 1, 2, 3].map((idx) => (
          <mesh key={idx} rotation={[0, 0, idx * (Math.PI / 2)]} material={bronzeMat}>
            <boxGeometry args={[0.08, 1.38, 0.08]} />
          </mesh>
        ))}
        <mesh position={[0, 0.74, 0]}>
          <sphereGeometry args={[0.13, 10, 10]} />
          <meshStandardMaterial
            color={indicatorColor}
            emissive={indicatorColor}
            emissiveIntensity={1.6}
          />
        </mesh>
      </group>
    </group>
  )
})

/**
 * Interactive Hydrostatic Pressure Column (Eastern Branch).
 * Cycles between levels 1 (Low), 2 (Medium), and 3 (High) with rising gauge ring & core.
 */
export const PressureSluiceColumn = memo(function PressureSluiceColumn({
  position,
  pressure,
  targetPressure,
  isRestored,
  label,
  stoneMat,
  bronzeMat,
}: {
  position: [number, number, number]
  pressure: number
  targetPressure: number
  isRestored: boolean
  label: string
} & StoneMaterialProps) {
  const pistonRef = useRef<THREE.Group | null>(null)
  const waterCoreRef = useRef<THREE.Mesh | null>(null)
  const currentLevelRef = useRef(pressure)
  const isMatched = pressure === targetPressure

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    currentLevelRef.current = THREE.MathUtils.lerp(
      currentLevelRef.current,
      pressure,
      Math.min(1, dt * 7.5)
    )
    const yNorm = currentLevelRef.current
    if (pistonRef.current) {
      pistonRef.current.position.y = 0.65 + yNorm * 0.65
    }
    if (waterCoreRef.current) {
      waterCoreRef.current.scale.y = Math.max(0.25, yNorm * 0.45)
    }
  })

  const gaugeColor = isRestored ? '#34d399' : isMatched ? '#22d3ee' : '#f59e0b'

  return (
    <group position={position} name={label}>
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[1.3, 0.78]} position={[0, 1.3, 0]} />
        <mesh position={[0, 0.3, 0]} castShadow receiveShadow material={stoneMat}>
          <cylinderGeometry args={[0.76, 0.88, 0.6, 10]} />
        </mesh>
      </RigidBody>

      {/* Twin Vertical Stone Frame Struts */}
      {[-0.64, 0.64].map((ox) => (
        <mesh key={ox} position={[ox, 1.75, 0]} castShadow receiveShadow material={stoneMat}>
          <boxGeometry args={[0.24, 2.7, 0.28]} />
        </mesh>
      ))}
      <mesh position={[0, 3.05, 0]} castShadow receiveShadow material={bronzeMat}>
        <boxGeometry args={[1.65, 0.24, 0.42]} />
      </mesh>

      {/* Luminous Inner Hydrostatic Column */}
      <mesh ref={waterCoreRef} position={[0, 1.4, 0]}>
        <cylinderGeometry args={[0.32, 0.34, 1.4, 14]} />
        <meshStandardMaterial
          color={gaugeColor}
          emissive={gaugeColor}
          emissiveIntensity={isRestored ? 1.4 : 0.85}
          transparent
          opacity={0.82}
        />
      </mesh>

      {/* Moving Bronze Pressure Ring & Cap */}
      <group ref={pistonRef} position={[0, 0.65 + pressure * 0.65, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} material={bronzeMat}>
          <torusGeometry args={[0.48, 0.08, 8, 20]} />
        </mesh>
      </group>

      {/* Level Measure Pips (1..3) */}
      {[1, 2, 3].map((lvl) => (
        <mesh key={lvl} position={[0, 0.65 + lvl * 0.65, 0.56]}>
          <boxGeometry args={[0.28, 0.08, 0.06]} />
          <meshStandardMaterial
            color={pressure >= lvl ? gaugeColor : '#334155'}
            emissive={pressure >= lvl ? gaugeColor : '#0f172a'}
            emissiveIntensity={pressure >= lvl ? 1.2 : 0.1}
          />
        </mesh>
      ))}
    </group>
  )
})

/**
 * Sliding Stone Gate with Solid Collider while sealed.
 * Smoothly slides upward 4.6m when opened and disables its blocking collider.
 */
export const SlidingStoneGate = memo(function SlidingStoneGate({
  position,
  isOpen,
  width = 6.2,
  height = 4.6,
  stoneMat,
  bronzeMat,
  accentColor = '#34d399',
  name = 'sliding-stone-gate',
}: {
  position: [number, number, number]
  isOpen: boolean
  width?: number
  height?: number
  accentColor?: string
  name?: string
} & StoneMaterialProps) {
  const slabRef = useRef<THREE.Group | null>(null)
  const openYRef = useRef(isOpen ? height : 0)

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    const targetY = isOpen ? height : 0
    openYRef.current = THREE.MathUtils.lerp(openYRef.current, targetY, Math.min(1, dt * 2.8))
    if (slabRef.current) {
      slabRef.current.position.y = openYRef.current
    }
  })

  return (
    <group position={position} name={name}>
      {!isOpen && (
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[width / 2, height / 2, 0.65]} position={[0, height / 2, 0]} />
        </RigidBody>
      )}

      {/* Animated Moving Gate Slab */}
      <group ref={slabRef} position={[0, isOpen ? height : 0, 0]}>
        <mesh position={[0, height / 2, 0]} castShadow receiveShadow material={stoneMat}>
          <boxGeometry args={[width, height, 0.95]} />
        </mesh>
        <mesh position={[0, height / 2, 0.5]} material={bronzeMat}>
          <torusGeometry args={[1.05, 0.11, 8, 24]} />
        </mesh>
        <mesh position={[0, height / 2, 0.54]}>
          <ringGeometry args={[0.62, 0.85, 20]} />
          <meshStandardMaterial
            color={isOpen ? accentColor : '#fbbf24'}
            emissive={isOpen ? accentColor : '#d97706'}
            emissiveIntensity={isOpen ? 1.4 : 0.7}
            side={THREE.DoubleSide}
          />
        </mesh>
      </group>
    </group>
  )
})

/**
 * Movable Stone Counterweight Platform (Eastern Chamber).
 * Smoothly shifts vertically into flush bridge lock position without destabilizing player movement.
 */
export const MovableCounterweightPlatform = memo(function MovableCounterweightPlatform({
  position,
  isAligned,
  stoneMat,
  bronzeMat,
}: {
  position: [number, number, number]
  isAligned: boolean
} & StoneMaterialProps) {
  const platformRef = useRef<THREE.Group | null>(null)
  const yRef = useRef(isAligned ? 0 : -0.35)

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05)
    yRef.current = THREE.MathUtils.lerp(yRef.current, isAligned ? 0 : -0.35, Math.min(1, dt * 3.5))
    if (platformRef.current) {
      platformRef.current.position.y = yRef.current
    }
  })

  return (
    <group position={position} name="eastern-counterweight-platform">
      {/* Static flush walkway collider at y = -0.05 so player always walks safely */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[3.4, 0.25, 2.2]} position={[0, -0.25, 0]} />
      </RigidBody>
      <group ref={platformRef} position={[0, isAligned ? 0 : -0.35, 0]}>
        <mesh position={[0, -0.22, 0]} receiveShadow castShadow material={stoneMat}>
          <boxGeometry args={[6.8, 0.44, 4.4]} />
        </mesh>
        <mesh position={[0, 0.01, -2.0]} material={bronzeMat}>
          <boxGeometry args={[6.8, 0.08, 0.24]} />
        </mesh>
        <mesh position={[0, 0.01, 2.0]} material={bronzeMat}>
          <boxGeometry args={[6.8, 0.08, 0.24]} />
        </mesh>
      </group>
    </group>
  )
})

/**
 * Animated Hydraulic Channel Network connecting West Branch, East Branch, Master Console, and Relic Sanctum.
 */
export const AqueductWaterNetwork = memo(function AqueductWaterNetwork({
  westRestored,
  eastRestored,
  masterActivated,
}: {
  westRestored: boolean
  eastRestored: boolean
  masterActivated: boolean
}) {
  const matWest = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#0891b2',
        emissive: '#06b6d4',
        emissiveIntensity: 0.7,
        roughness: 0.14,
        metalness: 0.42,
        transparent: true,
        opacity: 0.85,
      }),
    []
  )
  const matEast = useMemo(() => matWest.clone(), [matWest])
  const matMaster = useMemo(() => matWest.clone(), [matWest])

  const westMeshRef = useRef<THREE.Mesh | null>(null)
  const eastMeshRef = useRef<THREE.Mesh | null>(null)
  const masterMeshRef = useRef<THREE.Mesh | null>(null)

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const pulse = 0.65 + Math.sin(t * 2.8) * 0.18
    if (westMeshRef.current) {
      westMeshRef.current.visible = westRestored
      const m = westMeshRef.current.material as THREE.MeshStandardMaterial
      m.emissiveIntensity = westRestored ? pulse + 0.2 : 0.15
      m.opacity = westRestored ? 0.86 : 0.0
    }
    if (eastMeshRef.current) {
      eastMeshRef.current.visible = eastRestored
      const m = eastMeshRef.current.material as THREE.MeshStandardMaterial
      m.emissiveIntensity = eastRestored ? pulse + 0.2 : 0.15
      m.opacity = eastRestored ? 0.86 : 0.0
    }
    if (masterMeshRef.current) {
      masterMeshRef.current.visible = masterActivated
      const m = masterMeshRef.current.material as THREE.MeshStandardMaterial
      m.emissiveIntensity = masterActivated ? pulse + 0.35 : 0.15
      m.opacity = masterActivated ? 0.9 : 0.0
    }
  })

  return (
    <group name="aqueduct-water-network">
      {/* Western Branch Stream (-34 -> -1.5) */}
      <mesh
        ref={westMeshRef}
        position={[-17.8, 0.06, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={matWest}
      >
        <planeGeometry args={[32.5, 1.55]} />
      </mesh>
      {/* Eastern Branch Stream (+1.5 -> +34) */}
      <mesh
        ref={eastMeshRef}
        position={[17.8, 0.06, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={matEast}
      >
        <planeGeometry args={[32.5, 1.55]} />
      </mesh>
      {/* Master Central & Sanctum Sluice Channel (z: 0 -> -44) */}
      <mesh
        ref={masterMeshRef}
        position={[0, 0.08, -22]}
        rotation={[-Math.PI / 2, 0, 0]}
        material={matMaster}
      >
        <planeGeometry args={[2.1, 44]} />
      </mesh>
    </group>
  )
})
