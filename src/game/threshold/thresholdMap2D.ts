import type { Camera2D } from '../engine/camera'
import { drawExplorerCharacter } from '../engine/forestRenderer'
import { BLACKWATER_BASIN_POS_3D, HOLLOW_LABYRINTH_POS_3D } from '../engine/WorldCoords'
import {
  FOREST_APPROACH_POINT, getThresholdTargets, LOCAL_HEIGHT, LOCAL_SCALE, LOCAL_WIDTH, THRESHOLD_STATIONS, THRESHOLD_STATION_IDS,
  toThresholdMap,
} from './thresholdWorld'
import type { ThresholdProgress } from './thresholdProgress'

export const THRESHOLD_PATHS: [number, number][][] = [
  [[-40,148],[-42,175],[-45,193],[-69,197],[-92,208],[-102,224],[-79,238],[-64,238],[-53.4,238],[-41,235],[-19,222.2],[0,229],[24,238]],
  [[-41,235],[-35,251],[-34,256]],
]
const SURFACE_APPROACH = [
  { x: 920, y: 1680 }, { x: 920, y: 1740 }, { x: 952, y: 1835 },
  { x: 940, y: 1950 }, { x: 935, y: 2110 }, FOREST_APPROACH_POINT,
]

function distanceToSection(x: number, y: number, start: {x: number; y: number}, end: {x: number; y: number}) {
  const dx = end.x - start.x
  const dy = end.y - start.y
  const t = Math.max(0, Math.min(1, ((x - start.x) * dx + (y - start.y) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(x - start.x - t * dx, y - start.y - t * dy)
}

export function isOnSouthernApproach(x: number, y: number, radius: number) {
  return SURFACE_APPROACH.slice(1).some((end, index) =>
    distanceToSection(x, y, SURFACE_APPROACH[index], end) < 42 + radius,
  )
}

export function drawSouthernApproach(ctx: CanvasRenderingContext2D, camera: Camera2D) {
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.beginPath()
  SURFACE_APPROACH.forEach((point, index) => {
    const { x, y } = camera.worldToScreen(point)
    if (!index) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.strokeStyle = '#252d20'
  ctx.lineWidth = 64
  ctx.stroke()
  ctx.strokeStyle = '#75694d'
  ctx.lineWidth = 42
  ctx.stroke()
  ctx.strokeStyle = '#8b805e'
  ctx.lineWidth = 18
  ctx.stroke()
  ctx.restore()
}

const pond = BLACKWATER_BASIN_POS_3D
const pondTiles = toThresholdMap(pond.x, pond.z)
const stones = [
  { x: -47.6, z: 178, radius: 8 }, { x: -36.4, z: 178, radius: 8 },
  { x: -75, z: 205, radius: 8 }, { x: -64, z: 204, radius: 9 },
  { x: -21, z: 227, radius: 9 }, { x: -13, z: 232, radius: 12 },
  { x: -36.5, z: 260, radius: 9 }, { x: -31, z: 260, radius: 9 },
  { x: 20, z: 245, radius: 10 }, { x: 27, z: 245, radius: 12 },
].map(({ x, z, radius }) => ({ ...toThresholdMap(x, z), radius }))

export const THRESHOLD_STONE_COLLIDERS = stones
export const THRESHOLD_POOL_COLLIDERS = [
  { x: pondTiles.x - 35, y: pondTiles.y - 51, width: 70, height: 31 },
  { x: pondTiles.x - 35, y: pondTiles.y + 20, width: 70, height: 31 },
]

const trees = Array.from({ length: 95 }, (_, i) => ({
  x: 15 + (i * 241) % (LOCAL_WIDTH - 30),
  y: 15 + (i * 419) % (LOCAL_HEIGHT - 30),
  radius: 9 + (i % 5) * 2,
})).filter(({ x, y }) =>
  THRESHOLD_PATHS.every((path) => path.every(([a,b], i) => {
    const [c,d] = path[Math.max(0, i - 1)]
    const start = toThresholdMap(a, b)
    const end = toThresholdMap(c, d)
    return distanceToSection(x, y, start, end) > 36
  })) && THRESHOLD_STATION_IDS.every((id) => {
    const pos = THRESHOLD_STATIONS[id].position
    const mark = toThresholdMap(pos.x, pos.z)
    return Math.hypot(x - mark.x, y - mark.y) > 36
  }),
)

export const THRESHOLD_TREE_COLLIDERS = trees.map(({ x, y }) => ({ x, y, radius: 8 }))

export function drawThresholdMap(
  ctx: CanvasRenderingContext2D,
  camera: Camera2D,
  player: Parameters<typeof drawExplorerCharacter>[2],
  progress: ThresholdProgress,
  southernTarget?: 'catacombs' | 'sanctuary',
) {
  const local = (x: number, z: number) => camera.worldToScreen(toThresholdMap(x, z))
  ctx.fillStyle = '#172a23'
  ctx.fillRect(0, 0, camera.viewportWidth, camera.viewportHeight)
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  for (const path of THRESHOLD_PATHS) {
    ctx.beginPath()
    for (const [i, [x, z]] of path.entries()) {
      const p = local(x, z)
      if (i === 0) ctx.moveTo(p.x, p.y)
      else ctx.lineTo(p.x, p.y)
    }
    ctx.strokeStyle = '#233e32'
    ctx.lineWidth = 58
    ctx.stroke()
    ctx.strokeStyle = '#716c50'
    ctx.lineWidth = 38
    ctx.stroke()
    ctx.strokeStyle = '#8b8664'
    ctx.lineWidth = 22
    ctx.stroke()
  }

  for (const tree of trees) {
    const pos = camera.worldToScreen(tree)
    ctx.fillStyle = '#243f34'
    ctx.beginPath()
    ctx.arc(pos.x, pos.y, tree.radius + 7, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#385744'
    ctx.beginPath()
    ctx.arc(pos.x - 3, pos.y - 4, tree.radius, 0, Math.PI * 2)
    ctx.fill()
  }

  const basin = camera.worldToScreen(pondTiles)
  ctx.fillStyle = '#304a41'
  ctx.beginPath()
  ctx.ellipse(basin.x, basin.y, 60, 62, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#122e32'
  ctx.beginPath()
  ctx.ellipse(basin.x, basin.y, 55, 58, 0, 0, Math.PI * 2)
  ctx.fill()
  for (let stone = -5; stone <= 5; stone++) {
    ctx.fillStyle = stone === 3 ? '#65575b' : '#8e9480'
    ctx.fillRect(basin.x + stone * 9 - 4, basin.y - 18, 8, 36)
  }
  for (const side of [-1, 1]) {
    ctx.strokeStyle = '#bfd1ac'
    ctx.beginPath()
    ctx.moveTo(basin.x - 37, basin.y + side * 24)
    ctx.lineTo(basin.x + 39, basin.y + side * 24)
    ctx.stroke()
  }

  const grove = local(-72, 202)
  ctx.fillStyle = '#355f43'
  for (const offset of [-16, 0, 16]) {
    ctx.beginPath()
    ctx.arc(grove.x + offset, grove.y + 17, 7, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.strokeStyle = '#b6ae78'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(grove.x - 20, grove.y + 26)
  ctx.lineTo(grove.x + 23, grove.y + 26)
  ctx.stroke()

  for (const stone of stones) {
    const pos = camera.worldToScreen(stone)
    ctx.fillStyle = '#454f46'
    ctx.fillRect(pos.x - stone.radius, pos.y - stone.radius, stone.radius * 2, stone.radius * 2)
    ctx.fillStyle = '#8a9380'
    ctx.fillRect(pos.x - stone.radius, pos.y - stone.radius, stone.radius * 2, 4)
  }

  const targets = getThresholdTargets(progress, southernTarget)
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const id of THRESHOLD_STATION_IDS) {
    const station = THRESHOLD_STATIONS[id]
    const pos = local(station.position.x, station.position.z)
    const recorded = id === 'grove' ? progress.rootFeed : id === 'blackwater' ? progress.emergencySpill
      : id === 'monolith' && progress.completed
    ctx.fillStyle = recorded ? '#56836b' : targets.includes(id) ? '#b8ebbe' : '#9aa98e'
    ctx.beginPath()
    ctx.arc(pos.x, pos.y, 11, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#11261e'
    ctx.font = 'bold 13px system-ui'
    ctx.fillText(recorded ? '✓' : station.glyph, pos.x, pos.y)
    ctx.font = 'bold 11px system-ui'
    ctx.lineWidth = 4
    ctx.strokeStyle = '#142720'
    ctx.strokeText(station.name, pos.x, pos.y - 16)
    ctx.fillStyle = '#ebf7ed'
    ctx.fillText(station.name, pos.x, pos.y - 16)
  }
  const labyrinth = local(HOLLOW_LABYRINTH_POS_3D.x, HOLLOW_LABYRINTH_POS_3D.z)
  ctx.strokeStyle = '#657664'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(labyrinth.x, labyrinth.y, LOCAL_SCALE * 3.5, 0.25, Math.PI * 1.65)
  ctx.stroke()
  ctx.textAlign = 'start'
  ctx.textBaseline = 'alphabetic'
  drawExplorerCharacter(ctx, camera, player)
}
