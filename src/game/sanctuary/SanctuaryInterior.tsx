import { cancelGameTask, gameFrame, gameNow } from '../expeditionClock'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { CuboidCollider, Physics, RigidBody } from '@react-three/rapier'
import { CanvasTexture, SRGBColorSpace, Vector3 } from 'three'
import { loadPBRTextureBundle } from '../engine/AssetManager'
import { Camera2D } from '../engine/camera'
import { resolveMovement } from '../engine/collision'
import { drawExplorerCharacter } from '../engine/forestRenderer'
import SceneCanvas, { SceneBoundary } from '../settings/SceneCanvas'
import type { GraphicsIssue } from '../settings/graphicsSupport'
import { PlayerController } from '../player/PlayerController'
import type { CameraControlState, PlayerRuntimeState } from '../player/PlayerController'
import { ThirdPersonCamera } from '../player/ThirdPersonCamera'
import TempleTouchControls from '../temple/TempleTouchControls'
import { playFootstep } from '../audioSynth'
import {
  galleryStations, getInteriorStation, interiorBlocks, interiorSpawn, INTERIOR_STATIONS,
  ROOM_BOUNDS, ROOM_HEIGHT, ROOM_METRE, ROOM_WIDTH, roomGuides, roomPixel, type SanctuaryStation,
} from './sanctuaryLayout'
import { galleryNotes, type GalleryRecord } from './convergence'
import { sanctuaryObjective, type SanctuaryProgress, type SanctuaryRoom } from './sanctuaryProgress'
import './Sanctuary.css'

const tones = { stone: '#475348', rail: '#6c7360', bronze: '#946b42' }
type Keys = RefObject<Record<string, boolean>>

export default function SanctuaryInterior({
  room, progress, mode, locked, onStation, onSwitch, onJournal, graphicsNotice, allow3D, onGraphicsFailure,
}: {
  room: SanctuaryRoom
  progress: SanctuaryProgress
  mode: '2d' | '3d'
  locked: boolean
  onStation: (id: SanctuaryStation) => void
  onSwitch: () => void
  onJournal: () => void
  graphicsNotice?: string
  allow3D: boolean
  onGraphicsFailure: (issue: GraphicsIssue) => void
}) {
  const keys = useRef<Record<string, boolean>>({})
  const stationRef = useRef<SanctuaryStation | null>(null)
  const [station, setStation] = useState<SanctuaryStation | null>(null)
  const [touchOpen, setTouchOpen] = useState(false)
  const [position, setPosition] = useState({ x: 0, z: 4.2 })
  useEffect(() => {
    keys.current = {}
  }, [mode, locked])

  const reportPosition = useCallback((x: number, z: number) => {
    const nearby = getInteriorStation(room, progress, x, z)
    if (nearby !== stationRef.current) {
      stationRef.current = nearby
      setStation(nearby)
    }
  }, [room, progress])

  // Read the station from the ref the position report sets synchronously, not from render state:
  // the 3D controller holds this callback in a ref refreshed by a passive effect, so a state-bound
  // callback could ignore an E press made after the prompt appeared but before that effect ran.
  const interact = useCallback(() => {
    const nearby = stationRef.current
    if (!locked && nearby) onStation(nearby)
  }, [locked, onStation])

  useEffect(() => {
    const handle = (event: KeyboardEvent) => {
      if (locked || event.repeat || event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLSelectElement || event.target instanceof HTMLTextAreaElement) return
      if (event.code === 'KeyJ') onJournal()
    }
    window.addEventListener('keydown', handle)
    return () => window.removeEventListener('keydown', handle)
  }, [locked, onJournal])

  // Use a live position for manual switching. Failed initialization falls
  // back to the persisted checkpoint via App's scene boundary.
  const saved = interiorSpawn(progress)
  const setAndSwitch = () => {
    setPosition(liveRef.current)
    onSwitch()
  }
  const liveRef = useRef({ x: saved.x, z: saved.z })
  const frame = useCallback((x: number, z: number) => {
    liveRef.current = { x, z }
    reportPosition(x, z)
  }, [reportPosition])
  const [switched, setSwitched] = useState(false)
  const spawn = switched ? position : saved

  return (
    <section className={`sanctuary-interior mode-${mode}`} aria-label={room === 'convergence' ? 'Convergence Gallery' : room === 'annex' ? 'Forgotten Catacombs archive annex' : 'Last Sanctuary interior'}>
      {mode === '3d'
        ? <SceneBoundary onFailure={onGraphicsFailure}>
          <Room3D room={room} records={progress.records} opened={progress.completed} locked={locked} keys={keys} spawn={spawn} onPosition={frame} onInteract={interact} />
        </SceneBoundary>
        : <Room2D room={room} records={progress.records} opened={progress.completed} locked={locked} keys={keys} spawn={spawn} onPosition={frame} onInteract={interact} />}
      <header className="sanctuary-hud">
        <div>
          <h1>{room === 'convergence' ? 'Convergence Gallery' : room === 'annex' ? 'Archive Annex' : 'The Last Sanctuary'}</h1>
          <p>{sanctuaryObjective(progress)}</p>
          {graphicsNotice && <p role="status">{graphicsNotice}</p>}
        </div>
        <div className="sanctuary-tools">
          <button type="button" onClick={onJournal}>Journal [J]</button>
          <button type="button" aria-pressed={touchOpen} onClick={() => setTouchOpen(!touchOpen)}>Touch controls</button>
          {(mode === '3d' || allow3D) && (
            <button type="button" onClick={() => { setSwitched(true); setAndSwitch() }}>
              {mode === '3d' ? 'Switch to 2D' : 'Switch to 3D'}
            </button>
          )}
        </div>
      </header>
      {!locked && station && (
        <button className="sanctuary-action" type="button" onClick={interact}>
          {INTERIOR_STATIONS[station].label} [E]
        </button>
      )}
      {touchOpen && !locked && <TempleTouchControls keysRef={keys} jump={false} />}
      {!locked && <p className="sanctuary-controls-hint">WASD / arrow keys to move · E to interact</p>}
    </section>
  )
}

type RoomProps = {
  room: SanctuaryRoom
  opened: boolean
  records?: GalleryRecord[]
  locked: boolean
  keys: Keys
  spawn: { x: number; z: number }
  onPosition: (x: number, z: number) => void
  onInteract: () => void
}

function Room3D({ room, opened, records, locked, keys, spawn, onPosition, onInteract }: RoomProps) {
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

// The same labels identify the evidence and safe feed from either camera.
function roomSigns(room: SanctuaryRoom, opened: boolean, records?: GalleryRecord[]): [string, number, number, number][] {
  if (room === 'convergence') {
    const label = (id: GalleryRecord, name: string = galleryNotes[id].title) =>
      records?.includes(id) ? '✓ ' + name : name
    return [
      [label('roots'), -5.7, 1.65, -1.35], [label('spill'), -5.7, 2, -11.35],
      [label('lower'), 5.65, 1.55, -6.75], [label('cap', 'Sealed return'), 0, 2.45, -5.5],
      [label('basin', 'Basin controls'), 0, 1.95, -15], ['Sanctuary', 0, 2, 6.85],
    ]
  }
  if (room === 'annex') return [
    ['Seli · Ward rolls', 3.1, 2.1, -4.6], ['Tally · 44', -3.5, 1.6, -3.8],
  ]
  return [
    ['Crossing return', -5.1, 1.9, 0], ['Capped return', 2.95, 1.55, -8.7],
    ['Service feed', 0, 2.4, -9.8],
    ...(opened ? [['Flood marks', -5.1, 1.6, -3.35] as [string, number, number, number]] : []),
  ]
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

// Inlays use the same footprint and orientation on the stonework in both views.
function galleryDetails() {
  const pieces: { x: number; y: number; z: number; w: number; h: number; d: number; color: string; angle: number }[] = []
  const add = (x: number, y: number, z: number, w: number, h: number, d: number, color: string, angle = 0) =>
    pieces.push({ x, y, z, w, h, d, color, angle })
  const brass = '#e8b767'
  add(-5.98, .62, 0, 1.4, .08, 3.8, '#523c2b')
  add(-6, .71, 0, .12, .11, 3.6, '#c6b884')
  for (const side of [-1, 1]) {
    for (const z of [-1.2, -.45, .3, 1.05]) add(-6 + side * .28, .73, z, .18, .12, .84, '#adc780', side * .76)
    add(0, 1.33, -5, .28, .22, 4.2, brass, side * .785)
    add(5.98 + side * .65, .72, -5, .16, .45, 4.9, '#96865e')
  }
  add(0, 1.23, -5, 2.95, .08, 3, '#283b35')
  add(5.98, .57, -5, 1.2, .1, 4.85, '#40868a')
  add(5.98, .69, -6.2, .78, .14, .18, brass)
  for (let i = 0; i < 6; i++) {
    const height = .15 + i * .15
    add(-5.98, .35 + height / 2, -8.55 - i * .58, 1.6, height, .54, i % 2 ? '#859b8f' : '#acbca7')
    add(5.98, .64, -5.7 + i * .43, .53, .03, .065, '#93cfbe', i % 2 ? .3 : -.3)
  }
  for (const i of [-1, 0, 1]) add(i * .75, 1.04, -14.85, .13, .1, 1.12, brass)
  add(0, 1.06, -14.85, 2.4, .09, .11, brass)
  return pieces
}
const details = galleryDetails().sort((a, b) => a.y - b.y)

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

function Room2D({ room, opened, records, locked, keys, spawn, onPosition, onInteract }: RoomProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  // The live coordinates are initialized on mount and survive puzzle overlays.
  const initial = roomPixel(spawn.x, spawn.z)
  const player = useRef({ ...initial, facingAngle: -Math.PI / 2, walkCycle: 0, isMoving: false, isSprinting: false })
  const latest = useRef({ locked, onPosition, onInteract })
  useEffect(() => { latest.current = { locked, onPosition, onInteract } }, [locked, onPosition, onInteract])
  const blocks = useMemo(() => interiorBlocks(room, opened), [room, opened])

  useEffect(() => {
    const element = canvas.current
    const ctx = element?.getContext('2d')
    if (!element || !ctx) return
    const camera = new Camera2D(ROOM_WIDTH, ROOM_HEIGHT)
    const rects = blocks.map(({ x, z, width, depth }) => ({
      ...roomPixel(x - width / 2, z - depth / 2), width: width * ROOM_METRE, height: depth * ROOM_METRE,
    }))
    const signs = roomSigns(room, opened, records)
    const resize = () => {
      element.width = element.clientWidth
      element.height = element.clientHeight
      camera.resize(element.width, element.height)
    }
    resize()
    const onDown = (event: KeyboardEvent) => {
      if (latest.current.locked || event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLSelectElement || event.target instanceof HTMLTextAreaElement) return
      keys.current[event.code] = true
      if (!event.repeat && event.code === 'KeyE') latest.current.onInteract()
    }
    const onUp = (event: KeyboardEvent) => { keys.current[event.code] = false }
    const blur = () => { keys.current = {} }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    window.addEventListener('blur', blur)
    window.addEventListener('resize', resize)
    let last = gameNow()
    let lastStep = 0
    let frameId: () => void
    const render = (now: number) => {
      const dt = Math.min(.04, (now - last) / 1000)
      last = now
      const p = player.current
      const held = latest.current.locked ? {} : keys.current
      const dx = Number(Boolean(held.KeyD || held.ArrowRight)) - Number(Boolean(held.KeyA || held.ArrowLeft))
      const dy = Number(Boolean(held.KeyS || held.ArrowDown)) - Number(Boolean(held.KeyW || held.ArrowUp))
      const length = Math.hypot(dx, dy)
      p.isMoving = length > 0
      if (length) {
        const scale = 145 * dt / length
        const next = resolveMovement(p, { x: dx * scale, y: dy * scale }, 11, [], rects, ROOM_WIDTH, ROOM_HEIGHT)
        if (Math.hypot(next.x - p.x, next.y - p.y) > .1 && now - lastStep > 340) {
          playFootstep('stone')
          lastStep = now
        }
        p.x = next.x
        p.y = next.y
        p.facingAngle = Math.atan2(dy, dx)
        p.walkCycle += dt * 10
      }
      // Leave space for the HUD and interaction prompt at both ends of the room.
      camera.x = element.width >= ROOM_WIDTH ? (ROOM_WIDTH - element.width) / 2 : p.x - element.width / 2
      camera.y = p.y - element.height * .51
      drawRoom(ctx, camera, blocks, rects, room, opened, signs)
      drawExplorerCharacter(ctx, camera, p)
      latest.current.onPosition(p.x / ROOM_METRE - 8, p.y / ROOM_METRE - 17.5)
      frameId = gameFrame(render)
    }
    frameId = gameFrame(render)
    return () => {
      cancelGameTask(frameId)
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      window.removeEventListener('blur', blur)
      window.removeEventListener('resize', resize)
    }
  }, [keys, room, blocks, opened, records])
  return <canvas className="sanctuary-canvas" ref={canvas} />
}

function drawRoom(
  ctx: CanvasRenderingContext2D, camera: Camera2D, blocks: ReturnType<typeof interiorBlocks>,
  rects: { x: number; y: number; width: number; height: number }[], room: SanctuaryRoom, opened: boolean, signs: ReturnType<typeof roomSigns>,
) {
  ctx.fillStyle = '#142723'
  ctx.fillRect(0, 0, camera.viewportWidth, camera.viewportHeight)
  const local = (x: number, z: number) => camera.worldToScreen(roomPixel(x, z))
  const floor = local(-7.5, room === 'annex' ? -6.3 : -16.25)
  ctx.fillStyle = '#4d5b51'
  ctx.fillRect(floor.x, floor.y, 15 * ROOM_METRE, (7.5 - (room === 'annex' ? -6.3 : -16.25)) * ROOM_METRE)
  ctx.lineWidth = 1
  ctx.strokeStyle = '#39453e'
  for (let x = -7; x <= 7; x += 1) {
    const a = local(x, room === 'annex' ? -6 : -16)
    const b = local(x, 7)
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke()
  }
  for (let z = room === 'annex' ? -6 : -16; z < 8; z++) {
    const a = local(-7, z)
    const b = local(7, z)
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke()
  }
  for (const [i, rectangle] of rects.entries()) {
    const p = camera.worldToScreen(rectangle)
    ctx.fillStyle = tones[blocks[i].material]
    ctx.fillRect(p.x, p.y, rectangle.width, rectangle.height)
    ctx.strokeRect(p.x, p.y, rectangle.width, rectangle.height)
  }
  if (room === 'sanctuary') {
    const walk = local(-1.6, -9.8)
    ctx.fillStyle = '#6c7665'
    ctx.fillRect(walk.x, walk.y, 3.2 * ROOM_METRE, 6.95 * ROOM_METRE)
    ctx.fillStyle = '#cca461'
    for (const x of [-1.75, 1.75]) {
      const rail = local(x, -9.45)
      ctx.fillRect(rail.x - 2, rail.y, 4, 6.4 * ROOM_METRE)
    }
    ctx.fillStyle = opened ? '#a0eec6' : '#ecc477'
    for (const x of [-.45, 0, .45]) {
      const glyph = local(x, -8.6)
      ctx.fillRect(glyph.x - 3, glyph.y - 14, 6, 28)
    }
  }
  if (room === 'convergence') {
    for (const { x, z, w, d, color, angle } of details) {
      const p = local(x, z)
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(-angle)
      ctx.scale(ROOM_METRE, ROOM_METRE)
      ctx.fillStyle = color
      ctx.fillRect(-w / 2, -d / 2, w, d)
      ctx.restore()
    }
  }
  const marks = room === 'convergence' ? galleryStations : room === 'annex' ? ['rack', 'exit'] as const : ['exit', 'gallery', 'tablet', 'console', 'gate'] as const
  for (const id of marks) {
    if ((id === 'gate' || id === 'tablet') && !opened) continue
    const p = local(INTERIOR_STATIONS[id].x, INTERIOR_STATIONS[id].z)
    ctx.fillStyle = opened && (id === 'gate' || id === 'console') ? '#a0eec6' : '#ecc477'
    ctx.beginPath(); ctx.arc(p.x, p.y, 6, 0, Math.PI * 2); ctx.fill()
  }
  for (const [x, z] of roomGuides[room]) {
    const p = local(x, z)
    ctx.fillStyle = '#eabe72'
    ctx.fillRect(p.x - 7, p.y, 5, 4)
    ctx.fillRect(p.x + 2, p.y, 5, 4)
  }
  if (room === 'annex') {
    for (let i = 0; i < 3; i++) {
      const p = local(2.2 + i * .72, -5.1)
      ctx.fillStyle = '#db9b53'
      ctx.fillRect(p.x - 8, p.y - 5, 16, 10)
      const vessel = local(-4.1 + i * .55, -3.8)
      ctx.fillStyle = '#c2a685'
      ctx.beginPath(); ctx.arc(vessel.x, vessel.y, 7, 0, Math.PI * 2); ctx.fill()
    }
  } else if (room === 'sanctuary') {
    const p = local(3.8, -7.1)
    ctx.strokeStyle = '#322726'
    ctx.lineWidth = 4
    ctx.beginPath(); ctx.moveTo(p.x - 30, p.y - 40); ctx.lineTo(p.x + 4, p.y - 12)
    ctx.lineTo(p.x - 5, p.y + 6); ctx.lineTo(p.x + 22, p.y + 38); ctx.stroke()
  }
  ctx.save()
  ctx.font = 'bold 12px sans-serif'
  ctx.textAlign = 'center'
  for (const [text, x, , z] of signs) {
    const p = local(x, z)
    const width = ctx.measureText(text).width + 14
    if (p.x < 0 || p.x > camera.viewportWidth) continue
    const center = Math.max(width / 2 + 3, Math.min(camera.viewportWidth - width / 2 - 3, p.x))
    const top = p.y + (room === 'annex' ? -49 : 6)
    ctx.fillStyle = '#172822'
    ctx.fillRect(center - width / 2, top, width, 21)
    ctx.fillStyle = '#ffe8b5'
    ctx.fillText(text, center, top + 15)
  }
  ctx.restore()
}
