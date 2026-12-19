import { Fragment, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { SurveyChartImage } from '../../game/observatory/SilentMeridianPanel'
import { STORY_CHAPTERS } from '../../game/story/storyData'
import type { CinematicId, CodexCategory } from '../../game/story/storyTypes'
import {
  CLASS_LABEL, INSPECT_LABEL, TIER_LABEL, describeDiscovery, type Statement,
} from '../../game/discovery/discovery'
import { availableDeductions, type Deduction } from '../../game/investigation/investigation'
import { useInvestigation } from '../../game/investigation/investigationContext'
import type { BoardView } from './EvidenceBoard'
import { INVESTIGATION_LIMITS } from './investigationUi'
import { getRelatedLinks, type JournalRecord } from './journalData'

const SECTION_TITLE: Record<CodexCategory, string> = {
  discovery: 'Field observations',
  inscription: 'Inscriptions',
  relic: 'Relics and artefacts',
  history: 'Historical accounts',
}

interface DiscoveryInspectorProps {
  record: JournalRecord
  /** Recorded records only; nothing locked is ever passed in. */
  records: JournalRecord[]
  pinned: string[]
  onPinned: (next: string[]) => void
  onBack: () => void
  onInspect: (id: string) => void
  onOpenBoard: (view: BoardView) => void
  onReplayCinematic?: (id: CinematicId) => void
  canReplayMemory?: (id: CinematicId) => boolean
  onClose: () => void
}

function TierBlock({ s }: { s: Statement }) {
  return (
    <div className={`dx-tier dx-tier--${s.tier}`}>
      <p className="dx-tier__label">{s.label ?? TIER_LABEL[s.tier]}</p>
      <p className="dx-tier__text">{s.text}</p>
    </div>
  )
}

/**
 * Inspection of one recorded discovery: Observation → Inspection → Interpretation → Journal
 * record → Further investigation. Read-only over canon. The only thing it changes is the
 * session-only comparison table; it never awards XP, relics or records, and never writes a save.
 */
export default function DiscoveryInspector({
  record, records, pinned, onPinned, onBack, onInspect, onOpenBoard, onReplayCinematic, canReplayMemory, onClose,
}: DiscoveryInspectorProps) {
  const d = useMemo(() => describeDiscovery(record.id), [record.id])
  const { state } = useInvestigation()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [step, setStep] = useState(0)
  const [comparing, setComparing] = useState<string | null>(null)
  const [notice, setNotice] = useState('')

  // Mounted per record (keyed by id), so local state starts fresh for each record.
  useLayoutEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
    headingRef.current?.closest('.hj-page')?.scrollTo({ top: 0 })
  }, [record.id])

  if (!d) return null
  const recordedIds = records.map((r) => r.id)
  const byId = new Map(records.map((r) => [r.id, r]))
  const chapter = STORY_CHAPTERS.find((c) => c.id === record.chapterId)
  const [first, ...rest] = d.statements
  const items = d.inspection.items
  const unit = d.cls === 'inscription' ? 'Line' : 'Feature'
  const links = getRelatedLinks(record, records)
  const canon = links.filter((l) => l.kind === 'canon')
  const sameSite = links.filter((l) => l.kind === 'same-site')
  const inquiries: Deduction[] = availableDeductions(recordedIds).filter((q) => q.requires.includes(record.id))
  const verified = new Set<string>(state.deductions)
  const hypotheses = state.hypotheses.filter((h) => h.cites.includes(record.id))
  const proposals = state.links
    .filter((l) => l.a === record.id || l.b === record.id)
    .map((l) => ({ ...l, other: byId.get(l.a === record.id ? l.b : l.a) }))
    .filter((l) => l.other)
  const onTable = pinned.includes(record.id)
  const tableFull = !onTable && pinned.length >= INVESTIGATION_LIMITS.cites

  const togglePin = () => {
    if (onTable) {
      onPinned(pinned.filter((x) => x !== record.id))
      setNotice('Removed from the comparison table.')
    } else if (!tableFull) {
      onPinned([...pinned, record.id])
      setNotice('Placed on the comparison table. Nothing is verified until you test a reading.')
    }
  }

  return (
    <article className={`dx dx--${d.cls}${d.major ? ' dx--major' : ''}`} aria-labelledby="dx-title">
      <button type="button" className="hj-btn hj-btn--small dx-back" onClick={onBack}>
        <span aria-hidden="true">← </span>Back to {SECTION_TITLE[record.category]}
      </button>

      <header className="dx-head">
        <p className="dx-head__line">
          <span className="hj-cat">{record.catalogueId}</span>
          <span className="hj-tag">{CLASS_LABEL[d.cls]}</span>
          <span className={`dx-weight${d.major ? ' dx-weight--major' : ''}`}>
            {d.major ? 'Major discovery' : 'Routine record'}
          </span>
        </p>
        <h2 className="hj-h2 dx-title" id="dx-title" ref={headingRef} tabIndex={-1}>
          {record.title}
        </h2>
        {d.majorReason && <p className="dx-reason">{d.majorReason}.</p>}
        <dl className="hj-meta">
          <div><dt>{d.placeLabel}</dt><dd>{record.location}</dd></div>
          <div><dt>Expedition stage</dt><dd>{record.chapterLabel}{chapter ? ` — ${chapter.title}` : ''}</dd></div>
          <div><dt>Journal section</dt><dd>{SECTION_TITLE[record.category]}</dd></div>
          <div><dt>Provenance</dt><dd>Fictional — project canon. Not real-world archaeology.</dd></div>
        </dl>
      </header>

      <section className="dx-step" aria-labelledby="dx-s1">
        <h3 className="hj-h4" id="dx-s1"><span className="dx-num">1</span> Observation</h3>
        {first && <TierBlock s={first} />}
      </section>

      <section className="dx-step" aria-labelledby="dx-s2">
        <h3 className="hj-h4" id="dx-s2"><span className="dx-num">2</span> Inspection · {INSPECT_LABEL[d.cls]}</h3>
        {d.inspection.drawing === 'survey-chart' && (
          <figure className="hj-fig dx-fig">
            <SurveyChartImage />
            <figcaption>In-game drawing of the chart as recorded. Not a photograph or a reconstruction.</figcaption>
          </figure>
        )}
        {d.inspection.mark && (
          <p className="dx-mark"><span className="dx-tier__label">Carved mark</span> {d.inspection.mark}</p>
        )}
        {d.inspection.context && <p className="dx-context">{d.inspection.context}</p>}
        {d.inspection.roster && (
          <table className="hj-toc dx-roster">
            <caption className="dx-tier__label">Allocations as written · no other columns are recorded</caption>
            <thead><tr><th scope="col">Group</th><th scope="col">People</th><th scope="col">Seal</th></tr></thead>
            <tbody>
              {d.inspection.roster.map((r) => (
                <tr key={r.ward}><th scope="row">{r.ward}</th><td>{r.people}</td><td>{r.seal}</td></tr>
              ))}
            </tbody>
          </table>
        )}
        {items.length > 0 && (
          <div className="dx-lens">
            <p className="dx-lens__count" aria-live="polite">{unit} {step + 1} of {items.length}</p>
            <p className={d.cls === 'inscription' ? 'dx-lens__text dx-lens__text--inscribed' : 'dx-lens__text'}>
              {items[step]}
            </p>
            {items.length > 1 && (
              <div className="dx-lens__nav">
                <button type="button" className="hj-btn hj-btn--small" disabled={step === 0}
                  onClick={() => setStep((s) => Math.max(0, s - 1))}>
                  Previous {unit.toLowerCase()}
                </button>
                <button type="button" className="hj-btn hj-btn--small" disabled={step === items.length - 1}
                  onClick={() => setStep((s) => Math.min(items.length - 1, s + 1))}>
                  Next {unit.toLowerCase()}
                </button>
              </div>
            )}
            {items.length > 1 && (
              <ol className="dx-lens__list" aria-label={`All recorded ${unit.toLowerCase()}s`}>
                {items.map((item, i) => (
                  <li key={i}>
                    <button type="button" className="dx-lens__item" aria-current={i === step ? 'true' : undefined}
                      onClick={() => setStep(i)}>
                      <span className="hj-sr">{unit} {i + 1}: </span>{item}
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
        <p className="dx-unknown"><span className="dx-tier__label">Not recorded</span> {d.notRecorded}</p>
      </section>

      <section className="dx-step" aria-labelledby="dx-s3">
        <h3 className="hj-h4" id="dx-s3"><span className="dx-num">3</span> Interpretation</h3>
        {rest.map((s, i) => <TierBlock key={i} s={s} />)}
        {d.open.map((q) => (
          <div key={q.text} className="dx-tier dx-tier--open">
            <p className="dx-tier__label">{q.status === 'open' ? 'Unresolved' : 'Open question as recorded'}</p>
            <p className="dx-tier__text">{q.text}</p>
          </div>
        ))}
      </section>

      <section className="dx-step" aria-labelledby="dx-s4">
        <h3 className="hj-h4" id="dx-s4"><span className="dx-num">4</span> Journal record</h3>
        <p className="dx-body">Entered in the Journal as {record.catalogueId}. Opening it again never repeats a reward.</p>
        {record.memory && record.memoryUnlocked && (
          <div className="hj-memory">
            <h4>Relic memory — {record.memory.title}</h4>
            <p>{record.memory.clue}</p>
            {onReplayCinematic && canReplayMemory && !canReplayMemory(record.memory.cinematicId) && (
              <p className="hj-memory-note">This memory replays inside the temple where it was recorded.</p>
            )}
            {onReplayCinematic && (!canReplayMemory || canReplayMemory(record.memory.cinematicId)) && (
              <button type="button" className="hj-btn" onClick={() => { onClose(); onReplayCinematic(record.memory!.cinematicId) }}>
                Replay relic memory
              </button>
            )}
          </div>
        )}
        {canon.length > 0 && (
          <>
            <h4 className="dx-sub">Compare documented records</h4>
            <ul className="dx-compare-list">
              {canon.map((l) => {
                const other = byId.get(l.targetId)
                const open = comparing === l.targetId
                return (
                  <li key={l.targetId}>
                    <button type="button" className="hj-btn hj-btn--small" aria-expanded={open}
                      aria-controls={`dx-cmp-${l.targetId}`} onClick={() => setComparing(open ? null : l.targetId)}>
                      Compare with {l.targetTitle}
                    </button>
                    {open && other && (
                      <div className="dx-compare" id={`dx-cmp-${l.targetId}`}>
                        <div>
                          <p className="hj-cat">{record.catalogueId} · {record.title}</p>
                          <p className="dx-tier__text">{record.description}</p>
                        </div>
                        <div>
                          <p className="hj-cat">{other.catalogueId} · {other.title}</p>
                          <p className="dx-tier__text">{other.description}</p>
                          <button type="button" className="hj-link hj-link--small" onClick={() => onInspect(other.id)}>
                            Inspect {other.title}
                          </button>
                        </div>
                        {l.basis && (
                          <p className="dx-compare__basis">
                            <span className="dx-tier__label">Stated by the records</span> “{l.basis}”
                          </p>
                        )}
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          </>
        )}
        {sameSite.length > 0 && (
          <>
            <h4 className="dx-sub">Also recorded at {record.site}</h4>
            <ul className="hj-inline dx-inline">
              {sameSite.map((l) => (
                <li key={l.targetId}>
                  <button type="button" className="hj-link" onClick={() => onInspect(l.targetId)}>{l.targetTitle}</button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="dx-step" aria-labelledby="dx-s5">
        <h3 className="hj-h4" id="dx-s5"><span className="dx-num">5</span> Further investigation</h3>
        <div className="hj-actions dx-actions">
          <button type="button" className="hj-btn hj-wb__pin" aria-pressed={onTable} disabled={tableFull}
            aria-label={`On table: ${record.title}`} onClick={togglePin}>
            {onTable ? '✓ On table' : '+ On table'}
          </button>
          <button type="button" className="hj-btn" onClick={() => onOpenBoard('workbench')}>Open the workbench</button>
        </div>
        <p className="hj-board-notice" role="status">
          {tableFull ? `The table holds ${INVESTIGATION_LIMITS.cites} records. Remove one on the workbench first.` : notice}
        </p>
        {inquiries.length > 0 && (
          <>
            <h4 className="dx-sub">Lines of inquiry that use this record</h4>
            <ul className="dx-inq">
              {inquiries.map((q) => (
                <li key={q.id} className={verified.has(q.id) ? 'hj-rel--verified' : 'hj-rel--stated'}>
                  <p className="dx-tier__label">
                    {verified.has(q.id) ? (q.outcome === 'unresolved' ? 'Your deduction · verified · unresolved' : 'Your deduction · verified') : 'Open line of inquiry · not yet tested'}
                  </p>
                  <p className="dx-inq__q">{q.question}</p>
                  {verified.has(q.id) && (
                    <>
                      <p className="dx-tier__text">{q.conclusion}</p>
                      <p className="dx-tier__text"><span className="dx-tier__label">Still open</span> {q.followUp}</p>
                    </>
                  )}
                </li>
              ))}
            </ul>
            <button type="button" className="hj-btn hj-btn--small" onClick={() => onOpenBoard('inquiry')}>
              Open lines of inquiry
            </button>
          </>
        )}
        {(hypotheses.length > 0 || proposals.length > 0) && (
          <>
            <h4 className="dx-sub">Your notes that cite this record</h4>
            <ul className="dx-notes">
              {hypotheses.map((h) => (
                <li key={`h${h.id}`} className={`hj-hyp${h.status === 'set_aside' ? ' is-aside' : ''}`}>
                  <span className="hj-tag hj-tag--player">
                    {h.status === 'set_aside' ? 'Your hypothesis · set aside' : 'Your hypothesis · unverified'}
                  </span>
                  <p className="hj-hyp__text">{h.text}</p>
                </li>
              ))}
              {proposals.map((p) => (
                <li key={`l${p.a}${p.b}`} className="hj-rel--proposed">
                  <span className="hj-tag hj-tag--player">Your proposal · not established</span>
                  <p className="hj-hyp__text">
                    Connected with {p.other!.title}
                    {p.note ? <Fragment> — {p.note}</Fragment> : null}
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
        {inquiries.length === 0 && hypotheses.length === 0 && proposals.length === 0 && (
          <p className="dx-body">No line of inquiry uses this record yet. You can still place it on the table and write your own hypothesis.</p>
        )}
      </section>
    </article>
  )
}
