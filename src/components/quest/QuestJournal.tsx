import { EndingBook } from '../../game/ending/EndingBook'
import { FINAL_QUEST } from '../../game/ending/ending'
import { useGameDialog } from '../useGameDialog'
import { useEffect, useState } from 'react'
import { SurveyChartImage } from '../../game/observatory/SilentMeridianPanel'
import { isSurveyAvailable, SURVEY_CHART_ID } from '../../game/observatory/silentMeridian'
import type { Quest, QuestState } from '../../game/quests/questTypes'
import {
  CODEX_ENTRIES,
  RELIC_MEMORIES,
  STORY_CHAPTERS,
} from '../../game/story/storyData'
import {
  createInitialStoryState,
  getChapterStatusLabel,
} from '../../game/story/storyManager'
import type {
  CinematicId,
  CodexCategory,
  StoryProgressState,
} from '../../game/story/storyTypes'
import { CHAPTER5_LEAD, THRESHOLD_QUEST_ID } from '../../game/threshold/thresholdProgress'
import { FINAL_LEAD, SANCTUARY_QUEST } from '../../game/sanctuary/sanctuaryProgress'
import './Quest.css'

interface QuestJournalProps {
  isOpen: boolean
  quests: Quest[]
  activeQuestId: string | null
  storyState?: StoryProgressState
  onClose: () => void
  onSelectActiveQuest: (questId: string) => void
  onReplaySentinel?: () => void
  onReplayCinematic?: (cinematicId: CinematicId) => void
}

type JournalSection =
  | 'quests'
  | 'story'
  | 'discovery'
  | 'inscription'
  | 'relic'
  | 'history'

type JournalFilter = 'all' | 'active' | 'available' | 'completed'

export default function QuestJournal({
  isOpen,
  quests,
  activeQuestId,
  storyState,
  onClose,
  onSelectActiveQuest,
  onReplayCinematic,
  onReplaySentinel,
}: QuestJournalProps) {
  const [archive, setArchive] = useState<'record' | 'credits' | null>(null)
  const [section, setSection] = useState<JournalSection>('quests')
  const [filter, setFilter] = useState<JournalFilter>('all')
  const [userSelectedQuestId, setUserSelectedQuestId] = useState<string | null>(null)

  const resolvedStory = storyState ?? createInitialStoryState()
  const selectedQuestId = userSelectedQuestId || activeQuestId || quests[0]?.id || ''

  // Hotkey Escape or J to close
  const dialogRef = useGameDialog(isOpen)

  useEffect(() => {
    if (!isOpen || archive) return
    const handleKey = (e: KeyboardEvent) => {
      if (!e.repeat && e.code === 'KeyJ') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose, archive])

  if (!isOpen) return null

  // Filter quests
  const filteredQuests = quests.filter((q) => {
    if (filter === 'all') return true
    if (filter === 'active') return q.state === 'active'
    if (filter === 'completed') return q.state === 'completed'
    if (filter === 'available') return q.state === 'available' || q.state === 'discovered'
    return true
  })

  const selectedQuest = quests.find((q) => q.id === selectedQuestId) || filteredQuests[0] || quests[0]

  const getStateBadgeClass = (state: QuestState) => {
    switch (state) {
      case 'active':
        return 'state-active'
      case 'completed':
        return 'state-completed'
      case 'discovered':
      case 'available':
        return 'state-discovered'
      default:
        return 'state-locked'
    }
  }

  const getStateLabel = (state: QuestState) => {
    switch (state) {
      case 'active':
        return '⚡ ACTIVE'
      case 'completed':
        return '✦ COMPLETED'
      case 'discovered':
        return '🧭 DISCOVERED'
      case 'available':
        return '🔓 AVAILABLE'
      default:
        return '🔒 LOCKED'
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="quest-journal-overlay game-modal-overlay"
      onCancel={(event) => { event.preventDefault(); onClose() }}
      aria-label="Expedition Field Journal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="quest-journal-window">
        {/* HEADER */}
        <div className="journal-header">
          <div className="journal-header-titles">
            <span className="journal-eyebrow">TIDELINE — FIELD EXPEDITION LOG</span>
            <h2 className="journal-title">Explorer’s Ancient Journal</h2>
          </div>

          <button
            type="button"
            className="journal-close-btn"
            onClick={onClose}
            aria-label="Close journal"
            title="Close [J / ESC]"
          >
            ✕
          </button>
        </div>

        {/* PRIMARY CODEX & JOURNAL SECTIONS */}
        <div className="journal-sections-bar" role="tablist" aria-label="Journal Sections">
          {(
            [
              { id: 'quests', label: 'Quests' },
              { id: 'story', label: 'Story' },
              { id: 'discovery', label: 'Discoveries' },
              { id: 'inscription', label: 'Inscriptions' },
              { id: 'relic', label: 'Relics' },
              { id: 'history', label: 'Civilization History' },
            ] as { id: JournalSection; label: string }[]
          ).map((sec) => (
            <button
              key={sec.id}
              type="button"
              role="tab"
              aria-selected={section === sec.id}
              className={`journal-section-pill ${
                section === sec.id ? 'journal-section-active' : ''
              }`}
              onClick={() => setSection(sec.id)}
            >
              {sec.label}
            </button>
          ))}
        </div>

        {/* QUEST FILTER TABS (shown in Quests section) */}
        {section === 'quests' && (
          <div className="journal-tabs-bar">
            <button
              type="button"
              className={`journal-tab-btn ${filter === 'all' ? 'journal-tab-active' : ''}`}
              onClick={() => setFilter('all')}
            >
              All Missions ({quests.length})
            </button>
            <button
              type="button"
              className={`journal-tab-btn ${filter === 'active' ? 'journal-tab-active' : ''}`}
              onClick={() => setFilter('active')}
            >
              Active ({quests.filter((q) => q.state === 'active').length})
            </button>
            <button
              type="button"
              className={`journal-tab-btn ${filter === 'available' ? 'journal-tab-active' : ''}`}
              onClick={() => setFilter('available')}
            >
              Available ({quests.filter((q) => q.state === 'available' || q.state === 'discovered').length})
            </button>
            <button
              type="button"
              className={`journal-tab-btn ${filter === 'completed' ? 'journal-tab-active' : ''}`}
              onClick={() => setFilter('completed')}
            >
              Completed ({quests.filter((q) => q.state === 'completed').length})
            </button>
          </div>
        )}

        {/* STORY CHAPTERS & CINEMATIC REPLAY */}
        {section === 'story' && (
          <div className="journal-codex-scroll">
            <div className="codex-grid">
              {STORY_CHAPTERS.map((chap) => {
                const st = resolvedStory.chapters[chap.id]
                const isLocked = st === 'locked'
                return (
                  <article
                    key={chap.id}
                    className={`codex-parchment-card ${isLocked ? 'codex-card-locked' : ''}`}
                  >
                    <div className="codex-card-top">
                      <span className="codex-eyebrow">{chap.numberLabel}</span>
                      <span className={`quest-state-indicator state-${st === 'completed' ? 'completed' : st === 'in_progress' || st === 'started' ? 'active' : st === 'available' ? 'discovered' : 'locked'}`}>
                        {getChapterStatusLabel(st)}
                      </span>
                    </div>
                    <h3>{isLocked ? 'Locked Chapter' : chap.title}</h3>
                    <p className="codex-sub">{isLocked ? 'Continue your expedition to unlock.' : chap.subtitle}</p>
                    {!isLocked && <p className="codex-desc">{chap.summary}</p>}
                    {chap.id === 'final_chapter' && st === 'completed' && <div className="tide-archive">
                      <strong>Campaign complete</strong>
                      <button onClick={() => setArchive('record')}>Replay ending</button>
                      <button onClick={() => setArchive('credits')}>View credits</button>
                    </div>}
                    {!isLocked && onReplayCinematic && chap.id === 'prologue' && (
                      <button
                        type="button"
                        className="codex-replay-btn"
                        onClick={() => {
                          onClose()
                          onReplayCinematic('opening_prologue')
                        }}
                      >
                        ▶ Replay Opening Cinematic
                      </button>
                    )}
                    {!isLocked && onReplayCinematic && chap.id === 'chapter_1' && resolvedStory.viewedCinematics.includes('forest_return_epilogue') && (
                      <button
                        type="button"
                        className="codex-replay-btn"
                        onClick={() => {
                          onClose()
                          onReplayCinematic('forest_return_epilogue')
                        }}
                      >
                        ▶ Replay Chapter 1 Finale
                      </button>
                    )}
                  </article>
                )
              })}
            </div>
          </div>
        )}

        {/* ARCHAEOLOGICAL CODEX SECTIONS (Discoveries / Inscriptions / Relics / History) */}
        {section !== 'quests' && section !== 'story' && (
          <div className="journal-codex-scroll">
            <div className="codex-grid">
              {CODEX_ENTRIES.filter((e) => e.category === (section as CodexCategory)).map((entry) => {
                const unlocked = resolvedStory.unlockedCodexIds.includes(entry.id)
                const isSurveyChart = entry.id === SURVEY_CHART_ID
                if (isSurveyChart && !unlocked) return null
                const linkedMemory =
                  section === 'relic'
                    ? RELIC_MEMORIES.find((m) => m.relicName === entry.title)
                    : undefined
                const memoryUnlocked =
                  linkedMemory && resolvedStory.unlockedMemories.includes(linkedMemory.id)

                if (!unlocked) {
                  return (
                    <article key={entry.id} className="codex-parchment-card codex-card-locked">
                      <div className="codex-card-top">
                        <span className="codex-eyebrow">UNKNOWN RECORD</span>
                        <span className="quest-state-indicator state-locked">🔒 UNDISCOVERED</span>
                      </div>
                      <h3>Uncharted Aqualith Entry</h3>
                      <p className="codex-desc">
                        Explore ancient ruins, inspect stelae, and restore hydraulic conduits to uncover this record.
                      </p>
                    </article>
                  )
                }

                return (
                  <article key={entry.id} className="codex-parchment-card">
                    <div className="codex-card-top">
                      <span className="codex-eyebrow">
                        {entry.symbol ? `${entry.symbol} ` : ''}
                        {entry.location}
                      </span>
                      <span className="quest-state-indicator state-completed">✦ RECORDED</span>
                    </div>
                    <h3>{entry.id === 'history_great_silence' && resolvedStory.chapters.final_chapter === 'completed'
                      ? 'The Great Silence · Earlier fragment' : entry.title}</h3>
                    {isSurveyChart && <SurveyChartImage />}
                    <p className="codex-desc">{entry.description}</p>
                    <div className="codex-significance">
                      <strong>HISTORICAL SIGNIFICANCE</strong>
                      <p>{entry.historicalSignificance}</p>
                    </div>
                    {entry.id === 'codex_celestial_observatory' && isSurveyAvailable(resolvedStory) &&
                      !resolvedStory.unlockedCodexIds.includes(SURVEY_CHART_ID) && (
                      <p className="codex-desc">A survey instrument on the terrace bears the same mark on two rings.</p>
                    )}
                    {memoryUnlocked && linkedMemory && (
                      <div className="codex-memory-box">
                        <strong>{linkedMemory.symbol} RELIC MEMORY: {linkedMemory.title}</strong>
                        <p>{linkedMemory.clue}</p>
                        {onReplayCinematic && (
                          <button
                            type="button"
                            className="codex-replay-btn"
                            onClick={() => {
                              onClose()
                              onReplayCinematic(linkedMemory.cinematicId)
                            }}
                          >
                            ▶ Replay Relic Memory
                          </button>
                        )}
                      </div>
                    )}
                  </article>
                )
              })}
            </div>
          </div>
        )}

        {/* BODY SPLIT VIEW (Quests Section) */}
        {section === 'quests' && (
        <div className="journal-body-split">
          {/* LEFT: QUEST LIST */}
          <div className="journal-quest-list" role="tablist">
            {filteredQuests.map((quest) => {
              const isSelected = selectedQuest?.id === quest.id
              const isCurrentActive = activeQuestId === quest.id

              return (
                <button
                  key={quest.id}
                  type="button"
                  className={`journal-quest-item ${
                    isSelected ? 'journal-quest-item-selected' : ''
                  }`}
                  onClick={() => setUserSelectedQuestId(quest.id)}
                  role="tab"
                  aria-selected={isSelected}
                >
                  <div className="quest-item-header">
                    <span className="quest-category-badge">{quest.category}</span>
                    <span className={`quest-state-indicator ${getStateBadgeClass(quest.state)}`}>
                      {isCurrentActive ? '⚡ ACTIVE' : getStateLabel(quest.state)}
                    </span>
                  </div>

                  <h3 className="quest-item-title">{quest.title}</h3>
                  <span className="quest-item-region">{quest.regionName}</span>
                </button>
              )
            })}

            {filteredQuests.length === 0 && (
              <p style={{ color: '#64748b', fontSize: '0.85rem', textAlign: 'center', margin: '30px 0' }}>
                No missions found in this category.
              </p>
            )}
          </div>

          {/* RIGHT: DETAILED DOSSIER */}
          {selectedQuest ? (
            <div className="journal-quest-detail">
              <div className="detail-badge-row">
                <span className="quest-category-badge">{selectedQuest.category}</span>
                <span
                  className={`detail-difficulty-badge difficulty-${selectedQuest.difficulty.toLowerCase()}`}
                >
                  {selectedQuest.difficulty} Tier
                </span>
                <span className={`quest-state-indicator ${getStateBadgeClass(selectedQuest.state)}`}>
                  {getStateLabel(selectedQuest.state)}
                </span>
              </div>

              <div>
                <h3 className="detail-title">{selectedQuest.title}</h3>
                <span style={{ color: '#34d399', fontSize: '0.82rem', fontFamily: 'JetBrains Mono, monospace' }}>
                  {selectedQuest.regionName}
                </span>
              </div>

              <div className="detail-section">
                <h4>Archaeological Lore</h4>
                <p className="detail-lore">{selectedQuest.lore}</p>
              </div>

              <div className="detail-section">
                <h4>Expedition Objectives</h4>
                <div className="detail-objectives-list">
                  {selectedQuest.objectives.map((obj) => (
                    <div key={obj.id} className="detail-objective-row">
                      <div className={`obj-checkbox ${obj.isCompleted ? 'obj-done' : 'obj-pending'}`}>
                        {obj.isCompleted ? '✓' : ''}
                      </div>
                      <span
                        style={{
                          fontSize: '0.84rem',
                          color: obj.isCompleted ? '#94a3b8' : '#e2e8f0',
                          textDecoration: obj.isCompleted ? 'line-through' : 'none',
                        }}
                      >
                        {obj.description}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {selectedQuest.rewards ? <div className="detail-section">
                <h4>Discovery Rewards</h4>
                <div className="detail-rewards-grid">
                  <div className="detail-reward-card">
                    <span style={{ fontSize: '1.4rem' }}>⚡</span>
                    <div>
                      <strong>+{selectedQuest.rewards.xp} XP</strong>
                      <span>Wilderness Mastery</span>
                    </div>
                  </div>

                  <div className="detail-reward-card">
                    <span style={{ fontSize: '1.4rem' }}>💎</span>
                    <div>
                      <strong>{selectedQuest.rewards.relicName}</strong>
                      <span>{selectedQuest.rewards.relicDescription}</span>
                    </div>
                  </div>
                </div>
              </div> : <p>The crossing record and the restored watershed are the legacy of this expedition.</p>}

              {/* ACTION: TRACK QUEST */}
              <div className="journal-actions-row">
                {selectedQuest.state !== 'completed' && (
                  <button
                    type="button"
                    className={`btn-track-quest ${
                      activeQuestId === selectedQuest.id ? 'btn-tracking-active' : ''
                    }`}
                    onClick={() => onSelectActiveQuest(selectedQuest.id)}
                    disabled={activeQuestId === selectedQuest.id}
                  >
                    {activeQuestId === selectedQuest.id
                      ? '⚡ Current Active Directive'
                      : 'Track This Mission →'}
                  </button>
                )}

                {selectedQuest.id === THRESHOLD_QUEST_ID && selectedQuest.state === 'completed' && onReplaySentinel && (
                  <button type="button" className="btn-track-quest" onClick={() => { onClose(); onReplaySentinel() }}>
                    Replay Sentinel Bypass
                  </button>
                )}
                {selectedQuest.state === 'completed' && (
                  <span style={{ color: '#34d399', fontSize: '0.85rem', fontWeight: 700 }}>
                    {selectedQuest.id === FINAL_QUEST ? 'Forest Basin Campaign complete' : selectedQuest.id === THRESHOLD_QUEST_ID ? CHAPTER5_LEAD : selectedQuest.id === SANCTUARY_QUEST ? FINAL_LEAD : '✦ Conduit Restored · Master Aquifer Awakened'}
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div style={{ padding: '40px', color: '#64748b' }}>Select a mission to inspect details.</div>
          )}
        </div>
        )}
      </div>
      {archive && <EndingBook start={archive} onClose={() => setArchive(null)} />}
    </dialog>
  )
}
