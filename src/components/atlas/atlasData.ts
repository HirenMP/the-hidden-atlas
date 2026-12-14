import type { StoryProgressState, ChapterId } from '../../game/story/storyTypes'
import type { Location } from '../../types/game'

/**
 * Presentation-only helpers for the Atlas navigation screens.
 * Nothing here is persisted and nothing here changes progression.
 */

/** Master plan §3.4 — every record in the atlas declares what kind of claim it is. */
export type RecordBasis = 'documented' | 'tradition' | 'literary' | 'disputed' | 'unverified' | 'fiction'

export const RECORD_BASIS_LABEL: Record<RecordBasis, string> = {
  documented: 'Documented history',
  tradition: 'Living tradition',
  literary: 'Ancient literary account',
  disputed: 'Disputed interpretation',
  unverified: 'Unverified modern claim',
  fiction: 'Fiction · project canon',
}

/** Navigation hierarchy (master plan §3.2). Only the levels that exist today are interactive. */
export const ATLAS_HIERARCHY = ['Atlas', 'Continent', 'Region', 'Location', 'Mission', 'Discovery'] as const

/**
 * Locations whose legacy survey-site record (`FOREST_SITES`) describes the same place, so a map
 * position can be plotted honestly. Location 4 shares a site id with a different name ("The Primordial
 * Sanctuary") and locations 5–6 have no site, so they are listed but never given an invented position.
 */
export const PLOTTED_LOCATION_IDS: readonly number[] = [1, 2, 3]

/** Location N completes with its matching chapter (mirrors the unlock chain in campaignProgress.ts). */
const LOCATION_CHAPTER: Record<number, ChapterId> = {
  1: 'chapter_1', 2: 'chapter_2', 3: 'chapter_3', 4: 'chapter_4', 5: 'chapter_5', 6: 'final_chapter',
}

export function getCompletedLocationIds(story?: StoryProgressState): number[] {
  if (!story) return []
  return Object.entries(LOCATION_CHAPTER)
    .filter(([, chapter]) => story.chapters[chapter] === 'completed')
    .map(([id]) => Number(id))
}

/** First available, unfinished location; falls back to the last available one. */
export function getCurrentLocationId(locations: Location[], completed: number[]): number | null {
  const open = locations.filter((l) => l.unlocked)
  const next = open.find((l) => !completed.includes(l.id))
  return (next ?? open[open.length - 1])?.id ?? null
}

export type LocationStatus = 'completed' | 'available' | 'unavailable'
export function locationStatus(location: Location, completed: number[]): LocationStatus {
  if (!location.unlocked) return 'unavailable'
  return completed.includes(location.id) ? 'completed' : 'available'
}
export const STATUS_LABEL: Record<LocationStatus, string> = {
  completed: 'Completed',
  available: 'Available',
  unavailable: 'Not yet reached',
}
