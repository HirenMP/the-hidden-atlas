import type { RefObject } from 'react'
import { galleryNotes, type GalleryRecord } from './convergence'
import type { SanctuaryRoom } from './sanctuaryProgress'

// Shared by the 2D and 3D Sanctuary rooms: one source for materials, signs and inlays in either view.
export const tones = { stone: '#475348', rail: '#6c7360', bronze: '#946b42' }
export type Keys = RefObject<Record<string, boolean>>

export type RoomProps = {
  room: SanctuaryRoom
  opened: boolean
  records?: GalleryRecord[]
  locked: boolean
  keys: Keys
  spawn: { x: number; z: number }
  onPosition: (x: number, z: number) => void
  onInteract: () => void
}

// The same labels identify the evidence and safe feed from either camera.
export function roomSigns(room: SanctuaryRoom, opened: boolean, records?: GalleryRecord[]): [string, number, number, number][] {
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
export const details = galleryDetails().sort((a, b) => a.y - b.y)
