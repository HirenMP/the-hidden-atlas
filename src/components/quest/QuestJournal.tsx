import { EndingBook } from '../../game/ending/EndingBook'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useGameDialog } from '../useGameDialog'
import { isSurveyAvailable, SURVEY_CHART_ID } from '../../game/observatory/silentMeridian'
import type { Quest } from '../../game/quests/questTypes'
import { STORY_CHAPTERS } from '../../game/story/storyData'
import { createInitialStoryState, getChapterStatusLabel } from '../../game/story/storyManager'
import type { ChapterId, CinematicId, CodexCategory, StoryProgressState } from '../../game/story/storyTypes'
import EvidenceBoard, { type BoardView } from '../journal/EvidenceBoard'
import MissionsPage from '../journal/MissionsPage'
import type { MissionFilter } from '../journal/MissionsPage'
import RecordCard from '../journal/RecordCard'
import DiscoveryInspector from '../journal/DiscoveryInspector'
import FieldNotesPanel, { type FieldNotesExchange } from '../journal/FieldNotesPanel'
import { useInvestigation } from '../../game/investigation/investigationContext'
import { CLASS_LABEL, describeDiscovery, latestRecorded } from '../../game/discovery/discovery'
import {
  KIND_LABEL,
  chaptersWithRecords,
  getCategoryCounts,
  getRecordedRecords,
  getRecordedSites,
  getVisibleQuests,
  matchesQuery,
} from '../journal/journalData'
import type { JournalRecord } from '../journal/journalData'
import '../journal/journal.css'

interface QuestJournalProps {
  isOpen: boolean
  quests: Quest[]
  activeQuestId: string | null
  storyState?: StoryProgressState
  onClose: () => void
  onSelectActiveQuest: (questId: string) => void
  onReplaySentinel?: () => void
  onReplayCinematic?: (cinematicId: CinematicId) => void
  /**
   * Which relic memories this scene can actually play. A memory's camera path is authored in its own
   * temple's coordinates, so another scene must not offer it. Omitted: every memory is replayable.
   */
  canReplayMemory?: (cinematicId: CinematicId) => boolean
  /** Open straight to this record's inspection (a discovery notice's Inspect). Ignored unless recorded. */
  inspectRecordId?: string | null
}

type TabId =
  | 'index'
  | 'missions'
  | 'observations'
  | 'inscriptions'
  | 'relics'
  | 'history'
  | 'evidence'
  | 'chronicle'
  | 'fieldnotes'

const TABS: { id: TabId; label: string }[] = [
  { id: 'index', label: 'Index' },
  { id: 'missions', label: 'Missions' },
  { id: 'observations', label: 'Observations' },
  { id: 'inscriptions', label: 'Inscriptions' },
  { id: 'relics', label: 'Relics' },
  { id: 'history', label: 'History' },
  { id: 'evidence', label: 'Evidence' },
  { id: 'chronicle', label: 'Chronicle' },
  { id: 'fieldnotes', label: 'Field notes' },
]

const TAB_BY_CATEGORY: Record<CodexCategory, TabId> = {
  discovery: 'observations',
  inscription: 'inscriptions',
  relic: 'relics',
  history: 'history',
}

const CATEGORY_BY_TAB: Partial<Record<TabId, CodexCategory>> = {
  observations: 'discovery',
  inscriptions: 'inscription',
  relics: 'relic',
  history: 'history',
}

const CATEGORY_TITLE: Record<CodexCategory, string> = {
  discovery: 'Field observations',
  inscription: 'Inscriptions',
  relic: 'Relics and artefacts',
  history: 'Historical accounts',
}

const EMPTY_HINT: Record<CodexCategory, string> = {
  discovery: 'Explore the basin and its ruins; what you find on the ground is entered here.',
  inscription: 'Read the stelae and carved panels you come across; each inscription is copied here.',
  relic: 'Recover relics from restored sites; each is catalogued here.',
  history: 'Historical accounts are entered as the expedition pieces them together.',
}

const SECTION_NOTE = 'All records in this notebook are fictional project canon.'

export default function QuestJournal({
  isOpen,
  quests,
  activeQuestId,
  storyState,
  onClose,
  onSelectActiveQuest,
  onReplayCinematic,
  canReplayMemory,
  onReplaySentinel,
  inspectRecordId,
}: QuestJournalProps) {
  const [archive, setArchive] = useState<'record' | 'credits' | null>(null)
  const [tab, setTab] = useState<TabId>('index')
  const [query, setQuery] = useState('')
  const [chapterFilter, setChapterFilter] = useState<ChapterId | 'all'>('all')
  const [missionFilter, setMissionFilter] = useState<MissionFilter>('all')
  const [userMissionId, setUserMissionId] = useState<string | null>(null)
  const [pane, setPane] = useState<'list' | 'detail'>('list')
  const [focusId, setFocusId] = useState<string | null>(null)
  // Record being inspected (Observation → Inspection → Interpretation → Journal → Investigation).
  const [inspectId, setInspectId] = useState<string | null>(null)
  // Evidence-board working surface: which records are on the comparison table. Session-only.
  const [boardPins, setBoardPins] = useState<string[]>([])
  // Field notes answers: kept across tabs and inspections, dropped when the Journal closes.
  const [notesLog, setNotesLog] = useState<FieldNotesExchange[]>([])
  const [notesOpenedWith, setNotesOpenedWith] = useState(isOpen)
  if (notesOpenedWith !== isOpen) {
    setNotesOpenedWith(isOpen)
    if (!isOpen) setNotesLog([])
  }
  const [boardView, setBoardView] = useState<BoardView>('workbench')
  const pageRef = useRef<HTMLDivElement>(null)
  const bookRef = useRef<HTMLDivElement>(null)
  const tabRefs = useRef<Partial<Record<TabId, HTMLButtonElement | null>>>({})

  const story = storyState ?? createInitialStoryState()
  const { state: investigation } = useInvestigation()
  const dialogRef = useGameDialog(isOpen)

  // showModal() focuses the first focusable control, which would be the search field. When the
  // journal is opened with the J key, that keypress would then be typed into the field. Park focus
  // on the notebook itself (declared after useGameDialog, so it runs after showModal()).
  useLayoutEffect(() => {
    if (isOpen) bookRef.current?.focus({ preventScroll: true })
  }, [isOpen])

  const records = useMemo(() => getRecordedRecords(story), [story])

  // A discovery notice asked to inspect a record. Only a recorded record can be opened.
  useLayoutEffect(() => {
    if (!isOpen || !inspectRecordId) return
    const rec = records.find((r) => r.id === inspectRecordId)
    if (!rec) return
    setQuery('')
    setChapterFilter('all')
    setFocusId(null)
    setTab(TAB_BY_CATEGORY[rec.category])
    setInspectId(rec.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, inspectRecordId])
  const counts = useMemo(() => getCategoryCounts(story), [story])
  const sites = useMemo(() => getRecordedSites(records), [records])
  const visibleQuests = useMemo(() => getVisibleQuests(quests), [quests])
  const missionId = userMissionId ?? activeQuestId ?? visibleQuests[0]?.id ?? ''
  const activeQuest = quests.find((q) => q.id === activeQuestId)

  // "J" closes the journal — but never while the player is typing in the search/filter controls.
  useEffect(() => {
    if (!isOpen || archive) return
    const handleKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA')) return
      if (!e.repeat && e.code === 'KeyJ') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose, archive])

  const searching = query.trim().length > 0
  const view: TabId | 'search' = searching ? 'search' : tab

  // Jump-to-record: after the target page renders, bring the entry into view and focus it.
  useEffect(() => {
    if (!isOpen || !focusId) return
    const el = pageRef.current?.querySelector<HTMLElement>(`#hj-rec-${CSS.escape(focusId)}`)
    if (el) {
      el.scrollIntoView({ block: 'start' })
      el.focus({ preventScroll: true })
    }
  }, [isOpen, focusId, view])

  if (!isOpen) return null

  const goTab = (id: TabId) => {
    setTab(id)
    setQuery('')
    setFocusId(null)
    setInspectId(null)
    setChapterFilter('all')
    pageRef.current?.scrollTo({ top: 0 })
  }
  const openRecord = (id: string) => {
    const rec = records.find((r) => r.id === id)
    if (!rec) return
    setQuery('')
    setChapterFilter('all')
    setTab(TAB_BY_CATEGORY[rec.category])
    setInspectId(null)
    setFocusId(id)
  }
  const inspect = (id: string) => {
    const rec = records.find((r) => r.id === id)
    if (!rec) return
    setQuery('')
    setChapterFilter('all')
    setFocusId(null)
    setTab(TAB_BY_CATEGORY[rec.category])
    setInspectId(id)
  }
  const leaveInspection = () => {
    const id = inspectId
    setInspectId(null)
    if (!id) return
    setFocusId(id)
    // After the record list renders (and the jump-to-record effect runs), return focus to the
    // record's own Inspect button so keyboard users land where they started.
    requestAnimationFrame(() => document.getElementById(`hj-insp-${id}`)?.focus({ preventScroll: true }))
  }
  const openBoard = (next: BoardView) => {
    setBoardView(next)
    goTab('evidence')
  }
  const openMission = (id: string) => {
    setQuery('')
    setMissionFilter('all')
    setUserMissionId(id)
    setPane('detail')
    setTab('missions')
    setFocusId(null)
  }

  const onTabKey = (e: React.KeyboardEvent, i: number) => {
    let next = -1
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = (i + 1) % TABS.length
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = (i - 1 + TABS.length) % TABS.length
    else if (e.key === 'Home') next = 0
    else if (e.key === 'End') next = TABS.length - 1
    if (next < 0) return
    e.preventDefault()
    tabRefs.current[TABS[next].id]?.focus()
    goTab(TABS[next].id)
  }

  const latest = latestRecorded(story, 5)
    .map((id) => records.find((r) => r.id === id))
    .filter((r): r is JournalRecord => Boolean(r))
  const recordedTotal = counts.reduce((n, c) => n + c.recorded, 0)
  const isBlank = recordedTotal === 0 && visibleQuests.length === 0

  const renderRecordPage = (category: CodexCategory) => {
    const inspected = inspectId ? records.find((r) => r.id === inspectId && r.category === category) : undefined
    if (inspected) {
      return (
        <DiscoveryInspector
          key={inspected.id}
          record={inspected}
          records={records}
          pinned={boardPins}
          onPinned={setBoardPins}
          onBack={leaveInspection}
          onInspect={inspect}
          onOpenBoard={openBoard}
          onReplayCinematic={onReplayCinematic}
          canReplayMemory={canReplayMemory}
          onClose={onClose}
        />
      )
    }
    const inCat = records.filter((r) => r.category === category)
    const filtered = inCat.filter((r) => chapterFilter === 'all' || r.chapterId === chapterFilter)
    const total = counts.find((c) => c.category === category)?.total ?? 0
    const chapters = chaptersWithRecords(inCat)
    return (
      <>
        <div className="hj-page-head">
          <h2 className="hj-h2">{CATEGORY_TITLE[category]}</h2>
          <p className="hj-count-line">
            {inCat.length} recorded · {Math.max(total - inCat.length, 0)} not yet recorded
          </p>
        </div>
        {chapters.length > 1 && (
          <label className="hj-filter">
            <span>Expedition stage</span>
            <select
              value={chapterFilter}
              onChange={(e) => setChapterFilter(e.target.value as ChapterId | 'all')}
            >
              <option value="all">All stages</option>
              {chapters.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        )}
        {filtered.length === 0 ? (
          <p className="hj-empty">
            {inCat.length === 0 ? EMPTY_HINT[category] : 'No records in this stage.'}
          </p>
        ) : (
          <div className="hj-records">
            {filtered.map((r) => (
              <RecordCard
                key={r.id}
                record={r}
                allRecords={records}
                highlighted={focusId === r.id}
                surveyHint={
                  r.id === 'codex_celestial_observatory' &&
                  isSurveyAvailable(story) &&
                  !story.unlockedCodexIds.includes(SURVEY_CHART_ID)
                }
                onOpenRecord={openRecord}
                onInspect={inspect}
                onReplayCinematic={onReplayCinematic}
                canReplayMemory={canReplayMemory}
                onClose={onClose}
              />
            ))}
          </div>
        )}
      </>
    )
  }

  const renderSearch = () => {
    const recHits: JournalRecord[] = records.filter((r) =>
      matchesQuery(query, r.title, r.location, r.description, r.significance, r.catalogueId),
    )
    const missionHits = visibleQuests.filter((q) => matchesQuery(query, q.title, q.regionName, q.summary))
    const total = recHits.length + missionHits.length
    return (
      <>
        <div className="hj-page-head">
          <h2 className="hj-h2">Search</h2>
          <p className="hj-count-line" role="status">
            {total === 0 ? `Nothing recorded matches “${query.trim()}”.` : `${total} match${total === 1 ? '' : 'es'} for “${query.trim()}”`}
          </p>
        </div>
        {recHits.length > 0 && (
          <ul className="hj-ev-list">
            {recHits.map((r) => (
              <li key={r.id} className="hj-ev-row">
                <span className="hj-cat">{r.catalogueId}</span>
                <span className="hj-ev-row__main">
                  <button type="button" className="hj-link" onClick={() => openRecord(r.id)}>
                    {r.title}
                  </button>
                  <span className="hj-ev-row__loc">
                    {KIND_LABEL[r.kind]} · {r.location}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
        {missionHits.length > 0 && (
          <>
            <h3 className="hj-h4">Missions</h3>
            <ul className="hj-ev-list">
              {missionHits.map((q) => (
                <li key={q.id} className="hj-ev-row">
                  <span className="hj-cat">MISSION</span>
                  <span className="hj-ev-row__main">
                    <button type="button" className="hj-link" onClick={() => openMission(q.id)}>
                      {q.title}
                    </button>
                    <span className="hj-ev-row__loc">{q.regionName}</span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </>
    )
  }

  const renderIndex = () => (
    <>
      <div className="hj-page-head">
        <p className="hj-cat">Field notebook · Forest Basin expedition</p>
        <h2 className="hj-h2">Expedition index</h2>
      </div>

      {isBlank || (recordedTotal === 0 && !activeQuest) ? (
        <p className="hj-empty">
          The notebook is still blank. Entries appear here as you explore, read inscriptions and recover
          relics.
        </p>
      ) : null}

      {activeQuest && (
        <div className="hj-directive">
          <p className="hj-cat">Current directive</p>
          <p className="hj-directive__t">{activeQuest.title}</p>
          <button type="button" className="hj-link" onClick={() => openMission(activeQuest.id)}>
            Open mission dossier
          </button>
        </div>
      )}

      {latest.length > 0 && (
        <>
          <h3 className="hj-h4">Latest entries</h3>
          <ul className="hj-ev-list dx-latest">
            {latest.map((r) => (
              <li key={r.id} className="hj-ev-row">
                <span className="hj-cat">{r.catalogueId}</span>
                <span className="hj-ev-row__main">
                  <button type="button" className="hj-link" aria-label={`Inspect: ${r.title}`} onClick={() => inspect(r.id)}>
                    {r.title}
                  </button>
                  <span className="hj-ev-row__loc">
                    {CLASS_LABEL[describeDiscovery(r.id)!.cls]}{describeDiscovery(r.id)!.major ? ' · Major discovery' : ''}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      <table className="hj-toc">
        <caption className="hj-sr">Notebook contents and how many records are entered</caption>
        <thead>
          <tr>
            <th scope="col">Section</th>
            <th scope="col">Entered</th>
            <th scope="col"><span className="hj-sr">Coverage</span></th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">
              <button type="button" className="hj-link" onClick={() => goTab('missions')}>
                Missions and history
              </button>
            </th>
            <td>{visibleQuests.length} known · {visibleQuests.filter((q) => q.state === 'completed').length} complete</td>
            <td />
          </tr>
          {counts.map((c) => (
            <tr key={c.category}>
              <th scope="row">
                <button type="button" className="hj-link" onClick={() => goTab(TAB_BY_CATEGORY[c.category])}>
                  {CATEGORY_TITLE[c.category]}
                </button>
              </th>
              <td>
                {c.recorded} of {c.total}
              </td>
              <td>
                <span className="hj-ruler hj-ruler--thin" aria-hidden="true">
                  <span style={{ width: `${c.total ? (c.recorded / c.total) * 100 : 0}%` }} className="hj-ruler__fill" />
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 className="hj-h4">Sites recorded</h3>
      {sites.length === 0 ? (
        <p className="hj-empty">No sites recorded yet.</p>
      ) : (
        <ul className="hj-sites">
          {sites.map((s) => (
            <li key={s.site}>
              <button type="button" className="hj-link" onClick={() => setQuery(s.site)}>
                {s.site}
              </button>
              <span className="hj-count">{s.count}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="hj-foot">{SECTION_NOTE}</p>
    </>
  )

  const renderChronicle = () => (
    <>
      <div className="hj-page-head">
        <h2 className="hj-h2">Chronicle</h2>
        <p className="hj-count-line">Expedition stages and recorded cinematics.</p>
      </div>
      <ol className="hj-chron">
        {STORY_CHAPTERS.map((chap) => {
          const st = story.chapters[chap.id]
          const locked = st === 'locked'
          return (
            <li key={chap.id} className={locked ? 'is-locked' : ''}>
              <p className="hj-cat">
                {chap.numberLabel} · {getChapterStatusLabel(st)}
              </p>
              {locked ? (
                <p className="hj-empty">Not yet recorded.</p>
              ) : (
                <>
                  <h3 className="hj-rec__title">{chap.title}</h3>
                  <p className="hj-dossier__region">{chap.subtitle}</p>
                  <p className="hj-rec__body">{chap.summary}</p>
                  {chap.id === 'final_chapter' && st === 'completed' && <div className="tide-archive">
                    <strong>Campaign complete</strong>
                    <button type="button" className="hj-btn" onClick={() => setArchive('record')}>Replay ending</button>
                    <button type="button" className="hj-btn" onClick={() => setArchive('credits')}>View credits</button>
                  </div>}
                  {onReplayCinematic && chap.id === 'prologue' && (
                    <button
                      type="button"
                      className="hj-btn"
                      onClick={() => {
                        onClose()
                        onReplayCinematic('opening_prologue')
                      }}
                    >
                      Replay opening cinematic
                    </button>
                  )}
                  {onReplayCinematic &&
                    chap.id === 'chapter_1' &&
                    story.viewedCinematics.includes('forest_return_epilogue') && (
                      <button
                        type="button"
                        className="hj-btn"
                        onClick={() => {
                          onClose()
                          onReplayCinematic('forest_return_epilogue')
                        }}
                      >
                        Replay chapter 1 finale
                      </button>
                    )}
                </>
              )}
            </li>
          )
        })}
      </ol>
    </>
  )

  const categoryForView = view === 'search' ? undefined : CATEGORY_BY_TAB[view]

  return (
    <dialog
      ref={dialogRef}
      className="hj-dialog game-modal-overlay"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      aria-label="Expedition Field Journal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="hj-book" ref={bookRef} tabIndex={-1}>
        <header className="hj-top">
          <div className="hj-top__titles">
            <span className="hj-cat">The Hidden Atlas · Field notebook</span>
            <h1 className="hj-h1">Explorer’s Journal</h1>
          </div>
          <label className="hj-search">
            <span className="hj-sr">Search the notebook</span>
            <input
              type="search"
              placeholder="Search records, sites, missions"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setInspectId(null)
              }}
              onKeyDown={(e) => {
                // Chrome consumes Escape inside a search field; handle it explicitly so Escape
                // first clears the query and then closes the journal, as for every other control.
                if (e.key === 'Escape') {
                  e.stopPropagation()
                  e.preventDefault()
                  if (query) setQuery('')
                  else onClose()
                }
              }}
            />
          </label>
          <button type="button" className="hj-close" onClick={onClose} aria-label="Close journal (J or Escape)">
            Close
          </button>
        </header>

        <div className="hj-body">
          <nav className="hj-tabs" aria-label="Notebook sections">
            <div role="tablist" aria-orientation="vertical" className="hj-tablist">
              {TABS.map((t, i) => (
                <button
                  key={t.id}
                  ref={(el) => {
                    tabRefs.current[t.id] = el
                  }}
                  type="button"
                  role="tab"
                  id={`hj-tab-${t.id}`}
                  aria-selected={view === t.id}
                  aria-controls="hj-page"
                  tabIndex={view === t.id || (view === 'search' && t.id === tab) ? 0 : -1}
                  className="hj-tab"
                  onClick={() => goTab(t.id)}
                  onKeyDown={(e) => onTabKey(e, i)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </nav>

          <div
            id="hj-page"
            ref={pageRef}
            className="hj-page"
            role="tabpanel"
            aria-labelledby={view === 'search' ? undefined : `hj-tab-${view}`}
            aria-label={view === 'search' ? 'Search results' : undefined}
          >
            {view === 'search' && renderSearch()}
            {view === 'index' && renderIndex()}
            {view === 'missions' && (
              <MissionsPage
                quests={quests}
                activeQuestId={activeQuestId}
                filter={missionFilter}
                onFilter={setMissionFilter}
                query=""
                selectedId={missionId}
                onSelect={setUserMissionId}
                pane={pane}
                onPane={setPane}
                onTrack={onSelectActiveQuest}
                onReplaySentinel={onReplaySentinel}
                onClose={onClose}
              />
            )}
            {categoryForView && renderRecordPage(categoryForView)}
            {view === 'evidence' && (
              <>
                <div className="hj-page-head">
                  <h2 className="hj-h2">Evidence</h2>
                </div>
                <EvidenceBoard
                  records={records}
                  quests={quests}
                  story={story}
                  onOpenRecord={openRecord}
                  onOpenMission={openMission}
                  pinned={boardPins}
                  onPinned={setBoardPins}
                  view={boardView}
                  onView={setBoardView}
                />
              </>
            )}
            {view === 'chronicle' && renderChronicle()}
            {view === 'fieldnotes' && (
              <FieldNotesPanel
                context={{ story, quests, activeQuestId, investigation }}
                onInspect={inspect}
                log={notesLog}
                onLog={setNotesLog}
              />
            )}
          </div>
        </div>
      </div>
      {archive && <EndingBook start={archive} onClose={() => setArchive(null)} />}
    </dialog>
  )
}
