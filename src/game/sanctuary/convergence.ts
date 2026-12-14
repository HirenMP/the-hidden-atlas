import type { SanctuaryProgress } from './sanctuaryProgress.ts'

export const inspections = {
  roots: {
    title: 'Root beds', mark: 'Forked leaf', state: 'Dry',
    detail: 'Pale root tips follow the grooves of a clay trough. The last damp line ends a hand’s breadth short of them.',
    lesson: 'The beds need a steady trickle. Diverting the entire feed downstream would leave these roots dry again.',
    direction: 'west wall near the entrance',
  },
  spill: {
    title: 'Spillway', mark: 'Three steps', state: 'Clear, no flow',
    detail: 'A stripe of reed stems hangs above the top step. Below it, someone swept every stair clear of silt.',
    lesson: 'The steps carry excess water away as soon as the feed rises. A closed spillway would send the surge across the beds.',
    direction: 'northwest steps',
  },
  lower: {
    title: 'Lower channel', mark: 'Twin waves', state: 'Standing water',
    detail: 'A reed float rests against the upstream bar. Its cord has left a long polished streak on the downstream rail.',
    lesson: 'A pool alone cannot move the float. The lower wards need a continuous current even while the beds drink and the spillway runs.',
    direction: 'east wall',
  },
  cap: {
    title: 'Central return', mark: 'Crossed bands', state: 'Sealed',
    detail: 'A fracture cuts across the old pipe. Two bronze bands bridge it, stamped with the seal on Nera’s closing order.',
    lesson: 'Seli counted all three ward seals at the high crossing. Nera ordered this damaged line kept shut. It stays disconnected from the three safe outlets.',
    direction: 'centre, south face of the bronze cap',
  },
} as const
export type Inspection = keyof typeof inspections
export const inspectionIds = Object.keys(inspections) as Inspection[]
export const convergenceNote = 'Three cuts share a single waterline. One layout must feed the roots, carry the overflow and sustain the lower current at the same time. Turning one route off to serve another breaks the balance. The central return stays sealed.'
export const galleryNotes = {
  ...inspections,
  basin: { title: 'One waterline', detail: 'Three marks meet on the rim of the basin controls.', lesson: convergenceNote },
}
export type GalleryRecord = keyof typeof galleryNotes
export type GalleryAction = GalleryRecord | 'gate' | 'back'
export const galleryCodex = (id: GalleryRecord) => 'codex_convergence_' + id

export function sanitizeRecords(value: unknown): GalleryRecord[] {
  if (!Array.isArray(value)) return []
  const records: GalleryRecord[] = inspectionIds.filter(id => value.includes(id))
  if (records.length === inspectionIds.length && value.includes('basin')) records.push('basin')
  return records
}

export function galleryObjective(records: GalleryRecord[]) {
  const next = inspectionIds.find(id => !records.includes(id))
  if (next) return `${records.length}/4 · ${inspections[next].title} — ${inspections[next].direction}.`
  return records.includes('basin') ? 'Basin checkpoint saved · Open Basin Convergence at the north controls.' : '4/4 · Compare the marks at the north basin controls.'
}

// Only the owning session publishes this candidate after its write succeeds.
export function galleryStep(progress: SanctuaryProgress, action: GalleryAction): SanctuaryProgress | null {
  if (!progress.completed) return null
  const records = progress.records ?? []
  if (action === 'gate') {
    if (progress.room !== 'sanctuary') return null
    return { ...progress, room: 'convergence', checkpoint: records.includes('basin') ? 'basin' : 'entry', records }
  }
  if (progress.room !== 'convergence') return null
  if (action === 'back') return { ...progress, room: 'sanctuary', checkpoint: 'gate' }
  if (records.includes(action) || (action === 'basin' && !inspectionIds.every(id => records.includes(id)))) return null
  return { ...progress, records: [...records, action], checkpoint: action }
}
