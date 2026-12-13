import { CELESTIAL_OBSERVATORY_POS_3D, getTerrainHeight3D } from '../engine/WorldCoords.ts'
import type { StoryProgressState } from '../story/storyTypes.ts'

export const OBSERVATORY_VIEWPOINT = 'viewpoint_celestial_observatory'
export const SURVEY_CHART_ID = 'codex_silent_meridian_chart'
export const SURVEY_CHART_TITLE = 'The Silent Meridian Survey Chart'
export const SURVEY_CHART_LOCATION = 'Cloudspire Ridge · Celestial Observatory'
export const SURVEY_CHART_ALT = 'Two lines carry the same three-notch mark. The seasonal line ends at the Skyfall Gauge. The survey line runs northwest from the Observatory at 315 degrees and has no marked endpoint.'
export const SURVEY_INSCRIPTION = [
  'THE SILENT MERIDIAN',
  'FIXED NORTH · OBSERVATORY DATUM',
  'SEASON RING · SKYFALL GAUGE',
  'FIXED RING · SURVEY BEARING 315°',
  'DESTINATION · UNMARKED',
] as const

export const CABINET_BASE = [-4.70, 0.19, 1.00] as const
export const CABINET_SIZE = [0.90, 1.20, 1.90] as const
export const DECK_COLLISION_Y = 0.12
const OBSERVATORY_Y = getTerrainHeight3D(
  CELESTIAL_OBSERVATORY_POS_3D.x, CELESTIAL_OBSERVATORY_POS_3D.z,
)
const INST_FRONT_X = CELESTIAL_OBSERVATORY_POS_3D.x + CABINET_BASE[0] + CABINET_SIZE[0] / 2
const INST_CENTER_Z = CELESTIAL_OBSERVATORY_POS_3D.z + CABINET_BASE[2]

export function inSurveyRange(feet: { x: number; y: number; z: number }): boolean {
  // Allow the sub-millimeter Float32 rounding in Rapier's world position.
  const tolerance = 1e-5
  return feet.x >= INST_FRONT_X &&
    Math.abs(feet.y - (OBSERVATORY_Y + DECK_COLLISION_Y)) <= 0.55 + tolerance &&
    Math.hypot(feet.x - INST_FRONT_X, feet.z - INST_CENTER_Z) <= 1.65 + tolerance
}

export function isSurveyAvailable(story?: StoryProgressState): boolean {
  return !!story && story.chapters.chapter_2 === 'completed' && story.chapters.chapter_3 !== 'locked'
}

export interface SurveyAlignment {
  mirrorA: number
  mirrorB: number
}

export const INITIAL_ALIGNMENT: SurveyAlignment = { mirrorA: 4, mirrorB: 0 }
const DETENTS = 8

export function sanitizeSurveyAlignment(raw: unknown): SurveyAlignment | undefined {
  if (!raw || typeof raw !== 'object') return undefined
  const { mirrorA, mirrorB } = raw as Partial<SurveyAlignment>
  const valid = (value: unknown): value is number =>
    typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < DETENTS
  return valid(mirrorA) && valid(mirrorB) ? { mirrorA, mirrorB } : undefined
}

export function stepDetent(detent: number, step: -1 | 1): number {
  return (detent + step + DETENTS) % DETENTS
}

export function normalAngle(detent: number): number {
  return detent * Math.PI / DETENTS
}

type Point = readonly [u: number, v: number]
type Mirror = keyof SurveyAlignment
type Target = Mirror | 'receiver' | 'edge'

export const EMITTER: Point = [-3, -1]
export const MIRRORS: Record<Mirror, Point> = { mirrorA: [-1, -1], mirrorB: [-1, 2] }
export const RECEIVER: Point = [1, 4]
export const BOARD_CENTER: Point = [-1, 1.5]
export const BOARD_SCALE = 0.14
export const TRAY_WIDTH = 1.20
export const TRAY_DEPTH = 0.84
const halfU = TRAY_WIDTH / (2 * BOARD_SCALE)
const halfV = TRAY_DEPTH / (2 * BOARD_SCALE)
export const BOARD_MIN: Point = [BOARD_CENTER[0] - halfU, BOARD_CENTER[1] - halfV]
export const BOARD_MAX: Point = [BOARD_CENTER[0] + halfU, BOARD_CENTER[1] + halfV]

const MIRROR_HALF_LENGTH = 0.36
const RECEIVER_HALF_WIDTH = 0.24
const EPSILON = 1e-6

interface Surface {
  id: Target
  start: Point
  end: Point
  normal?: Point
}

function surface(id: Target, center: Point, angle: number, halfLength: number): Surface {
  const normal: Point = [Math.cos(angle), Math.sin(angle)]
  const du = -normal[1] * halfLength
  const dv = normal[0] * halfLength
  return { id, start: [center[0] - du, center[1] - dv], end: [center[0] + du, center[1] + dv], normal }
}

export function mirrorSurface(id: Mirror, detent: number): Surface {
  return surface(id, MIRRORS[id], normalAngle(detent), MIRROR_HALF_LENGTH)
}

export const RECEIVER_SURFACE = surface('receiver', RECEIVER, Math.PI / 4, RECEIVER_HALF_WIDTH)
const boardCorners: Point[] = [BOARD_MIN, [BOARD_MAX[0], BOARD_MIN[1]], BOARD_MAX, [BOARD_MIN[0], BOARD_MAX[1]]]
const edges: Surface[] = boardCorners.map((start, i) => ({
  id: 'edge', start, end: boardCorners[(i + 1) % boardCorners.length],
}))

const cross = (a: Point, b: Point) => a[0] * b[1] - a[1] * b[0]

function intersect(origin: Point, direction: Point, { start, end }: Surface): number | null {
  const side: Point = [end[0] - start[0], end[1] - start[1]]
  const offset: Point = [start[0] - origin[0], start[1] - origin[1]]
  const denominator = cross(direction, side)
  if (Math.abs(denominator) <= EPSILON) {
    // A ray lying along a mirror face stops at its near endpoint.
    if (Math.abs(cross(offset, direction)) > EPSILON) return null
    const near = offset[0] * direction[0] + offset[1] * direction[1]
    const far = near + side[0] * direction[0] + side[1] * direction[1]
    return Math.min(near, far) > EPSILON ? Math.min(near, far) : null
  }
  const distance = cross(offset, side) / denominator
  const fraction = cross(offset, direction) / denominator
  return distance > EPSILON && fraction >= -EPSILON && fraction <= 1 + EPSILON ? distance : null
}

export interface BeamSegment {
  from: Point
  to: Point
  hit: Target
}

export function traceSurveyBeam(alignment: SurveyAlignment) {
  const surfaces = [
    mirrorSurface('mirrorA', alignment.mirrorA),
    mirrorSurface('mirrorB', alignment.mirrorB),
    RECEIVER_SURFACE,
    ...edges,
  ]
  const segments: BeamSegment[] = []
  let start = EMITTER
  let origin = EMITTER
  let direction: Point = [1, 0]

  for (let bounce = 0; bounce <= 2; bounce++) {
    let nearest: Surface | undefined
    let distance = Infinity
    for (const candidate of surfaces) {
      const hit = intersect(origin, direction, candidate)
      if (hit !== null && hit < distance) {
        nearest = candidate
        distance = hit
      }
    }
    if (!nearest) break
    const point: Point = [origin[0] + distance * direction[0], origin[1] + distance * direction[1]]
    segments.push({ from: start, to: point, hit: nearest.id })
    const normal = nearest.normal
    if (nearest.id === 'receiver' || !normal) break

    const dot = direction[0] * normal[0] + direction[1] * normal[1]
    if (Math.abs(dot) <= EPSILON) break
    const du = direction[0] - 2 * dot * normal[0]
    const dv = direction[1] - 2 * dot * normal[1]
    const length = Math.hypot(du, dv)
    direction = [du / length, dv / length]
    start = point
    origin = [point[0] + EPSILON * direction[0], point[1] + EPSILON * direction[1]]
  }

  const reachedMirrorB = segments[0]?.hit === 'mirrorA' && segments[1]?.hit === 'mirrorB'
  return { segments, reachedMirrorB, solved: reachedMirrorB && segments[2]?.hit === 'receiver' }
}

export type SurveyBeam = ReturnType<typeof traceSurveyBeam>
