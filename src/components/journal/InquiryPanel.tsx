import { useId, useRef, useState } from 'react'
import {
  DEDUCTIONS,
  availableDeductions,
  recordDeduction,
  testDeduction,
  type Deduction,
  type DeductionId,
  type DeductionResult,
} from '../../game/investigation/investigation'
import { commitNotice, useInvestigation } from '../../game/investigation/investigationContext'
import type { JournalRecord } from './journalData'
import { restoreFocus } from './investigationUi'

interface InquiryProps {
  records: JournalRecord[]
  pinned: string[]
  onOpenRecord: (id: string) => void
  onShowWorkbench: () => void
  onNotice: (message: string) => void
}

/**
 * Lines of inquiry: questions the recorded evidence can answer, or show to be open. Only
 * questions whose required records are all recorded are shown; the rest stay concealed (bare
 * count only). Testing never changes missions, XP, relics or story progress.
 */
export default function InquiryPanel({ records, pinned, onOpenRecord, onShowWorkbench, onNotice }: InquiryProps) {
  const recordedIds = records.map((r) => r.id)
  const open = availableDeductions(recordedIds)
  const concealed = DEDUCTIONS.length - open.length

  return (
    <div className="hj-inq-list">
      <p className="hj-lede">
        Each question here can be settled, or shown to be open, by records you already hold. Choose the
        reading you think the records support, put the records you rely on on the comparison table, and
        test it. Testing changes nothing in your missions, experience or relics.
      </p>
      {open.length === 0 ? (
        <p className="hj-empty">No line of inquiry is open yet. Record more evidence in the field.</p>
      ) : (
        open.map((d) => (
          <Inquiry key={d.id} deduction={d} records={records} pinned={pinned}
            onOpenRecord={onOpenRecord} onShowWorkbench={onShowWorkbench} onNotice={onNotice} />
        ))
      )}
      {concealed > 0 && (
        <p className="hj-foot">
          {concealed === 1 ? 'One further line of inquiry opens' : `${concealed} further lines of inquiry open`} as you record more evidence.
        </p>
      )}
    </div>
  )
}

function Inquiry({ deduction, records, pinned, onOpenRecord, onShowWorkbench, onNotice }: {
  deduction: Deduction
  records: JournalRecord[]
  pinned: string[]
  onOpenRecord: (id: string) => void
  onShowWorkbench: () => void
  onNotice: (message: string) => void
}) {
  const uid = useId()
  const { editable, state, commit } = useInvestigation()
  const [reading, setReading] = useState('')
  const [result, setResult] = useState<DeductionResult | null>(null)
  const conclusion = useRef<HTMLParagraphElement>(null)
  const byId = new Map(records.map((r) => [r.id, r]))
  const cited = pinned.map((id) => byId.get(id)).filter((r): r is JournalRecord => Boolean(r))
  const verified = (state.deductions as readonly string[]).includes(deduction.id)
  const unresolved = deduction.outcome === 'unresolved'

  const test = () => {
    const outcome = testDeduction(deduction, reading, cited.map((r) => r.id), records.map((r) => r.id))
    setResult(outcome)
    if (outcome.result !== 'verified') return
    const saved = commit((s) => recordDeduction(s, deduction.id as DeductionId))
    // The question's panel changes to its conclusion; announce it from the board's live region.
    onNotice(commitNotice(saved, `${outcome.message} ${deduction.conclusion}`))
    // The readings and the Test button are replaced by the conclusion: keep focus with it.
    restoreFocus(() => conclusion.current)
  }

  return (
    <article className={`hj-inq${verified ? ' is-verified' : ''}`} aria-labelledby={`${uid}-q`}>
      <header className="hj-inq__head">
        <h3 id={`${uid}-q`} className="hj-inq__q">{deduction.question}</h3>
        <span className="hj-tag">
          {verified ? (unresolved ? 'Verified · unresolved' : 'Established by the records') : 'Open question'}
        </span>
      </header>

      {verified ? (
        <div className="hj-inq__done">
          <p className="hj-inq__conclusion" ref={conclusion} tabIndex={-1}>{deduction.conclusion}</p>
          <h4 className="hj-h4">Where the records say so</h4>
          <ul className="hj-ev-list">
            {deduction.basis.filter((b) => byId.has(b.recordId)).map((b) => {
              const r = byId.get(b.recordId) as JournalRecord
              return (
                <li key={b.quote} className="hj-ev-rel">
                  <p className="hj-inq__quote">“{b.quote}”</p>
                  <p className="hj-basis">
                    <span className="hj-cat">{r.catalogueId}</span>{' '}
                    <button type="button" className="hj-link" onClick={() => onOpenRecord(r.id)}>{r.title}</button>
                  </p>
                </li>
              )
            })}
          </ul>
          <p className="hj-note"><strong>Still open.</strong> {deduction.followUp}</p>
        </div>
      ) : (
        <>
          <fieldset className="hj-inq__readings" disabled={!editable}>
            <legend className="hj-h4">Which reading do the records support?</legend>
            {deduction.readings.map((r) => (
              <label key={r.id} className="hj-inq__reading">
                <input type="radio" name={`${uid}-reading`} value={r.id} checked={reading === r.id}
                  onChange={() => { setReading(r.id); setResult(null) }} />
                <span>{r.text}</span>
              </label>
            ))}
          </fieldset>
          <p className="hj-ev-def">
            {cited.length
              ? `Evidence cited from your table: ${cited.map((r) => `${r.catalogueId} ${r.title}`).join('; ')}.`
              : 'No evidence cited. Records on your comparison table are cited when you test.'}{' '}
            <button type="button" className="hj-link hj-link--small" onClick={onShowWorkbench}>Go to the workbench</button>
          </p>
          <button type="button" className="hj-btn hj-btn--primary" disabled={!editable || !reading} onClick={test}>
            Test this reading
          </button>
          <p className={`hj-inq__feedback${result ? ` is-${result.result}` : ''}`} role="status" aria-live="polite">
            {result?.result === 'not_supported' && <strong>Not supported. </strong>}
            {result?.result === 'needs_evidence' && <strong>Not yet shown. </strong>}
            {result?.message}
          </p>
        </>
      )}
    </article>
  )
}
