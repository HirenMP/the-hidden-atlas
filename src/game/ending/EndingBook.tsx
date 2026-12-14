import type { WriteIssue } from '../save/saveManager'
import { useLayoutEffect, useRef, useState } from 'react'
import { useGameDialog } from '../../components/useGameDialog'
import { getAudioPreferences, playChapterCompletionTheme, playStreamReturn } from '../audioSynth'
import { account, type Presentation } from './ending'
import { Morning, StreamWalk } from './Camp'
import { Credits } from './Credits'
import './Ending.css'

const headings = {
  resume: 'The returning tide', record: 'The Great Silence', walk: 'The high passage',
  camp: 'Morning in the Verdant Woods', pulse: 'Every river remembers.',
  credits: 'Credits', complete: 'Campaign complete',
}
export type Page = keyof typeof headings

interface Props {
  start: Page
  presentation?: Presentation
  save?: (phase: Presentation) => boolean
  lastIssue?: () => WriteIssue | undefined
  onRecovery?: (issue: WriteIssue) => void
  onClose: () => void
}

export function EndingBook({start, presentation, save, onClose, lastIssue, onRecovery}: Props) {
  const dialog = useGameDialog(true)
  const title = useRef<HTMLHeadingElement>(null)
  const [page,setPage] = useState(start)
  const [error,setError] = useState<WriteIssue>()
  const [replay,setReplay] = useState(!save)
  const prefs = getAudioPreferences()
  const still = prefs.reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches
  useLayoutEffect(() => {
    dialog.current?.scrollTo(0, 0)
    title.current?.focus({preventScroll:true})
  },[page,dialog])

  const commit = (phase: Presentation) => {
    if (save && !replay && presentation !== phase && !save(phase)) {
      setError(lastIssue?.() ?? 'write_failed')
      return false
    }
    setError(undefined)
    return true
  }
  const resume = () => {
    if (!presentation && !commit('epilogue_pending')) return
    setPage(presentation === 'credits_pending' ? 'credits' : 'record')
  }
  const explore = () => {
    if (!presentation && !commit('epilogue_pending')) return
    if (commit('seen')) onClose()
  }
  const credits = () => { if (commit('credits_pending')) setPage('credits') }
  const finish = () => {
    if (!commit('seen')) return
    if (!save) onClose()
    else setPage('complete')
  }
  const morning = () => { playStreamReturn(); setPage('camp') }
  const pulse = () => {
    if (prefs.musicVolume > 0) playChapterCompletionTheme()
    setPage('pulse')
  }
  const close = () => {
    if (!save) onClose()
    else if (error && onRecovery) onRecovery(error)
    else if (page === 'credits') finish()
    else if (page === 'complete') explore()
    else if (replay) setPage('complete')
    else if (page === 'resume' && presentation) explore()
    else setPage('resume')
  }
  return <dialog ref={dialog} className="tide-book" data-page={page} aria-labelledby="tide-title" data-still={still}
    onCancel={event => {event.preventDefault(); event.stopPropagation(); close()}}>
    <div className="tide-leaf">
      <small>Forest Basin Campaign · {replay ? 'Archive' : 'Chapter VI'}</small>
      <h2 id="tide-title" tabIndex={-1} ref={title}>{headings[page]}</h2>
      {page === 'resume' && <>
        <Morning placed={presentation === 'credits_pending'} />
        <p>{!presentation ? 'Your saved basin holds all three currents. Save the crossing record to continue.' :
          presentation === 'credits_pending' ? 'Your crossing record is safe. Resume the credits or return to camp.' :
          'The basin is restored. Pick up the crossing record or return to the woods.'}</p>
        <div className="tide-actions">
          <button onClick={resume}>Resume</button>
          {presentation && <button onClick={explore}>Continue exploring</button>}
        </div>
      </>}
      {page === 'record' && <>
        <div className="tide-rills" aria-label="Restored outlets">
          {['Root beds','Spillway','Lower channel'].map(label => <span key={label}>{label}</span>)}
        </div>
        <p><b>At the basin</b> · {account.observed}</p>
        <p><b>The crossing record</b> · {account.recorded}</p>
        <p><b>Explorer’s notes</b> · {account.inferred}</p>
        <p className="tide-caption">The dry high passage leads into the Verdant Woods, where the stream runs past camp.</p>
        <div className="tide-actions">
          <button onClick={() => setPage('walk')}>Follow the water to camp</button>
          <button onClick={morning}>Read epilogue</button>
        </div>
      </>}
      {page === 'walk' && <StreamWalk still={still} onRead={morning} onArrive={morning}/>}
      {page === 'camp' && <>
        <Morning placed={false}/>
        <p className="tide-caption">[Water slips over the stones beside the tent.]</p>
        <blockquote>“The last party has crossed. I have written their names.”<br/><cite>Seli · Crossing clerk</cite></blockquote>
        <p>“They left a way through the basin, and a way for the water to return. I’ll leave their names beside the map.”</p>
        <button onClick={pulse}>Place the crossing record</button>
      </>}
      {page === 'pulse' && <>
        <Morning placed />
        <p>The Explorer sets a copy of Seli’s record beside the expedition notes. As the current passes camp, the Aquifer Crystal gives one soft pulse.</p>
        <p className="tide-caption">[A quiet chord fades into the stream.]</p>
        <strong>TIDELINE · THE LOST CIVILIZATION</strong>
        <div className="tide-actions"><button onClick={credits}>View credits</button></div>
      </>}
      {page === 'credits' && <Credits still={still} leave={finish}/>}
      {page === 'complete' && <>
        <Morning placed/>
        <p>Forest Basin Campaign complete. The water runs. The central return remains sealed. Your account of the crossing is in the Journal.</p>
        <div className="tide-actions">
          <button onClick={explore}>Continue exploring</button>
          <button onClick={() => {setReplay(true); setPage('credits')}}>View credits</button>
          <button onClick={() => {setReplay(true); setPage('record')}}>Replay ending</button>
        </div>
      </>}
      {['record','walk','camp'].includes(page) && <button className="tide-link" onClick={credits}>Skip epilogue</button>}
      {(!save || (replay && page !== 'complete')) && <button className="tide-link" onClick={close}>{save ? 'Return to completion' : 'Back to Journal'}</button>}
      {error && <div role="alert">
        <p>Progress could not be saved. {error === 'quota' ? 'Storage is full.' :
          error === 'conflict' ? 'The stored file changed.' : 'Check storage permissions.'} Repeat your choice to retry or leave this unsaved step.</p>
        {onRecovery && <button onClick={() => onRecovery(error)}>Open read-only recovery</button>}
      </div>}
    </div>
  </dialog>
}
