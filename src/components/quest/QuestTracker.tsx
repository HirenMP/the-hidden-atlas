import { useState } from 'react'
import type { Quest } from '../../game/quests/questTypes'
import './Quest.css'

interface QuestTrackerProps {
  activeQuest: Quest | null
  distanceMeters: number | null
  onOpenJournal: () => void
}

export default function QuestTracker({
  activeQuest,
  distanceMeters,
  onOpenJournal,
}: QuestTrackerProps) {
  const [collapsed, setCollapsed] = useState(true)

  if (!activeQuest) return null

  const isCompleted = activeQuest.state === 'completed'
  const activeObjective =
    activeQuest.objectives.find((o) => !o.isCompleted) || activeQuest.objectives[0]

  return (
    <aside
      className={`quest-tracker-container ${collapsed ? 'quest-tracker-collapsed' : ''}`}
      aria-label="Active Mission Tracker"
    >
      <div
        className="tracker-header"
        onClick={() => setCollapsed((prev) => !prev)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') setCollapsed((prev) => !prev)
        }}
      >
        <div className="tracker-badge-group">
          <span className="tracker-pulse-dot" />
          <span className="tracker-status-label">
            {isCompleted ? '✦ MISSION COMPLETE' : '⚡ CURRENT DIRECTIVE'}
          </span>
        </div>

        <button
          type="button"
          className="tracker-toggle-btn"
          aria-label={collapsed ? 'Expand tracker' : 'Collapse tracker'}
          onClick={(e) => {
            e.stopPropagation()
            setCollapsed((prev) => !prev)
          }}
        >
          {collapsed ? '▼' : '▲'}
        </button>
      </div>

      {!collapsed && (
        <>
          <h2 className="tracker-title" onClick={onOpenJournal} title="Click to view in Field Journal">
            {activeQuest.title}
          </h2>

          {activeObjective && (
            <div className="tracker-objective-box">
              <span className="objective-bullet">▪</span>
              <p className="objective-desc">{activeObjective.description}</p>
            </div>
          )}

          <div className="tracker-meta-row">
            <span>{activeQuest.regionName}</span>

            {distanceMeters !== null && !isCompleted && (
              <span className="tracker-dist-pill">
                💧 {distanceMeters}m to ruin
              </span>
            )}
          </div>
        </>
      )}
    </aside>
  )
}

