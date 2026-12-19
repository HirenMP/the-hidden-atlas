import { useEffect, useState } from 'react'
import { cancelGameTask, gameTimeout } from '../game/expeditionClock'
import { CLASS_LABEL, describeDiscovery, newlyRecorded, noticeFor, type NoticeGroup } from '../game/discovery/discovery'
import type { StoryProgressState } from '../game/story/storyTypes'
import { getRecordedRecords } from './journal/journalData'
import { topModalDialog } from './useGameDialog'
import './DiscoveryNotice.css'

/** Routine notices step aside after this much unpaused play time; a major one waits for the player. */
export const ROUTINE_NOTICE_MS = 8000

/** True while anything modal or cinematic owns the screen. The notice never sits behind one. */
function screenBusy(): boolean {
  return Boolean(document.querySelector('.cinematic-overlay-root') || topModalDialog())
}

interface DiscoveryNoticeProps {
  story: StoryProgressState
  /** Gameplay is running: not paused, not on Home, not in an ending page. */
  active: boolean
  onInspect: (recordId: string) => void
}

/**
 * Non-modal "recorded in the Journal" notice. Derived only from records that have just entered
 * StoryProgressState.unlockedCodexIds during this session; restored or reloaded records never
 * raise one. It never pauses play, takes focus or grants anything. Inspect opens the record in
 * the Journal; play is suspended while it is open and continues where it was when it closes.
 */
export default function DiscoveryNotice({ story, active, onInspect }: DiscoveryNoticeProps) {
  const [seen, setSeen] = useState<readonly string[]>(story.unlockedCodexIds)
  const [queue, setQueue] = useState<NoticeGroup[]>([])
  const [clear, setClear] = useState(false)
  const [hold, setHold] = useState(false)

  // Adjust state while rendering when the recorded list changes (no effect round-trip).
  if (seen !== story.unlockedCodexIds) {
    const added = noticeFor(newlyRecorded(seen, story.unlockedCodexIds))
    setSeen(story.unlockedCodexIds)
    if (added) setQueue((q) => [...q, added])
  }

  const pending = queue.length > 0
  useEffect(() => {
    if (!pending || !active) return
    const check = () => setClear(!screenBusy())
    const first = requestAnimationFrame(check)
    const id = window.setInterval(check, 300)
    return () => { cancelAnimationFrame(first); window.clearInterval(id); setClear(false) }
  }, [pending, active])

  const group = active && clear ? queue[0] : undefined
  const record = group ? getRecordedRecords(story).find((r) => r.id === group.primary) : undefined
  const discovery = record ? describeDiscovery(record.id) : undefined

  // The live region exists before the notice appears, so the change is announced once.
  const announced = group && record
    ? `Recorded in the Journal: ${record.title}${group.ids.length > 1 ? ` and ${group.ids.length - 1} more` : ''}.`
    : ''

  // Routine notices leave after ROUTINE_NOTICE_MS of play; game time stops while paused.
  useEffect(() => {
    if (!group || group.major || hold) return
    const timer = gameTimeout(() => setQueue((q) => (q[0] === group ? q.slice(1) : q)), ROUTINE_NOTICE_MS)
    return () => cancelGameTask(timer)
  }, [group, hold])

  const dismiss = () => {
    setHold(false)
    setQueue((q) => q.slice(1))
  }

  return (
    <>
      <div className="dx-sr" role="status" aria-live="polite">{announced}</div>
      {group && record && discovery && (
        <aside
          className={`dx-notice${group.major ? ' dx-notice--major' : ''}`}
          aria-label={group.major ? 'Major discovery recorded' : 'Record entered in the Journal'}
          onMouseEnter={() => setHold(true)}
          onMouseLeave={() => setHold(false)}
          onFocus={() => setHold(true)}
          onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHold(false) }}
        >
          <p className="dx-notice__eyebrow">
            {group.major ? 'Major discovery' : 'Recorded in the Journal'} · {CLASS_LABEL[discovery.cls]}
          </p>
          <p className="dx-notice__title">
            <span className="dx-notice__cat">{record.catalogueId}</span> {record.title}
          </p>
          {group.ids.length > 1 && (
            <p className="dx-notice__more">
              and {group.ids.length - 1} more {group.ids.length === 2 ? 'record' : 'records'} entered
            </p>
          )}
          <div className="dx-notice__actions">
            <button type="button" className="dx-notice__btn dx-notice__btn--primary" onClick={() => {
              const id = group.primary
              dismiss()
              onInspect(id)
            }}>
              Inspect
            </button>
            <button type="button" className="dx-notice__btn" onClick={dismiss}>
              {group.major ? 'Later' : 'Dismiss'}
            </button>
          </div>
          {queue.length > 1 && <p className="dx-notice__more">{queue.length - 1} more waiting</p>}
        </aside>
      )}
    </>
  )
}
