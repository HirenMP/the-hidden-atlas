import { useEffect, useState } from 'react'
import type { Quest, QuestState } from '../../game/quests/questTypes'
import './Quest.css'

interface QuestJournalProps {
  isOpen: boolean
  quests: Quest[]
  activeQuestId: string | null
  onClose: () => void
  onSelectActiveQuest: (questId: string) => void
}

type JournalFilter = 'all' | 'active' | 'available' | 'completed'

export default function QuestJournal({
  isOpen,
  quests,
  activeQuestId,
  onClose,
  onSelectActiveQuest,
}: QuestJournalProps) {
  const [filter, setFilter] = useState<JournalFilter>('all')
  const [userSelectedQuestId, setUserSelectedQuestId] = useState<string | null>(null)

  const selectedQuestId = userSelectedQuestId || activeQuestId || quests[0]?.id || ''

  // Hotkey Escape or J to close
  useEffect(() => {
    if (!isOpen) return
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'KeyJ') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [isOpen, onClose])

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
    <div
      className="quest-journal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Expedition Field Journal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="quest-journal-window">
        {/* HEADER */}
        <div className="journal-header">
          <div className="journal-header-titles">
            <span className="journal-eyebrow">FIELD EXPEDITION LOG</span>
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

        {/* TABS */}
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

        {/* BODY SPLIT VIEW */}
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

              <div className="detail-section">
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
              </div>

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

                {selectedQuest.state === 'completed' && (
                  <span style={{ color: '#34d399', fontSize: '0.85rem', fontWeight: 700 }}>
                    ✦ Conduit Restored · Master Aquifer Awakened
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div style={{ padding: '40px', color: '#64748b' }}>Select a mission to inspect details.</div>
          )}
        </div>
      </div>
    </div>
  )
}
