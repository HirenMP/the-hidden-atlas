import { useGameDialog } from '../useGameDialog'
import type { ForestSite } from '../../types/game'
import './discovery-atlas.css'

interface MissionDossierDrawerProps {
  site: ForestSite | null
  isOpen: boolean
  lockedReason?: string | null
  onClose: () => void
  onAcceptMission: (site: ForestSite) => void
}

export default function MissionDossierDrawer({
  site,
  isOpen,
  lockedReason = null,
  onClose,
  onAcceptMission,
}: MissionDossierDrawerProps) {
  const dialogRef = useGameDialog(isOpen && site !== null)

  if (!isOpen || !site) return null

  const isRestored = site.status === 'restored'
  const coords = site.coordinates
  const region = site.regionName

  return (
    <dialog
      ref={dialogRef}
      className="mission-dossier-overlay"
      aria-label={`Mission Dossier: ${site.name}`}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="mission-dossier-drawer">
        {/* DRAWER HEADER */}
        <div className="dossier-header">
          <div className="dossier-badges">
            <span className="gps-badge">
              {coords}
            </span>
            <span
              className={`status-badge ${
                isRestored ? 'status-restored' : 'status-unawakened'
              }`}
            >
              {isRestored ? 'Status: flow restored' : 'Status: dormant'}
            </span>
          </div>

          <button
            type="button"
            className="dossier-close-btn"
            onClick={onClose}
            aria-label="Close dossier"
          >
            Close
          </button>
        </div>

        <div className="dossier-body" tabIndex={0} aria-label="Expedition details">
          <div className="dossier-identity">
            <p className="eyebrow-accent">{region}</p>
            <h2 className="dossier-title">{site.name}</h2>
            <p className="dossier-subtitle">{site.title}</p>
            <span className="dossier-stamp">Fiction · project canon</span>
          </div>

          {/* LORE & ARCHAEOLOGICAL DOSSIER */}
          <div className="dossier-section">
            <h3>Expedition Intelligence</h3>
            <p className="dossier-lore">{site.lore}</p>
          </div>

          {/* MISSION OBJECTIVE */}
          <div className="dossier-section dossier-objective-box">
            <span className="objective-label">HYDRAULIC EXPEDITION OBJECTIVE</span>
            <p className="objective-text">{site.objective}</p>
          </div>

          {/* REWARDS */}
          <div className="dossier-section dossier-rewards">
            <h3>Rewards on completion</h3>
            <div className="rewards-grid">
              <div className="reward-card xp-reward">
                <span className="reward-icon" aria-hidden="true">XP</span>
                <div>
                  <strong>+{site.rewards.xp} EXP</strong>
                  <p>Wilderness Mastery</p>
                </div>
              </div>

              <div className="reward-card relic-reward">
                <span className="reward-icon" aria-hidden="true">Relic</span>
                <div>
                  <strong>{site.rewards.relicName}</strong>
                  <p>{site.rewards.relicDescription}</p>
                </div>
              </div>
            </div>
          </div>

          {/* LOCKED ACCESS WARNING */}
          {lockedReason && (
            <div className="dossier-section dossier-locked-box" role="alert">
              <span className="objective-label">HYDROSTATIC SEAL ACTIVE</span>
              <p className="objective-text">{lockedReason}</p>
            </div>
          )}

          <p className="dossier-footer-note">
            *Restoring the water flow harmonizes the forgotten forest ecosystem.
          </p>
        </div>

        {/* ACTION BUTTONS */}
        <div className="dossier-actions">
          {lockedReason ? (
            <button
              type="button"
              className="dossier-btn dossier-btn-accept"
              disabled
              style={{ opacity: 0.55, cursor: 'not-allowed' }}
            >
              <span>EXPEDITION LOCKED</span>
            </button>
          ) : !isRestored ? (
            <button
              type="button"
              className="dossier-btn dossier-btn-accept"
              onClick={() => onAcceptMission(site)}
            >
              <span>DESCEND & ALIGN CONDUITS</span>
              <span className="btn-arrow">→</span>
            </button>
          ) : (
            <button
              type="button"
              className="dossier-btn dossier-btn-replay"
              onClick={() => onAcceptMission(site)}
            >
              <span>RE-EXAMINE CONDUIT MATRIX</span>
              <span className="btn-arrow">↺</span>
            </button>
          )}

          <button
            type="button"
            className="dossier-btn dossier-btn-close"
            onClick={onClose}
          >
            Postpone Expedition
          </button>
        </div>
      </div>
    </dialog>
  )
}
