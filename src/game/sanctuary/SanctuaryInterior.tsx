import { cancelGameTask, gameFrame, gameNow } from '../expeditionClock'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Camera2D } from '../engine/camera'
import { resolveMovement } from '../engine/collision'
import { drawExplorerCharacter } from '../engine/forestRenderer'
import { SceneBoundary } from '../settings/SceneBoundary'
import type { GraphicsIssue } from '../settings/graphicsSupport'
import TempleTouchControls from '../temple/TempleTouchControls'
import { playFootstep } from '../audioSynth'
import {
  galleryStations, getInteriorStation, interiorBlocks, interiorSpawn, INTERIOR_STATIONS,
  ROOM_HEIGHT, ROOM_METRE, ROOM_WIDTH, roomGuides, roomPixel, type SanctuaryStation,
} from './sanctuaryLayout'
import { sanctuaryObjective, type SanctuaryProgress, type SanctuaryRoom } from './sanctuaryProgress'
import { details, roomSigns, tones, type RoomProps } from './sanctuaryRoomShared'
import './Sanctuary.css'

// The 3D room (and the physics engine it needs) loads on first use; a failed load throws inside the
// scene boundary below and takes the same 2D fallback as any graphics failure.
const Room3D = lazy(() => import('./SanctuaryRoom3D'))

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
          <Suspense fallback={<p className="scene-chunk-loading" role="status">Preparing the 3D scene…</p>}><Room3D room={room} records={progress.records} opened={progress.completed} locked={locked} keys={keys} spawn={spawn} onPosition={frame} onInteract={interact} /></Suspense>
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
