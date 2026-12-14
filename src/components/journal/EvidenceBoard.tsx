import type { Quest } from '../../game/quests/questTypes'
import type { StoryProgressState } from '../../game/story/storyTypes'
import {
  getConfirmedRelationships,
  getKnownClues,
  getOpenObjectives,
} from './journalData'
import type { JournalRecord } from './journalData'

interface EvidenceBoardProps {
  records: JournalRecord[]
  quests: Quest[]
  story: StoryProgressState
  onOpenRecord: (id: string) => void
  onOpenMission: (questId: string) => void
}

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
 * Read-only investigation view. Every row is a record the player has genuinely collected, grouped
 * by what the game data can actually support (master plan §4.4). Classes with no supporting data
 * say so plainly instead of being filled with invented content. Controls here only navigate to
 * the underlying record; nothing is authored or saved.
 */
export default function EvidenceBoard({
  records,
  quests,
  story,
  onOpenRecord,
  onOpenMission,
}: EvidenceBoardProps) {
  const observations = records.filter((r) => r.kind === 'observation')
  const claims = records.filter((r) => r.kind === 'claim')
  const confirmed = getConfirmedRelationships(records, story)
  const open = getOpenObjectives(quests)
  const clues = getKnownClues(story)

  return (
    <div className="hj-evidence">
      <p className="hj-lede">
        Read-only summary of what you have actually collected, sorted by how well it is supported.
        Nothing here is added by the notebook: each entry is a record already in your Journal.
      </p>

      <section className="hj-ev-class" aria-labelledby="hj-ev-obs">
        <h3 id="hj-ev-obs">
          <span className="hj-ev-mark" aria-hidden="true">A</span> Direct observations
          <span className="hj-count">{observations.length}</span>
        </h3>
        <p className="hj-ev-def">What you saw or found yourself, recorded where you found it.</p>
        {observations.length > 0 ? (
          <ul className="hj-ev-list">
            {observations.map((r) => (
              <RecordRow key={r.id} r={r} onOpen={onOpenRecord} />
            ))}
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
            {claims.map((r) => (
              <RecordRow key={r.id} r={r} onOpen={onOpenRecord} />
            ))}
          </ul>
        ) : (
          <p className="hj-empty">No inscriptions read yet.</p>
        )}
      </section>

      <section className="hj-ev-class" aria-labelledby="hj-ev-conf">
        <h3 id="hj-ev-conf">
          <span className="hj-ev-mark" aria-hidden="true">C</span> Confirmed relationships
          <span className="hj-count">{confirmed.length}</span>
        </h3>
        <p className="hj-ev-def">
          Connections stated in the game’s own text, with the sentence that states them. The notebook
          does not infer links.
        </p>
        {confirmed.length > 0 ? (
          <ul className="hj-ev-list">
            {confirmed.map((c) => (
              <li key={c.key} className="hj-ev-rel">
                {c.type === 'canon' ? (
                  <p className="hj-ev-rel__pair">
                    <button type="button" className="hj-link" onClick={() => onOpenRecord(c.from.id)}>
                      {c.from.title}
                    </button>
                    <span className="hj-ev-rel__arrow" aria-label="confirms"> ⟶ </span>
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
          </ul>
        ) : (
          <p className="hj-empty">
            No relationships are stated yet by the records you hold.
          </p>
        )}
      </section>

      <section className="hj-ev-class" aria-labelledby="hj-ev-open">
        <h3 id="hj-ev-open">
          <span className="hj-ev-mark" aria-hidden="true">D</span> Unresolved questions
          <span className="hj-count">{open.reduce((n, x) => n + x.open.length, 0)}</span>
        </h3>
        <p className="hj-ev-def">Objectives of known missions that are still open.</p>
        {open.length > 0 ? (
          <ul className="hj-ev-list">
            {open.map(({ quest, open: objs }) => (
              <li key={quest.id} className="hj-ev-open">
                <button type="button" className="hj-link" onClick={() => onOpenMission(quest.id)}>
                  {quest.title}
                </button>
                <span className="hj-ev-row__loc">{quest.regionName}</span>
                <ul className="hj-ev-sub">
                  {objs.map((o) => (
                    <li key={o.id}>{o.description}</li>
                  ))}
                </ul>
              </li>
            ))}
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

      <section className="hj-ev-class hj-ev-class--none" aria-labelledby="hj-ev-hyp">
        <h3 id="hj-ev-hyp">
          <span className="hj-ev-mark" aria-hidden="true">E</span> Hypotheses
          <span className="hj-count">0</span>
        </h3>
        <p className="hj-ev-def">Explanations you propose that the evidence could support but does not yet prove.</p>
        <p className="hj-empty">
          The game does not yet record player-written hypotheses, so none are shown. Nothing has been
          invented to fill this section.
        </p>
      </section>

      <section className="hj-ev-class hj-ev-class--none" aria-labelledby="hj-ev-spec">
        <h3 id="hj-ev-spec">
          <span className="hj-ev-mark" aria-hidden="true">F</span> Speculation
          <span className="hj-count">0</span>
        </h3>
        <p className="hj-ev-def">Guesses with little or no support, or readings that may mislead.</p>
        <p className="hj-empty">
          None recorded. Player-created connections need a save format that does not exist yet; see the
          implementation report.
        </p>
      </section>
    </div>
  )
}
