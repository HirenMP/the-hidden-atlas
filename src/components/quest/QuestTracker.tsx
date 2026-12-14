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
      >
        <div className="tracker-badge-group">
          <span className="tracker-pulse-dot" />
          <span className="tracker-status-label">
            {isCompleted ? 'Mission complete' : 'Current directive'}
          </span>
        </div>

        <button
          type="button"
          className="tracker-toggle-btn"
          aria-label={collapsed ? 'Expand tracker' : 'Collapse tracker'}
          aria-expanded={!collapsed}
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
          <h2 className="tracker-title">
            <button type="button" className="tracker-title-btn" onClick={onOpenJournal} title="Open in Field Journal">
              {activeQuest.title}
            </button>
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
                {distanceMeters} m to ruin
              </span>
            )}
          </div>
        </>
      )}
    </aside>
  )
}

