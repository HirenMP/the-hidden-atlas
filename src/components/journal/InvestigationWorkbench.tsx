import { Fragment, useId, useMemo, useRef, useState } from 'react'
import {
  INVESTIGATION_LIMITS,
  addHypothesis,
  addLink,
  editLinkNote,
  findLink,
  removeLink,
} from '../../game/investigation/investigation'
import { commitNotice, useInvestigation, type InvestigationEdit } from '../../game/investigation/investigationContext'
import type { StoryProgressState } from '../../game/story/storyTypes'
import { KIND_LABEL, getConfirmedRelationships, matchesQuery, type EvidenceKind, type JournalRecord } from './journalData'
import { keepDraftOnEscape, restoreFocus } from './investigationUi'

interface WorkbenchProps {
  records: JournalRecord[]
  story: StoryProgressState
  pinned: string[]
  onPinned: (next: string[]) => void
  onOpenRecord: (id: string) => void
  onNotice: (message: string) => void
}

const KIND_ORDER: EvidenceKind[] = ['observation', 'claim', 'artefact', 'account']

/**
 * The working surface. Only recorded evidence is ever listed. Records are placed on a comparison
 * table (button, not drag), compared side by side, connected in pairs, and cited by hypotheses.
 * The table itself is a scratch surface and is not saved; connections and hypotheses are.
 */
export default function InvestigationWorkbench({
  records, story, pinned, onPinned, onOpenRecord, onNotice,
}: WorkbenchProps) {
  const { editable, state, commit } = useInvestigation()
  const uid = useId()
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<EvidenceKind | 'all'>('all')
  const [linkNote, setLinkNote] = useState('')
  const [editNote, setEditNote] = useState<string | null>(null)
  const [hypothesis, setHypothesis] = useState('')
  const tableHeading = useRef<HTMLHeadingElement>(null)
  const connectHeading = useRef<HTMLHeadingElement>(null)
  const hypothesisField = useRef<HTMLTextAreaElement>(null)

  const byId = useMemo(() => new Map(records.map((r) => [r.id, r])), [records])
  const table = pinned.map((id) => byId.get(id)).filter((r): r is JournalRecord => Boolean(r))
  const shown = records.filter((r) =>
    (kind === 'all' || r.kind === kind) &&
    matchesQuery(query, r.title, r.location, r.catalogueId, r.description, r.significance))
  const full = table.length >= INVESTIGATION_LIMITS.cites

  const tableIds = new Set(table.map((r) => r.id))
  const stated = getConfirmedRelationships(records, story).filter(
    (c) => c.type === 'canon' && tableIds.has(c.from.id) && tableIds.has(c.to.id))
  const proposed = state.links.filter((l) => tableIds.has(l.a) && tableIds.has(l.b))

  const pair = table.length === 2 ? table : null
  const pairStated = pair && stated.find((c) =>
    (c.from.id === pair[0].id && c.to.id === pair[1].id) || (c.from.id === pair[1].id && c.to.id === pair[0].id))
  const pairLink = pair && findLink(state, pair[0].id, pair[1].id)

  const toggle = (id: string) => {
    if (pinned.includes(id)) {
      onPinned(pinned.filter((x) => x !== id))
      return
    }
    if (full) {
      onNotice(`The table holds ${INVESTIGATION_LIMITS.cites} records. Remove one first.`)
      return
    }
    onPinned([...pinned, id])
  }

  /** Applies an edit to the latest notes and announces the outcome; true when the edit was applied. */
  const apply = (edit: InvestigationEdit, done: string) => {
    const outcome = commit(edit)
    onNotice(commitNotice(outcome, done))
    // Proposing, editing or removing a connection replaces the Connect panel's controls.
    restoreFocus(() => connectHeading.current)
    return outcome.ok
  }

  const propose = () => {
    if (!pair) return
    const [a, b] = [pair[0].id, pair[1].id]
    if (apply((s) => addLink(s, a, b, linkNote), 'Connection proposed. It is your reading, not an established fact.')) setLinkNote('')
  }
  const saveNote = () => {
    if (!pair || editNote === null) return
    const [a, b] = [pair[0].id, pair[1].id]
    if (apply((s) => editLinkNote(s, a, b, editNote), 'Connection note updated.')) setEditNote(null)
  }
  const unlink = () => {
    if (!pair) return
    const [a, b] = [pair[0].id, pair[1].id]
    if (apply((s) => removeLink(s, a, b), 'Connection removed.')) setEditNote(null)
  }
  const record = () => {
    const cites = table.map((r) => r.id)
    const done = cites.length ? 'Hypothesis recorded as unverified.' : 'Recorded as speculation: it cites no records.'
    const outcome = commit((s) => addHypothesis(s, hypothesis, cites))
    onNotice(commitNotice(outcome, done))
    if (!outcome.ok) return
    setHypothesis('')
    // Clearing the field disables Record, which would drop focus out of the Journal.
    restoreFocus(() => hypothesisField.current)
  }

  return (
    <div className="hj-wb">
      <section className="hj-wb__shelf" aria-labelledby={`${uid}-shelf`}>
        <h3 id={`${uid}-shelf`} className="hj-wb__h">
          Your records <span className="hj-count">{shown.length} of {records.length}</span>
        </h3>
        <div className="hj-wb__filters">
          <label className="hj-filter">
            Find a record
            <input type="search" value={query} placeholder="Title, place or catalogue no."
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                // As in the Journal's own search: Escape clears first, then closes.
                if (e.key !== 'Escape' || !query) return
                e.preventDefault()
                e.stopPropagation()
                setQuery('')
              }} />
          </label>
          <label className="hj-filter">
            Evidence type
            <select value={kind} onChange={(e) => setKind(e.target.value as EvidenceKind | 'all')}>
              <option value="all">All types</option>
              {KIND_ORDER.map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
            </select>
          </label>
        </div>
        {records.length === 0 ? (
          <p className="hj-empty">No records yet. Evidence you record in the field appears here.</p>
        ) : shown.length === 0 ? (
          <p className="hj-empty">No recorded evidence matches.</p>
        ) : (
          <ul className="hj-wb__list">
            {shown.map((r) => {
              const on = pinned.includes(r.id)
              return (
                <li key={r.id} className={`hj-wb__item hj-wb__item--${r.kind}`}>
                  <span className="hj-wb__item-text">
                    <span className="hj-cat">{r.catalogueId} · {KIND_LABEL[r.kind]}</span>
                    <span className="hj-wb__item-title">{r.title}</span>
                  </span>
                  {/* A toggle keeps one name; aria-pressed carries the state. */}
                  <button type="button" className="hj-btn hj-wb__pin" aria-pressed={on}
                    aria-label={`On table: ${r.title}`}
                    onClick={() => toggle(r.id)}>
                    <span aria-hidden="true">{on ? '✓' : '+'}</span> On table
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <div className="hj-wb__work">
        <section aria-labelledby={`${uid}-table`}>
          <h3 id={`${uid}-table`} className="hj-wb__h" ref={tableHeading} tabIndex={-1}>
            Comparison table <span className="hj-count">{table.length} of {INVESTIGATION_LIMITS.cites}</span>
          </h3>
          {table.length === 0 ? (
            <p className="hj-empty">Place records on the table to compare them side by side.</p>
          ) : (
            <ol className="hj-wb__cards">
              {table.map((r) => (
                <li key={r.id} className={`hj-wb__card hj-rec--${r.kind}`}>
                  <p className="hj-cat">{r.catalogueId} · {KIND_LABEL[r.kind]}</p>
                  <h4 className="hj-wb__card-title">{r.title}</h4>
                  <p className="hj-wb__card-loc">{r.location} · {r.chapterLabel}</p>
                  <p className="hj-wb__card-body">{r.description}</p>
                  <p className="hj-wb__card-sig">{r.significance}</p>
                  <div className="hj-wb__card-actions">
                    <button type="button" className="hj-link" onClick={() => onOpenRecord(r.id)}>Open record</button>
                    <button type="button" className="hj-btn" onClick={() => { toggle(r.id); restoreFocus(() => tableHeading.current) }}
                      aria-label={`Remove ${r.title} from the comparison table`}>Remove</button>
                  </div>
                </li>
              ))}
            </ol>
          )}
          {(stated.length > 0 || proposed.length > 0) && (
            <div className="hj-wb__between">
              <h4 className="hj-h4">Between the records on the table</h4>
              <ul className="hj-ev-list">
                {stated.map((c) => (
                  <li key={c.key} className="hj-ev-rel hj-rel--stated">
                    <p className="hj-ev-rel__pair"><span className="hj-tag">Stated by the records</span>{' '}
                      {c.from.title} <span className="hj-ev-rel__arrow" aria-hidden="true">—</span><span className="hj-sr">and</span> {c.to.title}</p>
                    <p className="hj-basis">“{c.basis}” <span className="hj-basis-src">— {c.basisSource}</span></p>
                  </li>
                ))}
                {proposed.map((l) => (
                  <li key={`${l.a}|${l.b}`} className="hj-ev-rel hj-rel--proposed">
                    <p className="hj-ev-rel__pair"><span className="hj-tag hj-tag--player">Your proposal</span>{' '}
                      {byId.get(l.a)?.title} <span className="hj-ev-rel__arrow" aria-hidden="true">—</span><span className="hj-sr">and</span> {byId.get(l.b)?.title}</p>
                    <p className="hj-basis">{l.note ? `Your note: ${l.note}` : 'No note.'} <span className="hj-basis-src">Not established by the records.</span></p>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section aria-labelledby={`${uid}-connect`} className="hj-wb__panel">
          <h3 id={`${uid}-connect`} className="hj-wb__h" ref={connectHeading} tabIndex={-1}>Connect two records</h3>
          {!pair ? (
            <p className="hj-ev-def">Place exactly two records on the table to propose a connection between them.</p>
          ) : pairStated ? (
            <p className="hj-ev-def">
              The records already state this connection, so there is nothing to propose. The sentence that states it is shown above.
            </p>
          ) : pairLink ? (
            editNote === null ? (
              <Fragment key="proposed">
                <p className="hj-ev-def">You proposed this connection{pairLink.note ? `: “${pairLink.note}”` : '.'}</p>
                <div className="hj-wb__row">
                  <button type="button" className="hj-btn" disabled={!editable} onClick={() => setEditNote(pairLink.note)}>Edit note</button>
                  <button type="button" className="hj-btn" disabled={!editable} onClick={unlink}>Remove connection</button>
                </div>
              </Fragment>
            ) : (
              <Fragment key="editing">
                <label className="hj-field">
                  Your note on this connection
                  <textarea value={editNote} maxLength={INVESTIGATION_LIMITS.note} rows={3} aria-describedby={`${uid}-edit-count`}
                    onChange={(e) => setEditNote(e.target.value)} onKeyDown={keepDraftOnEscape} />
                </label>
                <p className="hj-cat" id={`${uid}-edit-count`}>{editNote.length} of {INVESTIGATION_LIMITS.note} characters</p>
                <div className="hj-wb__row">
                  <button type="button" className="hj-btn hj-btn--primary" onClick={saveNote}>Save note</button>
                  <button type="button" className="hj-btn" onClick={() => { setEditNote(null); restoreFocus(() => connectHeading.current) }}>Cancel</button>
                </div>
              </Fragment>
            )
          ) : (
            <Fragment key="propose">
              <label className="hj-field">
                Why might {pair[0].title} and {pair[1].title} be connected? (optional)
                <textarea value={linkNote} maxLength={INVESTIGATION_LIMITS.note} rows={3} disabled={!editable} aria-describedby={`${uid}-note-count`}
                  onChange={(e) => setLinkNote(e.target.value)} onKeyDown={keepDraftOnEscape} />
              </label>
              <p className="hj-cat" id={`${uid}-note-count`}>{linkNote.length} of {INVESTIGATION_LIMITS.note} characters</p>
              <button type="button" className="hj-btn hj-btn--primary" disabled={!editable} onClick={propose}>
                Propose connection
              </button>
            </Fragment>
          )}
        </section>

        <section aria-labelledby={`${uid}-hyp`} className="hj-wb__panel">
          <h3 id={`${uid}-hyp`} className="hj-wb__h">Write a hypothesis</h3>
          <p className="hj-ev-def">
            {table.length
              ? `Cites the ${table.length === 1 ? 'record' : `${table.length} records`} on the table: ${table.map((r) => r.title).join('; ')}.`
              : 'Cites nothing yet. Without cited records it is kept as speculation.'}
          </p>
          <label className="hj-field">
            Your hypothesis
            <textarea ref={hypothesisField} value={hypothesis} maxLength={INVESTIGATION_LIMITS.hypothesis} rows={4} disabled={!editable} aria-describedby={`${uid}-hyp-count`}
              onChange={(e) => setHypothesis(e.target.value)} onKeyDown={keepDraftOnEscape} />
          </label>
          <p className="hj-cat" id={`${uid}-hyp-count`}>{hypothesis.length} of {INVESTIGATION_LIMITS.hypothesis} characters</p>
          <button type="button" className="hj-btn hj-btn--primary" disabled={!editable || !hypothesis.trim()} onClick={record}>
            Record hypothesis
          </button>
        </section>
      </div>
    </div>
  )
}
