import { useId, useMemo, useRef, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react'
import {
  createOfflineProvider, questionFor, SUGGESTED,
  type AssistantAnswer, type AssistantContext,
} from '../../game/assistant/fieldAssistant'

export interface FieldNotesExchange {
  n: number
  question: string
  answer: AssistantAnswer
}

interface FieldNotesPanelProps {
  context: AssistantContext
  /** Opens a recorded entry in the Journal's inspector. */
  onInspect: (recordId: string) => void
  /** Held by the Journal so it survives tab changes and an inspection; cleared when the Journal closes. */
  log: FieldNotesExchange[]
  onLog: Dispatch<SetStateAction<FieldNotesExchange[]>>
}

const MAX_EXCHANGES = 6

/**
 * Field notes: an offline, rule-based helper inside the Journal. It reads the notebook and never
 * writes to it. Questions and answers live only in this panel's memory and are dropped when the
 * Journal closes; nothing is saved or sent anywhere.
 */
export default function FieldNotesPanel({ context, onInspect, log, onLog }: FieldNotesPanelProps) {
  const provider = useMemo(() => createOfflineProvider(), [])
  const [draft, setDraft] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const inputId = useId()
  const helpId = useId()

  const ask = (question: string) => {
    const q = question.trim()
    if (!q) return
    const answer = provider.ask(q, context)
    onLog((prev) => [{ n: (prev[0]?.n ?? 0) + 1, question: q, answer }, ...prev].slice(0, MAX_EXCHANGES))
    setDraft('')
    // The chip or button that asked may disappear with the new follow-ups: keep focus in the panel.
    inputRef.current?.focus({ preventScroll: true })
  }
  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    ask(draft)
  }

  const latest = log[0]
  const followUps = latest
    ? latest.answer.followUps.map((i) => questionFor(i)).filter((q): q is string => Boolean(q))
    : SUGGESTED.map((s) => s.question)

  return (
    <section className="fn-panel" aria-labelledby="fn-title">
      <div className="hj-page-head">
        <p className="hj-cat">{provider.label} · rules, not AI</p>
        <h2 className="hj-h2" id="fn-title">Field notes</h2>
      </div>
      <p className="fn-disclosure">{provider.disclosure}</p>

      <form className="fn-ask" onSubmit={onSubmit}>
        <label htmlFor={inputId} className="hj-h4 fn-label">Ask the field notes</label>
        <div className="fn-ask__row">
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            className="fn-ask__input"
            value={draft}
            maxLength={200}
            autoComplete="off"
            aria-describedby={helpId}
            placeholder="Objective, latest entries, a title or catalogue number"
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="submit" className="hj-btn" aria-disabled={!draft.trim()}>Ask</button>
        </div>
        <p id={helpId} className="fn-help">Questions stay on this page and are cleared when the Journal closes.</p>
      </form>

      <div className="fn-suggest" role="group" aria-label={latest ? 'Ask next' : 'Suggested questions'}>
        {followUps.map((q) => (
          <button key={q} type="button" className="hj-btn fn-chip" onClick={() => ask(q)}>{q}</button>
        ))}
      </div>

      <div className="fn-log" role="log" aria-live="polite" aria-label="Field notes answers">
        {log.length === 0 && (
          <p className="atlas-empty-state fn-empty">No questions asked yet. Choose one above or type your own.</p>
        )}
        {log.map((x) => (
          <article key={x.n} className="fn-entry" aria-label={`Answer to: ${x.question}`}>
            <p className="fn-q"><span className="hj-cat">Q{x.n}</span> {x.question}</p>
            <div className="fn-a">
              {x.answer.paragraphs.map((p, i) => <p key={i}>{p}</p>)}
              {x.answer.citations.length > 0 && (
                <ul className="fn-cites" aria-label="Journal entries cited">
                  {x.answer.citations.map((c) => (
                    <li key={c.id}>
                      <button type="button" className="hj-link fn-cite" aria-label={`Inspect: ${c.title}`}
                        onClick={() => onInspect(c.id)}>
                        <span className="hj-cat">{c.catalogueId}</span> {c.title}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
