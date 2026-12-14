import type { SanctuaryProgress } from '../sanctuary/sanctuaryProgress.ts'
import { readBasin } from '../sanctuary/basin.ts'
import { sanitizeRecords } from '../sanctuary/convergence.ts'

export const FINAL_QUEST = 'quest_basin_convergence'
export const FINAL_SITE = 'site_basin_convergence'
export const CROSSING_RECORD = 'history_crossing_record'
export const account = {
  title: 'The Great Silence · The Crossing Record',
  observed: 'The roots are drinking. Water steps down the spillway and lifts the reed float in the lower channel. The bronze bands on the fractured return are still dry.',
  recorded: 'Deep shifts cracked the central return. The wardens sent the last safe flow to the evacuation crossing. Seli received every listed group at the high crossing. Under Nera’s order the wardens sealed the core from within and left a dry way out.',
  inferred: 'I think the silence begins where the keepers left their desks. The last marks here are a way to start the water safely again. The record ends at the crossing. I do not know where the people went from there.',
}

export type Presentation = 'epilogue_pending' | 'credits_pending' | 'seen'
export interface Ending {
  version: 1
  outcome: 'living_water'
  presentation: Presentation
}

export function readEnding(raw: unknown): Ending | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return
  const { version, outcome, presentation } = raw as Partial<Ending>
  if (version !== 1 || outcome !== 'living_water' ||
    (presentation !== 'epilogue_pending' && presentation !== 'credits_pending' && presentation !== 'seen')) return
  return { version, outcome, presentation }
}

// A previous milestone may have a valid released board and no terminal fields.
export function advanceEnding(progress: SanctuaryProgress, presentation: Presentation): SanctuaryProgress | null {
  if (!progress.completed || !sanitizeRecords(progress.records).includes('basin') || !readBasin(progress.basin)?.solved) return null
  const previous = progress.ending?.presentation
  if (!previous && presentation !== 'epilogue_pending') return null
  if (previous && (presentation === 'epilogue_pending' || previous === 'seen' || previous === presentation)) return null
  return { ...progress, ending: { version: 1, outcome: 'living_water', presentation } }
}
