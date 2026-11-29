import { useState } from 'react'
import type { ForestRegion } from '../../game/forestData'
import type { ForestSite } from '../../types/game'
import type { Quest } from '../../game/quests/questTypes'
import QuestTracker from '../quest/QuestTracker'

interface WorldHUDProps {
  currentRegion: ForestRegion | null
  coordinates: string
  xp: number
  level: number
  relicsCount: number
  totalRelics: number
  nearbySite: ForestSite | null
  canInteract: boolean
  isRaining?: boolean
  stamina?: number
  health?: number
  nearestSiteInfo?: {
    name: string
    distMeters: number
    directionDeg: number
  } | null
  activeQuest?: Quest | null
  questDistance?: number | null
  isAudioMuted?: boolean
  onToggleAudio?: () => void
  onToggleWeather?: () => void
  onInspectSite: () => void
  onExitToMenu: () => void
  onOpenMap: () => void
  onOpenJournal?: () => void
  showTouchControls?: boolean
  onToggleTouchControls?: () => void
  onVirtualKeyDown?: (code: string) => void
  onVirtualKeyUp?: (code: string) => void
}

export default function WorldHUD({
  currentRegion,
  coordinates,
  xp,
  level,
  relicsCount,
  totalRelics,
  nearbySite,
  canInteract,
  isRaining = false,
  stamina = 100,
  health = 100,
  nearestSiteInfo = null,
  activeQuest = null,
  questDistance = null,
  isAudioMuted = false,
  onToggleAudio,
  onToggleWeather,
  onInspectSite,
  onExitToMenu,
  onOpenMap,
  onOpenJournal,
  showTouchControls = false,
  onToggleTouchControls,
  onVirtualKeyDown,
  onVirtualKeyUp,
}: WorldHUDProps) {
  const [isTelemetryCollapsed, setIsTelemetryCollapsed] = useState(false)

  return (
    <div className="world-hud-container" aria-label="Tideline Forest Exploration HUD">
      {/* TOP TACTICAL NAVIGATION BAR */}
      <header className="world-top-bar">
        {/* FOREST REGION TELEMETRY */}
        <div className={`hud-location-block forest-hud-block ${isTelemetryCollapsed ? 'hud-block-collapsed' : ''}`}>
          <div className="hud-brand">
            <span className="brand-dot">🌲</span>
            <span className="brand-text">TIDELINE // {currentRegion ? currentRegion.name : 'THE FORGOTTEN FOREST'}</span>
            <button
              type="button"
              className="hud-collapse-btn"
              onClick={() => setIsTelemetryCollapsed((prev) => !prev)}
              title={isTelemetryCollapsed ? 'Expand Region & Quest HUD' : 'Collapse HUD for full view'}
              aria-label={isTelemetryCollapsed ? 'Expand HUD' : 'Collapse HUD'}
            >
              {isTelemetryCollapsed ? '▼' : '▲'}
            </button>
          </div>

          {!isTelemetryCollapsed && (
            <>
              <div className="hud-current-zone">
                <h1 className="zone-name">
                  {currentRegion ? currentRegion.name : 'The Primeval Canopy'}
                </h1>
                {currentRegion && (
                  <span className="zone-ancient-title">{currentRegion.ancientTitle}</span>
                )}
              </div>

              <div className="hud-gps-tag">
                <span className="gps-dot forest-dot" />
                <span className="gps-readout">{coordinates}</span>
                {currentRegion && (
                  <span className="zone-tagline">· {currentRegion.description}</span>
                )}
              </div>

              {/* VITALITY BARS: HEALTH & STAMINA */}
              <div className="vitality-container">
                <div className="vital-bar-wrap" title={`Health: ${health}%`}>
                  <span className="vital-label">VIT</span>
                  <div className="vital-track">
                    <div
                      className="vital-fill vital-health"
                      style={{ width: `${Math.min(100, Math.max(0, health))}%` }}
                    />
                  </div>
                </div>

                <div className="vital-bar-wrap" title={`Stamina: ${stamina}%`}>
                  <span className="vital-label">STA</span>
                  <div className="vital-track">
                    <div
                      className="vital-fill vital-stamina"
                      style={{ width: `${Math.min(100, Math.max(0, stamina))}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* ACTIVE DIRECTIVE / QUEST TRACKER */}
              {activeQuest && (
                <QuestTracker
                  activeQuest={activeQuest}
                  distanceMeters={questDistance}
                  onOpenJournal={onOpenJournal ?? (() => {})}
                />
              )}
            </>
          )}
        </div>

        {/* CENTER COMPASS GUIDANCE PILL */}
        {nearestSiteInfo && (
          <div className="hud-compass-pill forest-compass" title="Heading to nearest ancient hydraulic ruin">
            <span className="compass-icon">💧</span>
            <span className="compass-name">{nearestSiteInfo.name}</span>
            <span className="compass-dist">{nearestSiteInfo.distMeters}m</span>
            <span
              className="compass-arrow"
              style={{
                transform: `rotate(${nearestSiteInfo.directionDeg}deg)`,
                display: 'inline-block',
              }}
            >
              ↑
            </span>
          </div>
        )}

        {/* EXPEDITION STATS & ACTION DOCK */}
        <div className="hud-right-panel">
          {/* MINI-RADAR SWEEP */}
          <div className="hud-mini-radar forest-radar" title="Ancient Hydraulic Anomaly Sonar">
            <div className="radar-sweep" />
            <div className="radar-crosshair-h" />
            <div className="radar-crosshair-v" />
            <div className="radar-center-blip" />
            {nearbySite && (
              <div
                className={`radar-site-blip ${
                  canInteract ? 'blip-active' : 'blip-detecting'
                }`}
              />
            )}
          </div>

          <div className="hud-stats-card forest-stats">
            <div className="stat-item">
              <span className="stat-label">EXPLORER</span>
              <strong className="stat-value">RANK {level}</strong>
            </div>

            <div className="stat-separator" />

            <div className="stat-item">
              <span className="stat-label">EXP</span>
              <strong className="stat-value">{xp} XP</strong>
            </div>

            <div className="stat-separator" />

            <div className="stat-item">
              <span className="stat-label">AQUIFERS</span>
              <strong className="stat-value">
                {relicsCount}/{totalRelics}
              </strong>
            </div>
          </div>

          <div className="hud-action-buttons">
            {/* Weather Toggle */}
            {onToggleWeather && (
              <button
                type="button"
                className={`hud-button hud-btn-weather ${isRaining ? 'weather-active' : ''}`}
                onClick={onToggleWeather}
                title="Toggle Forest Rain / Mist [R]"
              >
                {isRaining ? '🌧️ Rain' : '⛅ Mist'}
              </button>
            )}

            {/* Audio Toggle */}
            {onToggleAudio && (
              <button
                type="button"
                className="hud-button hud-btn-audio"
                onClick={onToggleAudio}
                title={isAudioMuted ? 'Unmute Audio' : 'Mute Audio'}
              >
                {isAudioMuted ? '🔇' : '🌿'}
              </button>
            )}

            {/* Mobile Touch Controls Toggle */}
            {onToggleTouchControls && (
              <button
                type="button"
                className={`hud-button ${showTouchControls ? 'hud-btn-active' : ''}`}
                onClick={onToggleTouchControls}
                title="Toggle Virtual Touch Controls"
              >
                🎮
              </button>
            )}

            {/* Field Journal Toggle */}
            {onOpenJournal && (
              <button
                type="button"
                className="hud-button hud-btn-journal"
                onClick={onOpenJournal}
                title="Open Explorer Field Journal [J]"
              >
                📖 Journal [J]
              </button>
            )}

            <button
              type="button"
              className="hud-button hud-btn-map"
              onClick={onOpenMap}
              title="Open Forest Expedition Map [M]"
            >
              🗺️ Map [M]
            </button>
            <button
              type="button"
              className="hud-button hud-btn-menu"
              onClick={onExitToMenu}
              title="Return to Expedition Sanctum"
            >
              Sanctum
            </button>
          </div>
        </div>
      </header>

      {/* PROXIMITY DISCOVERY BANNER */}
      {nearbySite && (
        <div
          className={`proximity-prompt-banner forest-prompt ${
            canInteract ? 'prompt-active' : 'prompt-detecting'
          }`}
          role="status"
          aria-live="polite"
        >
          <div className="prompt-glow-pulse glow-cyan" />
          <div className="prompt-content">
            <span className="prompt-glyph">{canInteract ? '💧' : '✨'}</span>
            <div className="prompt-text-group">
              <p className="prompt-status-line">
                {canInteract
                  ? 'ANCIENT HYDRAULIC RUIN LOCATED'
                  : 'ENERGY SIGNATURE RESONATING'}
              </p>
              <h3 className="prompt-site-name">{nearbySite.name}</h3>
              <p className="prompt-landmark-hint">
                {nearbySite.regionName} · {nearbySite.coordinates}
              </p>
            </div>

            {canInteract && (
              <button
                type="button"
                className="prompt-inspect-btn forest-inspect-btn"
                onClick={onInspectSite}
              >
                <span>[E] INVESTIGATE RUIN</span>
                <span className="button-arrow">→</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* VIRTUAL TOUCH CONTROLS (MOBILE / TRACKPAD) */}
      {showTouchControls && onVirtualKeyDown && onVirtualKeyUp && (
        <div className="virtual-controls-layer">
          <div className="virtual-dpad">
            <button
              type="button"
              className="dpad-btn dpad-up"
              onPointerDown={() => onVirtualKeyDown('KeyW')}
              onPointerUp={() => onVirtualKeyUp('KeyW')}
            >
              ▲
            </button>
            <div className="dpad-mid">
              <button
                type="button"
                className="dpad-btn dpad-left"
                onPointerDown={() => onVirtualKeyDown('KeyA')}
                onPointerUp={() => onVirtualKeyUp('KeyA')}
              >
                ◀
              </button>
              <div className="dpad-center" />
              <button
                type="button"
                className="dpad-btn dpad-right"
                onPointerDown={() => onVirtualKeyDown('KeyD')}
                onPointerUp={() => onVirtualKeyUp('KeyD')}
              >
                ▶
              </button>
            </div>
            <button
              type="button"
              className="dpad-btn dpad-down"
              onPointerDown={() => onVirtualKeyDown('KeyS')}
              onPointerUp={() => onVirtualKeyUp('KeyS')}
            >
              ▼
            </button>
          </div>

          <div className="virtual-actions">
            <button
              type="button"
              className="action-circle-btn btn-sprint"
              onPointerDown={() => onVirtualKeyDown('ShiftLeft')}
              onPointerUp={() => onVirtualKeyUp('ShiftLeft')}
            >
              🏃 Sprint
            </button>
            <button
              type="button"
              className="action-circle-btn btn-jump"
              onPointerDown={() => onVirtualKeyDown('Space')}
              onPointerUp={() => onVirtualKeyUp('Space')}
            >
              ▲ Jump
            </button>
            <button
              type="button"
              className="action-circle-btn btn-action-e"
              onPointerDown={() => onVirtualKeyDown('KeyE')}
              onPointerUp={() => onVirtualKeyUp('KeyE')}
            >
              💧 Act [E]
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM TACTICAL CONTROLS BAR */}
      <footer className="world-bottom-bar">
        <div className="controls-hint-pill forest-hint-pill">
          <span className="key-cap">W</span>
          <span className="key-cap">A</span>
          <span className="key-cap">S</span>
          <span className="key-cap">D</span>
          <span className="hint-label">Move</span>

          <span className="hint-pipe">|</span>

          <span className="key-cap">SHIFT</span>
          <span className="hint-label">Sprint</span>

          <span className="hint-pipe">|</span>

          <span className="key-cap">E</span>
          <span className="hint-label">Investigate Ruin</span>

          <span className="hint-pipe">|</span>

          <span className="key-cap">J</span>
          <span className="hint-label">Field Journal</span>

          <span className="hint-pipe">|</span>

          <span className="key-cap">M</span>
          <span className="hint-label">Forest Map</span>

          <span className="hint-pipe">|</span>

          <span className="key-cap">R</span>
          <span className="hint-label">Weather</span>
        </div>
      </footer>
    </div>
  )
}
