import { createInitialStoryState, isValidChapterId } from './storyManager.ts'
import type { ChapterId, ChapterState, StoryProgressState } from './storyTypes.ts'

const VALID_CHAPTER_STATES: ChapterState[] = [
  'locked',
  'available',
  'started',
  'in_progress',
  'completed',
]

export function sanitizeStoryState(raw: unknown): StoryProgressState {
  const base = createInitialStoryState()
  if (!raw || typeof raw !== 'object') return base

  const candidate = raw as Partial<StoryProgressState>
  const chapters: Record<ChapterId, ChapterState> = { ...base.chapters }

  if (candidate.chapters && typeof candidate.chapters === 'object') {
    for (const key of Object.keys(chapters) as ChapterId[]) {
      const val = candidate.chapters[key]
      if (val && VALID_CHAPTER_STATES.includes(val)) {
        chapters[key] = val
      }
    }
  }

  return {
    currentChapterId: isValidChapterId(candidate.currentChapterId)
      ? candidate.currentChapterId
      : base.currentChapterId,
    chapters,
    triggeredEvents: Array.isArray(candidate.triggeredEvents)
      ? candidate.triggeredEvents
      : base.triggeredEvents,
    discoveredInscriptions: Array.isArray(candidate.discoveredInscriptions)
      ? candidate.discoveredInscriptions
      : base.discoveredInscriptions,
    unlockedCodexIds: Array.isArray(candidate.unlockedCodexIds)
      ? Array.from(new Set([...base.unlockedCodexIds, ...candidate.unlockedCodexIds]))
      : base.unlockedCodexIds,
    viewedCinematics: Array.isArray(candidate.viewedCinematics)
      ? candidate.viewedCinematics
      : base.viewedCinematics,
    unlockedMemories: Array.isArray(candidate.unlockedMemories)
      ? candidate.unlockedMemories
      : base.unlockedMemories,
    openingCinematicCompleted: Boolean(candidate.openingCinematicCompleted),
  }
}
