import type { Quest, QuestState } from '../../game/quests/questTypes'
import { CHAPTER5_LEAD, THRESHOLD_QUEST_ID } from '../../game/threshold/thresholdProgress'
import { FINAL_LEAD, SANCTUARY_QUEST } from '../../game/sanctuary/sanctuaryProgress'
import { getVisibleQuests, matchesQuery } from './journalData'

export type MissionFilter = 'all' | 'active' | 'available' | 'completed'

const STATE_LABEL: Record<QuestState, string> = {
  locked: 'Not recorded',
  discovered: 'Discovered',
  available: 'Available',
  active: 'In progress',
  completed: 'Completed',
}

interface MissionsPageProps {
  quests: Quest[]
  activeQuestId: string | null
  filter: MissionFilter
  onFilter: (f: MissionFilter) => void
  query: string
  selectedId: string
  onSelect: (id: string) => void
  /** Mobile: which pane is showing. Ignored by desktop CSS (both panes visible). */
  pane: 'list' | 'detail'
  onPane: (p: 'list' | 'detail') => void
  onTrack: (id: string) => void
  onReplaySentinel?: () => void
  onClose: () => void
}

/** Mission history and dossiers. Locked missions are never listed; rewards show only once earned. */
export default function MissionsPage({
  quests,
  activeQuestId,
  filter,
  onFilter,
  query,
  selectedId,
  onSelect,
  pane,
  onPane,
  onTrack,
  onReplaySentinel,
  onClose,
}: MissionsPageProps) {
  const visible = getVisibleQuests(quests)
  const count = (f: MissionFilter) =>
    visible.filter((q) =>
      f === 'all'
        ? true
        : f === 'active'
          ? q.state === 'active'
          : f === 'completed'
            ? q.state === 'completed'
            : q.state === 'available' || q.state === 'discovered',
    ).length

  const list = visible.filter((q) => {
    const byFilter =
      filter === 'all'
        ? true
        : filter === 'active'
          ? q.state === 'active'
          : filter === 'completed'
            ? q.state === 'completed'
            : q.state === 'available' || q.state === 'discovered'
    return byFilter && matchesQuery(query, q.title, q.regionName, q.summary)
  })
  const selected = visible.find((q) => q.id === selectedId) ?? list[0]
  const done = selected ? selected.objectives.filter((o) => o.isCompleted).length : 0

  return (
    <div className="hj-missions" data-pane={pane}>
      <div className="hj-missions__list">
        <div className="hj-seg" role="group" aria-label="Filter missions">
          {(
            [
              ['all', 'All'],
              ['active', 'In progress'],
              ['available', 'Available'],
              ['completed', 'History'],
            ] as [MissionFilter, string][]
          ).map(([f, label]) => (
            <button
              key={f}
              type="button"
              className="hj-seg__btn"
              aria-pressed={filter === f}
              onClick={() => onFilter(f)}
            >
              {label} <span className="hj-count">{count(f)}</span>
            </button>
          ))}
        </div>

        {list.length === 0 ? (
          <p className="hj-empty">No missions match.</p>
        ) : (
          <ul className="hj-mlist">
            {list.map((q) => (
              <li key={q.id}>
                <button
                  type="button"
                  className="hj-mitem"
                  aria-current={selected?.id === q.id ? 'true' : undefined}
                  onClick={() => {
                    onSelect(q.id)
                    onPane('detail')
                  }}
                >
                  <span className="hj-mitem__state">
                    {activeQuestId === q.id ? 'Current directive' : STATE_LABEL[q.state]}
                  </span>
                  <span className="hj-mitem__title">{q.title}</span>
                  <span className="hj-mitem__region">{q.regionName}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="hj-missions__detail">
        <button type="button" className="hj-btn hj-missions__back" onClick={() => onPane('list')}>
          ← All missions
        </button>
        {selected ? (
          <article className="hj-dossier" aria-labelledby="hj-dossier-title">
            <p className="hj-cat">
              {selected.category} · {selected.difficulty} · {STATE_LABEL[selected.state]}
            </p>
            <h3 className="hj-rec__title" id="hj-dossier-title">
              {selected.title}
            </h3>
            <p className="hj-dossier__region">{selected.regionName}</p>
            <p className="hj-rec__body">{selected.summary}</p>

            <h4 className="hj-h4">Field notes</h4>
            <p className="hj-rec__body">{selected.lore}</p>

            <h4 className="hj-h4">
              Objectives <span className="hj-count">{done} of {selected.objectives.length}</span>
            </h4>
            <div
              className="hj-ruler"
              role="img"
              aria-label={`${done} of ${selected.objectives.length} objectives complete`}
            >
              {selected.objectives.map((o) => (
                <span key={o.id} className={o.isCompleted ? 'is-done' : ''} />
              ))}
            </div>
            <ol className="hj-objs">
              {selected.objectives.map((o) => (
                <li key={o.id} className={o.isCompleted ? 'is-done' : ''}>
                  <span className="hj-objs__state">{o.isCompleted ? 'Done' : 'Open'}</span>
                  <span>{o.description}</span>
                </li>
              ))}
            </ol>

            {selected.state === 'completed' && selected.rewards && (
              <>
                <h4 className="hj-h4">Recovered</h4>
                <p className="hj-rec__body">
                  <strong>{selected.rewards.relicName}</strong> — {selected.rewards.relicDescription}
                </p>
                <p className="hj-note">
                  {selected.id === THRESHOLD_QUEST_ID
                    ? CHAPTER5_LEAD
                    : selected.id === SANCTUARY_QUEST
                      ? FINAL_LEAD
                      : 'Conduit restored · Master Aquifer awakened'}
                </p>
              </>
            )}

            {selected.state === 'completed' && !selected.rewards && <p className="hj-note">Forest Basin Campaign complete · The crossing record is in History.</p>}
            <div className="hj-actions">
              {selected.state !== 'completed' && (
                <button
                  type="button"
                  className="hj-btn hj-btn--primary"
                  disabled={activeQuestId === selected.id}
                  onClick={() => onTrack(selected.id)}
                >
                  {activeQuestId === selected.id ? 'Current directive' : 'Track this mission'}
                </button>
              )}
              {selected.id === THRESHOLD_QUEST_ID && selected.state === 'completed' && onReplaySentinel && (
                <button
                  type="button"
                  className="hj-btn"
                  onClick={() => {
                    onClose()
                    onReplaySentinel()
                  }}
                >
                  Replay sentinel bypass
                </button>
              )}
            </div>
          </article>
        ) : (
          <p className="hj-empty">Select a mission to read its dossier.</p>
        )}
      </div>
    </div>
  )
}
