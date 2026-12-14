import { exportSave } from '../game/save/exportSave'
import { useEffect, useState } from 'react'
import App from '../App'
import { locations } from '../data/locations'
import { readGameSave, SAVE_KEY } from '../game/save/saveManager'
import { waitForSaveSession, type SaveSession, type SaveSessionIssue } from '../game/save/saveSession'
import { getCampaignLockReason, restoreCampaignProgress } from '../game/story/campaignProgress'
import { STORY_CHAPTERS } from '../game/story/storyData'
import { getCompletedLocationIds } from './atlas/atlasData'
import AdventureMap from './AdventureMap'

type GateState =
  | { status: 'waiting' }
  | { status: 'blocked'; issue: SaveSessionIssue }
  | { status: 'playing'; session: SaveSession }

const ISSUE_MESSAGE: Record<SaveSessionIssue, string> = {
  invalid: 'The existing save is invalid or unsupported. The data appears damaged or incomplete. Keep a copy and restore a verified backup before retrying.',
  unsupported: 'This save needs a newer or compatible version of The Hidden Atlas. Open that version to continue. Your file has not been replaced.',
  quota: 'Storage is full. Free space without clearing this site’s data, then retry. The last change was not saved.',
  write_failed: 'Storage could not save your progress. Check site permissions or private browsing restrictions, then retry.',
  conflict: 'The save changed outside this session. Retry to load the latest copy before playing.',
  read_failed: 'The save could not be read. Check browser storage access, then retry.',
  locking_unavailable: 'Safe saving is unavailable here. Use a secure browser context that supports Web Locks to play.',
  handoff_failed: 'The save handoff was interrupted. Retry to load the latest saved progress.',
}

export default function SaveSessionGate() {
  const [state, setState] = useState<GateState>({ status: 'waiting' })
  const [original, setOriginal] = useState<string>()
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const stop = waitForSaveSession(
      (session) => { setOriginal(undefined); setState({ status: 'playing', session }) },
      (issue, raw) => {
        if (raw !== undefined) setOriginal(first => first ?? raw)
        setState({ status: 'blocked', issue })
      },
    )
    // A restored back/forward cache document must acquire a new lock and load
    // the current save before mounting a playable game again.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted && event.isTrusted) window.location.reload()
    }
    window.addEventListener('pageshow', onPageShow)
    return () => {
      window.removeEventListener('pageshow', onPageShow)
      stop()
    }
  }, [attempt])

  if (state.status === 'playing') return <App session={state.session}
    onRecovery={(issue) => {
      // Disable lifecycle flushes before unmounting the game.
      state.session.release()
      setState({ status: 'blocked', issue })
    }} />

  return (
    <SavePreview original={original}
      issue={state.status === 'blocked' ? state.issue : undefined}
      onRetry={() => {
        setState({ status: 'waiting' })
        setAttempt((previous) => previous + 1)
      }}
    />
  )
}

function ExportSave({ original }: { original?: string }) {
  const [message, setMessage] = useState('')
  const download = () => {
    try {
      const raw = original ?? window.localStorage.getItem(SAVE_KEY)
      if (raw === null) {
        setMessage('No stored file was found.')
        return
      }
      const file = exportSave(raw)
      const url = URL.createObjectURL(new Blob([file.text], { type: 'application/octet-stream' }))
      const link = document.createElement('a')
      link.download = (original === undefined ? 'tideline-save' : 'tideline-original') + file.suffix
      link.href = url
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 30000)
      setMessage(file.damaged ? 'Damaged text saved as a JSON string. Decode once to recover the original UTF-16 text.' : 'Check your downloads for the save.')
    } catch {
      setMessage('Export unavailable. Check storage and download permissions.')
    }
  }
  return <>
    <button type="button" className="primary-button" onClick={download}>{original === undefined ? 'Export stored save' : 'Export original save'}</button>
    {message && <p role="status">{message}</p>}
  </>
}

function SavePreview({ issue, onRetry, original }: { original?: string; issue?: SaveSessionIssue; onRetry: () => void }) {
  const [result, setResult] = useState(readGameSave)
  const [showMap, setShowMap] = useState(false)

  useEffect(() => {
    let mounted = true
    const sync = (event: StorageEvent) => {
      if (event.key === SAVE_KEY || event.key === null) setResult(readGameSave())
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'KeyM' && !event.repeat) setShowMap((open) => !open)
    }
    window.addEventListener('storage', sync)
    window.addEventListener('keydown', onKeyDown)
    // Re-read after subscribing in case a save arrived during the initial render.
    queueMicrotask(() => {
      if (mounted) setResult(readGameSave())
    })
    return () => {
      mounted = false
      window.removeEventListener('storage', sync)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const save = result.status === 'loaded' ? result.save : null
  const story = save ? restoreCampaignProgress(save).story : undefined
  const chapter = STORY_CHAPTERS.find((item) => item.id === story?.currentChapterId)

  return (
    <div className="home-screen">
      <section className="game-content" aria-label="Shared save preview" style={issue ? { maxHeight: '95dvh', overflowY: 'auto' } : undefined}>
        <h1>Shared save preview</h1>
        {issue ? (
          <>
            <p role="alert">{ISSUE_MESSAGE[issue]}</p>
            <p>Read-only recovery. Retry loads the stored checkpoint. No changes are saved here.</p>
            {original !== undefined && <>
              <p>Export this original before closing or refreshing. Older tabs can overwrite the stored save. Retry uses current storage.</p>
              <ExportSave original={original} />
            </>}
            {result.status !== 'missing' && <ExportSave />}
            {issue !== 'locking_unavailable' && (
              <button type="button" className="primary-button" onClick={onRetry}>Retry loading save</button>
            )}
          </>
        ) : (
          <p role="status">
            Only one tab can play at a time. This tab shows saved progress while it waits. Close the playing tab to free the save.
          </p>
        )}
        {save ? (
          <>
            <p>{chapter?.numberLabel} · {chapter?.title}</p>
            {save.sanctuary?.ending && <p>Forest Basin Campaign complete</p>}
            <p>{save.player.xp} XP</p>
            {save.player.relics.length ? <p>Relics · {save.player.relics.join(', ')}</p> : null}
          </>
        ) : <p>{result.status === 'missing' ? 'No saved game yet.' : 'Saved progress is unavailable.'}</p>}
        {!showMap && (
          <button
            type="button"
            className="primary-button"
            title="Open Forest Expedition Map [M]"
            onClick={() => setShowMap(true)}
          >
            Open Expedition Map
          </button>
        )}
      </section>
      {showMap && (
        <AdventureMap
          readOnly completedLocationIds={getCompletedLocationIds(story)}
          locations={locations.map((location) => ({
            ...location, unlocked: !getCampaignLockReason(location.id, story),
          }))}
          onNavigate={() => setShowMap(false)}
        />
      )}
    </div>
  )
}
