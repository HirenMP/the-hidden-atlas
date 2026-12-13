import { readGameSave, saveGame, SAVE_KEY, type TidelineSaveData } from './saveManager.ts'

export const SAVE_LOCK_NAME = `${SAVE_KEY}:writer`

export interface SaveSession {
  initialSave: TidelineSaveData | null
  write: (data: TidelineSaveData) => boolean
  release: () => void
}

export type SaveSessionIssue = 'invalid' | 'read_failed' | 'locking_unavailable' | 'handoff_failed'

export function waitForSaveSession(
  onAcquired: (session: SaveSession) => void,
  onBlocked: (issue: SaveSessionIssue) => void,
): () => void {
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
      if (result.status === 'read_failed' || result.status === 'invalid') return result.status

      let held = true
      const ownership = new Promise<void>((resolve) => {
        release = () => {
          held = false
          resolve()
        }
      })

      try {
        onAcquired({
          initialSave: result.status === 'loaded' ? result.save : null,
          write: (data) => held && saveGame(data),
          release,
        })
        await ownership
      } finally {
        release()
      }
    })
  }

  void acquire().then(
    (issue) => { if (issue && !pending.signal.aborted) onBlocked(issue) },
    () => { if (!pending.signal.aborted) onBlocked('handoff_failed') },
  )

  return () => {
    pending.abort()
    release()
  }
}
