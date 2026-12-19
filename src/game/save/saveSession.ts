import { SAVE_VERSION, migrateUnderLock, readGameSave, writeSnapshot, type WriteIssue, SAVE_KEY, type TidelineSaveData } from './saveManager.ts'

export const SAVE_LOCK_NAME = `${SAVE_KEY}:writer`

export interface SaveSession {
  initialSave: TidelineSaveData | null
  write: (data: TidelineSaveData) => boolean
  /**
   * Replace only the investigation notes on the checkpoint this writer last stored,
   * leaving every gameplay field byte-for-byte as it was. False without ownership
   * or before the first checkpoint exists.
   */
  writeInvestigation: (investigation: TidelineSaveData['investigation']) => boolean
  lastIssue: () => WriteIssue | undefined
  replaceExpedition: () => SaveSession | null
  release: () => void
}

export type SaveSessionIssue = WriteIssue | 'read_failed' | 'locking_unavailable' | 'handoff_failed'

export function waitForSaveSession(
  onAcquired: (session: SaveSession) => void,
  onBlocked: (issue: SaveSessionIssue, original?: string) => void,
): () => void {
  let original: string | undefined
  const pending = new AbortController()
  let release = () => {}

  async function acquire(): Promise<SaveSessionIssue | undefined> {
    const locks = navigator.locks
    if (!locks) return 'locking_unavailable'

    return locks.request(SAVE_LOCK_NAME, { mode: 'exclusive', signal: pending.signal }, async () => {
      if (pending.signal.aborted) return

      // Hold the browser lock during validation, then publish a writer only
      // for a valid snapshot or a confirmed empty save slot.
      const result = readGameSave()
      if (result.status !== 'missing' && result.status !== 'loaded') return result.status
      let expected: string | null = null
      if (result.status === 'loaded') {
        const migration = migrateUnderLock(result)
        if (!migration.ok) {
          original = result.raw
          return migration.issue
        }
        expected = migration.raw
      }
      let lastIssue: WriteIssue | undefined

      let held = true
      const ownership = new Promise<void>((resolve) => {
        release = () => {
          held = false
          resolve()
        }
      })

      let generation = 0
      const writer = (epoch: number): SaveSession => ({
          replaceExpedition: () => {
            if (!held || epoch !== generation || expected === null) return null
            const outcome = writeSnapshot({
              version: SAVE_VERSION, timestamp: Date.now(), activeScreen: 'world',
              player: { x: 480, y: 480, stamina: 100, xp: 0, level: 1, relics: [] },
              quests: { states: {}, activeQuestId: 'quest_sunken_gate', completedQuestIds: [] },
              discoveredSiteIds: [], unlockedLocationIds: [1],
            }, expected)
            if (!outcome.ok) {
              lastIssue = outcome.issue
              return null
            }
            expected = outcome.raw
            lastIssue = undefined
            return writer(++generation)
          },
          initialSave: epoch === 0 && result.status === 'loaded' ? result.save : null,
          lastIssue: () => lastIssue,
          write: (data) => {
            if (!held || epoch !== generation) return false
            const outcome = writeSnapshot(data, expected)
            if (!outcome.ok) {
              lastIssue = outcome.issue
              return false
            }
            lastIssue = undefined
            expected = outcome.raw
            return true
          },
          writeInvestigation: (investigation) => {
            if (!held || epoch !== generation || expected === null) return false
            const stored = JSON.parse(expected) as TidelineSaveData
            const next: TidelineSaveData = { ...stored, investigation }
            if (investigation === undefined) delete next.investigation
            const outcome = writeSnapshot(next, expected)
            if (!outcome.ok) {
              lastIssue = outcome.issue
              return false
            }
            lastIssue = undefined
            expected = outcome.raw
            return true
          },
          release: () => { if (epoch === generation) release() },
        })
      try {
        onAcquired(writer(generation))
        await ownership
      } finally {
        release()
      }
    })
  }

  void acquire().then(
    (issue) => { if (issue && !pending.signal.aborted) onBlocked(issue, original) },
    () => { if (!pending.signal.aborted) onBlocked('handoff_failed') },
  )

  return () => {
    pending.abort()
    release()
  }
}
