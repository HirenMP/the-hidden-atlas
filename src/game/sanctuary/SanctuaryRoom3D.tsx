import { useEffect, useMemo, useRef } from 'react'
import { CuboidCollider, Physics, RigidBody } from '@react-three/rapier'
import { CanvasTexture, SRGBColorSpace, Vector3 } from 'three'
import { loadPBRTextureBundle } from '../engine/AssetManager'
import SceneCanvas from '../settings/SceneCanvas'
import { PlayerController } from '../player/PlayerController'
import type { CameraControlState, PlayerRuntimeState } from '../player/PlayerController'
import { ThirdPersonCamera } from '../player/ThirdPersonCamera'
import { interiorBlocks, ROOM_BOUNDS, roomGuides } from './sanctuaryLayout'
import { details, roomSigns, tones, type RoomProps } from './sanctuaryRoomShared'

// The 3D Sanctuary room, loaded on first use so Home and the 2D game do not fetch the physics engine.
export default function Room3D({ room, opened, records, locked, keys, spawn, onPosition, onInteract }: RoomProps) {
  const floor = loadPBRTextureBundle('brick_moss_001', 4)
  const wall = loadPBRTextureBundle('rustic_stone_wall', 3)
  const camera = useRef<CameraControlState>({ yaw: 0, pitch: .46, distance: 4.6, highAngleView: false })
  const runtime = useRef<PlayerRuntimeState>({
    position3D: new Vector3(), facingYaw: 0, horizontalSpeed: 0, verticalVelocity: 0,
    grounded: false, stamina: 100, isSprinting: false, inWater: false, isInspecting: false, bodyHandle: null,
  })
  return (
    <SceneCanvas className="sanctuary-canvas" frameloop={locked ? 'demand' : 'always'} dpr={[.75, 1.15]}
      camera={{ fov: 57, near: .1, far: 60, position: [0, 3, 7] }}
      gl={{ antialias: true, powerPreference: 'low-power' }}>
      <color attach="background" args={['#152623']} />
      <fog attach="fog" args={['#152623', 22, 40]} />
      <ambientLight intensity={1.08} color="#d5e6dc" />
      <directionalLight position={[1, 7, 4]} color="#fee2a1" intensity={1.45} />
      <Physics gravity={[0, -20, 0]} timeStep={1 / 60} paused={locked}>
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[7.5, .2, 12.6]} position={[0, -.2, -4.5]} />
          <mesh position={[0, -.2, -4.5]}>
            <boxGeometry args={[15, .4, 25.2]} />
            <meshStandardMaterial color="#b0cabb" map={floor.diffuse} normalMap={floor.normal} roughness={.92} />
          </mesh>
          {interiorBlocks(room, opened).map(({ x, z, width, depth, height, material }) => (
            <group key={`${x},${z}`} position={[x, height / 2, z]}>
              <CuboidCollider args={[width / 2, height / 2, depth / 2]} />
              <mesh>
                <boxGeometry args={[width, height, depth]} />
                <meshStandardMaterial color={material === 'stone' ? '#adb9ae' : tones[material]}
                  map={material === 'stone' ? wall.diffuse : null} roughness={material === 'bronze' ? .48 : .86} />
              </mesh>
            </group>
          ))}
        </RigidBody>
        <RoomProps3D room={room} records={records} opened={opened} />
        <PlayerController initialPos2D={{ x: 0, y: 0 }} initialPos3D={{ ...spawn, y: .16 }}
          cameraControlRef={camera} runtimeRef={runtime} virtualKeysRef={keys}
          controlsLocked={locked} isUnderground undergroundBounds={ROOM_BOUNDS} footstepType="stone"
          onTelemetryTick={({ x3d, z3d }) => onPosition(x3d, z3d)} onInteract={onInteract} />
        <ThirdPersonCamera cameraControlRef={camera} runtimeRef={runtime} controlsLocked={locked} isUnderground />
      </Physics>
    </SceneCanvas>
  )
}

function BronzePlate({ text, position }: { text: string; position: [number, number, number] }) {
  const texture = useMemo(() => {
    const face = document.createElement('canvas')
    face.width = 384
    face.height = 80
    const pen = face.getContext('2d')!
    pen.fillStyle = '#172822'
    pen.fillRect(0, 0, face.width, face.height)
    pen.strokeStyle = '#bf9556'
    pen.lineWidth = 4
    pen.strokeRect(3, 3, 378, 74)
    pen.fillStyle = '#ffe8b5'
    pen.textAlign = 'center'
    pen.font = 'bold 36px sans-serif'
    pen.fillText(text, 192, 52, 360)
    const map = new CanvasTexture(face)
    map.colorSpace = SRGBColorSpace
    return map
  }, [text])
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <sprite position={position} scale={[2.45, .51, 1]}>
      <spriteMaterial map={texture} toneMapped={false} />
    </sprite>
  )
}

function RoomProps3D({ room, opened, records }: Pick<RoomProps, 'room' | 'opened' | 'records'>) {
  const amber = '#f5bc62'
  return (
    <>
      {roomSigns(room, opened, records).map(([text, x, y, z]) => (
        <BronzePlate key={text} text={text} position={[x, y, z]} />
      ))}
      {roomGuides[room].map(([x, z]) => (
        <group key={`${x},${z}`} position={[x, .035, z]}>
          <mesh><boxGeometry args={[.22, .07, .14]} /><meshBasicMaterial color={amber} /></mesh>
          <mesh position={[.38, 0, 0]}><boxGeometry args={[.22, .07, .14]} /><meshBasicMaterial color={amber} /></mesh>
        </group>
      ))}
      {room === 'convergence' ? details.map(({ x, y, z, w, h, d, angle, color }, index) => (
        <mesh key={index} position={[x, y, z]} rotation={[0, angle, 0]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={color} roughness={.65} />
        </mesh>
      )) : room === 'annex' ? (
        <>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[2.2 + i * .72, 1.32, -4.61]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[.16, .16, .47, 10]} />
              <meshStandardMaterial color={amber} metalness={.5} roughness={.55} />
            </mesh>
          ))}
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[-4.1 + (i % 3) * .55, .85 + Math.floor(i / 3) * .34, -3.8]}>
              <cylinderGeometry args={[.22, .13, .27, 14]} />
              <meshStandardMaterial color="#ab8d71" roughness={.92} />
            </mesh>
          ))}
        </>
      ) : (
        <>
          {[-.25, .3].map((z) => (
            <mesh key={z} position={[-5.21, 1.2, z]}>
              <boxGeometry args={[.05, .32, .39]} /><meshStandardMaterial color="#b49b61" metalness={.42} />
            </mesh>
          ))}
          {[.35, .64, .92].map((y) => (
            <mesh key={y} position={[-5.13, y, -3.35]}>
              <boxGeometry args={[.035, .035, .63]} /><meshBasicMaterial color="#d5b67d" />
            </mesh>
          ))}
          <mesh position={[0, .024, -6.25]}>
            <boxGeometry args={[3.3, .048, 7.2]} /><meshStandardMaterial color="#6c7665" />
          </mesh>
          <mesh position={[3.8, 1.24, -7.1]} rotation={[0, Math.PI / 6, 0]}>
            <boxGeometry args={[.16, .08, 3.15]} /><meshStandardMaterial color="#392e29" />
          </mesh>
          {[-1, 0, 1].map((offset) => (
            <mesh key={offset} position={[offset * .45, .033, -8.6]}>
              <boxGeometry args={[.24, .06, 1.1]} /><meshBasicMaterial color={opened ? '#8ce9c2' : amber} />
            </mesh>
          ))}
          {[-1, 1].map(sign => (
            <group key={sign}>
              <mesh position={[sign * 1.75, 1.08, -6.25]}>
                <boxGeometry args={[.25, .06, 6.4]} />
                <meshStandardMaterial color="#cca461" metalness={.6} roughness={.5} />
              </mesh>
              <mesh position={[sign * 2.23, 1.78, -9.85]}>
                <boxGeometry args={[.31, 3.56, .24]} />
                <meshStandardMaterial color="#9c774e" metalness={.5} />
              </mesh>
              <mesh position={[sign * 2.23, 1.72, -9.7]}>
                <boxGeometry args={[.12, 1.47, .06]} />
                <meshBasicMaterial color={opened ? '#8ce9c2' : amber} />
              </mesh>
            </group>
          ))}
          {!opened && <group position={[0, 1.26, -9.92]}>
            <mesh rotation={[0, 0, Math.PI / 4]}>
              <boxGeometry args={[1.24, 1.24, .09]} />
              <meshStandardMaterial color="#314d43" metalness={.35} />
            </mesh>
            {[-1, 0, 1].map(i => (
              <mesh key={i} position={[i * .26, 0, .06]}>
                <boxGeometry args={[.105, i === 0 ? 1.02 : .62, .07]} />
                <meshBasicMaterial color={amber} />
              </mesh>
            ))}
          </group>}
          {opened && <mesh position={[0, 3.47, -10.25]}>
            <boxGeometry args={[4.25, .25, .55]} /><meshStandardMaterial color={tones.bronze} emissive="#50321c" />
          </mesh>}
        </>
      )}
    </>
  )
}
