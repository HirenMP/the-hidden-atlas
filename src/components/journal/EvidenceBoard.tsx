import { Fragment, useId, useRef, useState } from 'react'
import type { Quest } from '../../game/quests/questTypes'
import type { StoryProgressState } from '../../game/story/storyTypes'
import {
  INVESTIGATION_LIMITS,
  availableDeductions,
  removeHypothesis,
  removeLink,
  updateHypothesis,
  type Deduction,
  type Hypothesis,
} from '../../game/investigation/investigation'
import { commitNotice, useInvestigation } from '../../game/investigation/investigationContext'
import InquiryPanel from './InquiryPanel'
import InvestigationWorkbench from './InvestigationWorkbench'
import { keepDraftOnEscape, restoreFocus, saveStatusText } from './investigationUi'
import {
  getConfirmedRelationships,
  getKnownClues,
  getOpenObjectives,
} from './journalData'
import type { JournalRecord } from './journalData'

export type BoardView = 'workbench' | 'inquiry' | 'casefile'

interface EvidenceBoardProps {
  records: JournalRecord[]
  quests: Quest[]
  story: StoryProgressState
  onOpenRecord: (id: string) => void
  onOpenMission: (questId: string) => void
  /** Held by the Journal so the table survives switching tabs; never saved. */
  pinned: string[]
  onPinned: (next: string[]) => void
  view: BoardView
  onView: (view: BoardView) => void
}

const VIEWS: { id: BoardView; label: string }[] = [
  { id: 'workbench', label: 'Workbench' },
  { id: 'inquiry', label: 'Lines of inquiry' },
  { id: 'casefile', label: 'Case file' },
]

function RecordRow({ r, onOpen }: { r: JournalRecord; onOpen: (id: string) => void }) {
  return (
    <li className="hj-ev-row">
      <span className="hj-cat">{r.catalogueId}</span>
      <span className="hj-ev-row__main">
        <button type="button" className="hj-link" onClick={() => onOpen(r.id)}>
          {r.title}
        </button>
        <span className="hj-ev-row__loc">{r.location}</span>
      </span>
    </li>
  )
}

/**
 * The investigation board. Every record it lists is one the player has genuinely collected.
 * Canon relationships (stated by the game's text), the player's own proposals and hypotheses, and
 * deductions verified against the records are kept visibly apart: a player's reading is never shown
 * as fact. Nothing here awards XP, relics or progress.
 */
export default function EvidenceBoard({
  records, quests, story, onOpenRecord, onOpenMission, pinned, onPinned, view, onView,
}: EvidenceBoardProps) {
  const { editable, status } = useInvestigation()
  const [notice, setNotice] = useState('')
  const recordedIds = records.map((r) => r.id)
  const openInquiries = availableDeductions(recordedIds)

  return (
    <div className="hj-evidence">
      <div className="hj-seg hj-board-views" role="group" aria-label="Evidence board views">
        {VIEWS.map((v) => (
          <button key={v.id} type="button" className="hj-seg__btn" aria-pressed={view === v.id}
            onClick={() => { onView(v.id); setNotice('') }}>
            {v.label}
            {v.id === 'workbench' && pinned.length > 0 && <span className="hj-count">{pinned.length}</span>}
            {v.id === 'inquiry' && <span className="hj-count">{openInquiries.length}</span>}
          </button>
        ))}
      </div>
      <p className="hj-board-status" data-status={editable ? status : 'readonly'}>{saveStatusText(editable, status)}</p>
      <p className="hj-board-notice" role="status" aria-live="polite">{notice}</p>

      {view === 'workbench' && (
        <InvestigationWorkbench records={records} story={story} pinned={pinned} onPinned={onPinned}
          onOpenRecord={onOpenRecord} onNotice={setNotice} />
      )}
      {view === 'inquiry' && (
        <InquiryPanel records={records} pinned={pinned} onOpenRecord={onOpenRecord}
          onShowWorkbench={() => onView('workbench')} onNotice={setNotice} />
      )}
      {view === 'casefile' && (
        <CaseFile records={records} quests={quests} story={story} pinned={pinned}
          onOpenRecord={onOpenRecord} onOpenMission={onOpenMission} onNotice={setNotice} />
      )}
    </div>
  )
}

function CaseFile({ records, quests, story, pinned, onOpenRecord, onOpenMission, onNotice }: {
  records: JournalRecord[]
  quests: Quest[]
  story: StoryProgressState
  pinned: string[]
  onOpenRecord: (id: string) => void
  onOpenMission: (questId: string) => void
  onNotice: (message: string) => void
}) {
  const { state, commit, editable } = useInvestigation()
  const byId = new Map(records.map((r) => [r.id, r]))
  const observations = records.filter((r) => r.kind === 'observation')
  const claims = records.filter((r) => r.kind === 'claim')
  const confirmed = getConfirmedRelationships(records, story)
  const open = getOpenObjectives(quests)
  const clues = getKnownClues(story)
  // Verified deductions are shown only while every record they rest on is recorded.
  const verified = availableDeductions(records.map((r) => r.id)).filter((d) => (state.deductions as readonly string[]).includes(d.id))
  const established = verified.filter((d) => d.outcome === 'established')
  const unresolved = verified.filter((d) => d.outcome === 'unresolved')
  const proposals = state.links.filter((l) => byId.has(l.a) && byId.has(l.b))
  const hypotheses = state.hypotheses.filter((h) => h.cites.some((id) => byId.has(id)))
  const speculation = state.hypotheses.filter((h) => !h.cites.some((id) => byId.has(id)))

  return (
    <>
      <p className="hj-lede">
        Everything you hold, sorted by how well it is supported. Records and the relationships their own
        text states come first; your proposals and hypotheses are kept separately and marked as yours.
      </p>

      <section className="hj-ev-class" aria-labelledby="hj-ev-obs">
        <h3 id="hj-ev-obs">
          <span className="hj-ev-mark" aria-hidden="true">A</span> Direct observations
          <span className="hj-count">{observations.length}</span>
        </h3>
        <p className="hj-ev-def">What you saw or found yourself, recorded where you found it.</p>
        {observations.length > 0 ? (
          <ul className="hj-ev-list">
            {observations.map((r) => <RecordRow key={r.id} r={r} onOpen={onOpenRecord} />)}
          </ul>
        ) : (
          <p className="hj-empty">No field observations recorded yet.</p>
        )}
      </section>

      <section className="hj-ev-class" aria-labelledby="hj-ev-claim">
        <h3 id="hj-ev-claim">
          <span className="hj-ev-mark" aria-hidden="true">B</span> Inscriptions and source claims
          <span className="hj-count">{claims.length}</span>
        </h3>
        <p className="hj-ev-def">
          What a source says. An inscription records its author’s claim; it is not proof of the claim.
        </p>
        {claims.length > 0 ? (
          <ul className="hj-ev-list">
            {claims.map((r) => <RecordRow key={r.id} r={r} onOpen={onOpenRecord} />)}
          </ul>
        ) : (
          <p className="hj-empty">No inscriptions read yet.</p>
        )}
      </section>

      <section className="hj-ev-class" aria-labelledby="hj-ev-conf">
        <h3 id="hj-ev-conf">
          <span className="hj-ev-mark" aria-hidden="true">C</span> Confirmed relationships
          <span className="hj-count">{confirmed.length + established.length}</span>
        </h3>
        <p className="hj-ev-def">
          Connections stated in the game’s own text, with the sentence that states them, and deductions you
          verified against the records.
        </p>
        {confirmed.length + established.length > 0 ? (
          <ul className="hj-ev-list">
            {confirmed.map((c) => (
              <li key={c.key} className="hj-ev-rel">
                {c.type === 'canon' ? (
                  <p className="hj-ev-rel__pair">
                    <button type="button" className="hj-link" onClick={() => onOpenRecord(c.from.id)}>
                      {c.from.title}
                    </button>
                    <span className="hj-ev-rel__arrow" aria-hidden="true"> ⟶ </span><span className="hj-sr"> confirms </span>
                    <button type="button" className="hj-link" onClick={() => onOpenRecord(c.to.id)}>
                      {c.to.title}
                    </button>
                  </p>
                ) : (
                  <p className="hj-ev-rel__pair">
                    <button type="button" className="hj-link" onClick={() => onOpenRecord(c.from.id)}>
                      {c.from.title}
                    </button>
                    <span className="hj-ev-rel__arrow"> bound to relic memory </span>
                    <span>{c.basisSource.replace('Relic memory: ', '')}</span>
                  </p>
                )}
                <p className="hj-basis">
                  “{c.basis}” <span className="hj-basis-src">— {c.basisSource}</span>
                </p>
              </li>
            ))}
            {established.map((d) => <VerifiedRow key={d.id} d={d} byId={byId} onOpenRecord={onOpenRecord} />)}
          </ul>
        ) : (
          <p className="hj-empty">No relationships are stated yet by the records you hold.</p>
        )}
      </section>

      <section className="hj-ev-class" aria-labelledby="hj-ev-open">
        <h3 id="hj-ev-open">
          <span className="hj-ev-mark" aria-hidden="true">D</span> Unresolved questions
          <span className="hj-count">{open.reduce((n, x) => n + x.open.length, 0) + unresolved.length}</span>
        </h3>
        <p className="hj-ev-def">Objectives of known missions that are still open, and questions the records leave open.</p>
        {open.length + unresolved.length > 0 ? (
          <ul className="hj-ev-list">
            {open.map(({ quest, open: objs }) => (
              <li key={quest.id} className="hj-ev-open">
                <button type="button" className="hj-link" onClick={() => onOpenMission(quest.id)}>
                  {quest.title}
                </button>
                <span className="hj-ev-row__loc">{quest.regionName}</span>
                <ul className="hj-ev-sub">
                  {objs.map((o) => <li key={o.id}>{o.description}</li>)}
                </ul>
              </li>
            ))}
            {unresolved.map((d) => <VerifiedRow key={d.id} d={d} byId={byId} onOpenRecord={onOpenRecord} />)}
          </ul>
        ) : (
          <p className="hj-empty">No open objectives recorded.</p>
        )}
      </section>

      {clues.length > 0 && (
        <section className="hj-ev-class" aria-labelledby="hj-ev-clue">
          <h3 id="hj-ev-clue">
            <span className="hj-ev-mark" aria-hidden="true">·</span> Known clues
            <span className="hj-count">{clues.length}</span>
          </h3>
          <p className="hj-ev-def">Clues surfaced by relic memories you have recovered.</p>
          <ul className="hj-ev-list">
            {clues.map((c) => (
              <li key={c.id} className="hj-ev-clue">
                <strong>{c.title}</strong>
                <p>{c.clue}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="hj-ev-class hj-ev-class--player" aria-labelledby="hj-ev-hyp">
        <h3 id="hj-ev-hyp" tabIndex={-1}>
          <span className="hj-ev-mark" aria-hidden="true">E</span> Your hypotheses and proposed connections
          <span className="hj-count">{hypotheses.length + proposals.length}</span>
        </h3>
        <p className="hj-ev-def">
          Your own readings. They cite records, but the records do not establish them. Revise or set them aside at any time.
        </p>
        {hypotheses.length + proposals.length === 0 ? (
          <p className="hj-empty">None yet. Write one on the Workbench, citing the records on your table.</p>
        ) : (
          <ul className="hj-ev-list">
            {proposals.map((l) => (
              <li key={`${l.a}|${l.b}`} className="hj-ev-rel hj-rel--proposed">
                <p className="hj-ev-rel__pair">
                  <span className="hj-tag hj-tag--player">Your proposal · not established</span>{' '}
                  <button type="button" className="hj-link" onClick={() => onOpenRecord(l.a)}>{byId.get(l.a)?.title}</button>
                  <span className="hj-ev-rel__arrow" aria-hidden="true"> — </span><span className="hj-sr"> and </span>
                  <button type="button" className="hj-link" onClick={() => onOpenRecord(l.b)}>{byId.get(l.b)?.title}</button>
                </p>
                {l.note && <p className="hj-basis">Your note: {l.note}</p>}
                <button type="button" className="hj-btn hj-btn--small" disabled={!editable}
                  aria-label={`Remove your connection between ${byId.get(l.a)?.title} and ${byId.get(l.b)?.title}`}
                  onClick={() => {
                    onNotice(commitNotice(commit((s) => removeLink(s, l.a, l.b)), 'Connection removed.'))
                    restoreFocus(() => document.getElementById('hj-ev-hyp'))
                  }}>
                  Remove
                </button>
              </li>
            ))}
            {hypotheses.map((h) => (
              <HypothesisRow key={h.id} h={h} byId={byId} pinned={pinned} label="Your hypothesis · unverified"
                onOpenRecord={onOpenRecord} onNotice={onNotice} />
            ))}
          </ul>
        )}
      </section>

      <section className="hj-ev-class hj-ev-class--player hj-ev-class--none" aria-labelledby="hj-ev-spec">
        <h3 id="hj-ev-spec" tabIndex={-1}>
          <span className="hj-ev-mark" aria-hidden="true">F</span> Speculation
          <span className="hj-count">{speculation.length}</span>
        </h3>
        <p className="hj-ev-def">Your hypotheses that cite no record yet. Cite records to move one up into E.</p>
        {speculation.length === 0 ? (
          <p className="hj-empty">None recorded.</p>
        ) : (
          <ul className="hj-ev-list">
            {speculation.map((h) => (
              <HypothesisRow key={h.id} h={h} byId={byId} pinned={pinned} label="Your speculation · no records cited"
                onOpenRecord={onOpenRecord} onNotice={onNotice} />
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

function VerifiedRow({ d, byId, onOpenRecord }: {
  d: Deduction
  byId: Map<string, JournalRecord>
  onOpenRecord: (id: string) => void
}) {
  const sources = [...new Set(d.basis.map((b) => b.recordId))].filter((id) => byId.has(id))
  return (
    <li className="hj-ev-rel hj-rel--verified">
      <p className="hj-ev-rel__pair">
        <span className="hj-tag">{d.outcome === 'unresolved' ? 'Verified · unresolved' : 'Your deduction · verified'}</span>{' '}
        {d.conclusion}
      </p>
      <p className="hj-basis">
        Resting on{' '}
        {sources.map((id, i) => (
          <span key={id}>
            {i > 0 && '; '}
            <span className="hj-cat">{byId.get(id)?.catalogueId}</span>{' '}
            <button type="button" className="hj-link hj-link--small" onClick={() => onOpenRecord(id)}>{byId.get(id)?.title}</button>
          </span>
        ))}
      </p>
    </li>
  )
}

function HypothesisRow({ h, byId, pinned, label, onOpenRecord, onNotice }: {
  h: Hypothesis
  byId: Map<string, JournalRecord>
  pinned: string[]
  label: string
  onOpenRecord: (id: string) => void
  onNotice: (message: string) => void
}) {
  const uid = useId()
  const { commit, editable } = useInvestigation()
  const [draft, setDraft] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const row = useRef<HTMLLIElement>(null)
  // The row's first control, or its section's heading once the row has moved or gone.
  const refocus = (pick: (li: HTMLLIElement) => HTMLElement | null = (li) => li.querySelector('.hj-wb__row button')) => {
    const section = row.current?.closest('section')
    restoreFocus(() => (row.current?.isConnected ? pick(row.current) : null)
      ?? section?.querySelector<HTMLElement>('h3') ?? document.getElementById('hj-ev-hyp'))
  }
  const cites = h.cites.filter((id) => byId.has(id))
  const table = pinned.filter((id) => byId.has(id))
  const aside = h.status === 'set_aside'

  const apply = (changes: Partial<Pick<Hypothesis, 'text' | 'cites' | 'status'>>, done: string) => {
    const outcome = commit((s) => updateHypothesis(s, h.id, changes))
    onNotice(commitNotice(outcome, done))
    refocus()
    return outcome.ok
  }

  return (
    <li ref={row} className={`hj-ev-rel hj-hyp${aside ? ' is-aside' : ''}`}>
      <p className="hj-ev-rel__pair">
        <span className="hj-tag hj-tag--player">{label}{aside ? ' · set aside' : ''}</span>
      </p>
      {draft === null ? (
        <p className="hj-hyp__text">{h.text}</p>
      ) : (
        <>
          <label className="hj-field" htmlFor={`${uid}-t`}>Revise your hypothesis</label>
          <textarea id={`${uid}-t`} value={draft} maxLength={INVESTIGATION_LIMITS.hypothesis} rows={3} autoFocus
            onChange={(e) => setDraft(e.target.value)} onKeyDown={keepDraftOnEscape} />
        </>
      )}
      <p className="hj-basis">
        {cites.length ? 'Cites ' : 'Cites no records.'}
        {cites.map((id, i) => (
          <span key={id}>
            {i > 0 && '; '}
            <button type="button" className="hj-link hj-link--small" onClick={() => onOpenRecord(id)}>{byId.get(id)?.title}</button>
          </span>
        ))}
      </p>
      <div className="hj-wb__row">
        {draft === null ? (
          <Fragment key="actions">
            <button type="button" className="hj-btn hj-btn--small" disabled={!editable} onClick={() => setDraft(h.text)}>Revise</button>
            <button type="button" className="hj-btn hj-btn--small" disabled={!editable}
              onClick={() => apply({ status: aside ? 'open' : 'set_aside' }, aside ? 'Hypothesis reopened.' : 'Hypothesis set aside.')}>
              {aside ? 'Reopen' : 'Set aside'}
            </button>
            {table.length > 0 && table.join() !== cites.join() && (
              <button type="button" className="hj-btn hj-btn--small" disabled={!editable}
                onClick={() => apply({ cites: table.slice(0, INVESTIGATION_LIMITS.cites) }, 'Citations replaced with the records on your table.')}>
                Cite table records ({table.length})
              </button>
            )}
            {confirmDelete ? (
              <Fragment key="confirm">
                <button type="button" className="hj-btn hj-btn--small" disabled={!editable} onClick={() => {
                  onNotice(commitNotice(commit((s) => removeHypothesis(s, h.id)), 'Hypothesis deleted.'))
                  refocus(() => null)
                }} autoFocus>Confirm delete</button>
                <button type="button" className="hj-btn hj-btn--small" onClick={() => {
                  setConfirmDelete(false)
                  refocus((li) => li.querySelector<HTMLElement>('[data-delete]'))
                }}>Keep</button>
              </Fragment>
            ) : (
              <button key="delete" type="button" className="hj-btn hj-btn--small" data-delete disabled={!editable} onClick={() => setConfirmDelete(true)}>Delete</button>
            )}
          </Fragment>
        ) : (
          <Fragment key="editing">
            <button type="button" className="hj-btn hj-btn--primary hj-btn--small"
              onClick={() => { if (apply({ text: draft }, 'Hypothesis revised.')) setDraft(null) }}>Save</button>
            <button type="button" className="hj-btn hj-btn--small" onClick={() => { setDraft(null); refocus() }}>Cancel</button>
          </Fragment>
        )}
      </div>
    </li>
  )
}
