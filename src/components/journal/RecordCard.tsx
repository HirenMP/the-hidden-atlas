import { SurveyChartImage } from '../../game/observatory/SilentMeridianPanel'
import { SURVEY_CHART_ID } from '../../game/observatory/silentMeridian'
import type { CinematicId } from '../../game/story/storyTypes'
import { KIND_LABEL, getRelatedLinks } from './journalData'
import type { JournalRecord } from './journalData'

interface RecordCardProps {
  record: JournalRecord
  allRecords: JournalRecord[]
  highlighted?: boolean
  /** Existing in-world hint kept from the previous Journal (observatory → survey chart). */
  surveyHint?: boolean
  onOpenRecord: (id: string) => void
  onInspect?: (id: string) => void
  onReplayCinematic?: (id: CinematicId) => void
  canReplayMemory?: (id: CinematicId) => boolean
  onClose: () => void
}

/** One catalogued field record. Shows only text the game already holds for the entry. */
export default function RecordCard({
  record,
  allRecords,
  highlighted,
  surveyHint,
  onOpenRecord,
  onInspect,
  onReplayCinematic,
  canReplayMemory,
  onClose,
}: RecordCardProps) {
  const links = getRelatedLinks(record, allRecords)
  const canon = links.filter((l) => l.kind === 'canon')
  const sameSite = links.filter((l) => l.kind === 'same-site')

  return (
    <article
      id={`hj-rec-${record.id}`}
      className={`hj-rec hj-rec--${record.kind}${highlighted ? ' hj-rec--hl' : ''}`}
      tabIndex={-1}
      aria-labelledby={`hj-rec-t-${record.id}`}
    >
      <header className="hj-rec__head">
        <span className="hj-cat">{record.catalogueId}</span>
        <span className="hj-tag">{KIND_LABEL[record.kind]}</span>
      </header>
      <h3 className="hj-rec__title" id={`hj-rec-t-${record.id}`}>
        {record.symbol ? <span aria-hidden="true">{record.symbol} </span> : null}
        {record.title}
      </h3>

      <dl className="hj-meta">
        <div>
          <dt>Location</dt>
          <dd>{record.location}</dd>
        </div>
        <div>
          <dt>Expedition stage</dt>
          <dd>{record.chapterLabel}</dd>
        </div>
        <div>
          <dt>Provenance</dt>
          <dd>Fictional — project canon</dd>
        </div>
      </dl>

      {record.id === SURVEY_CHART_ID && (
        <figure className="hj-fig">
          <SurveyChartImage />
          <figcaption>Survey chart as recorded in the field (in-game drawing).</figcaption>
        </figure>
      )}

      <p className="hj-rec__body">{record.description}</p>

      <div className="hj-sig">
        <h4>{record.kind === 'claim' ? 'What the source states' : 'Recorded significance'}</h4>
        <p>{record.significance}</p>
      </div>

      {onInspect && (
        <p className="hj-rec__inspect">
          <button
            type="button"
            id={`hj-insp-${record.id}`}
            className="hj-btn hj-btn--small"
            aria-label={`Inspect: ${record.title}`}
            onClick={() => onInspect(record.id)}
          >
            Inspect
          </button>
        </p>
      )}

      {surveyHint && (
        <p className="hj-note">A survey instrument on the terrace bears the same mark on two rings.</p>
      )}

      {record.memory && record.memoryUnlocked && (
        <div className="hj-memory">
          <h4>
            Relic memory — {record.memory.title}
          </h4>
          <p>{record.memory.clue}</p>
          {onReplayCinematic && canReplayMemory && !canReplayMemory(record.memory.cinematicId) && (
            <p className="hj-memory-note">This memory replays inside the temple where it was recorded.</p>
          )}
          {onReplayCinematic && (!canReplayMemory || canReplayMemory(record.memory.cinematicId)) && (
            <button
              type="button"
              className="hj-btn"
              onClick={() => {
                onClose()
                onReplayCinematic(record.memory!.cinematicId)
              }}
            >
              Replay relic memory
            </button>
          )}
        </div>
      )}

      {(canon.length > 0 || sameSite.length > 0) && (
        <div className="hj-related">
          {canon.length > 0 && (
            <>
              <h4>Established connection</h4>
              <ul>
                {canon.map((l) => (
                  <li key={l.targetId}>
                    <button type="button" className="hj-link" onClick={() => onOpenRecord(l.targetId)}>
                      {l.targetTitle}
                    </button>
                    {l.basis && <span className="hj-basis"> — “{l.basis}”</span>}
                  </li>
                ))}
              </ul>
            </>
          )}
          {sameSite.length > 0 && (
            <>
              <h4>Also recorded at {record.site}</h4>
              <ul className="hj-inline">
                {sameSite.map((l) => (
                  <li key={l.targetId}>
                    <button type="button" className="hj-link" onClick={() => onOpenRecord(l.targetId)}>
                      {l.targetTitle}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </article>
  )
}
