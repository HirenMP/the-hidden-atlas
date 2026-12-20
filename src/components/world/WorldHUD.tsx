import { memo, useEffect, useState } from 'react'
import type { PointerEvent } from 'react'
import type { ForestSite } from '../../types/game'
import type { Quest } from '../../game/quests/questTypes'
import QuestTracker from '../quest/QuestTracker'
import HudIcon from './HudIcon'
import './hud-atlas.css'
import './discovery-atlas.css'

interface WorldHUDProps {
  currentRegion: {
    name: string
    description: string
    ancientTitle?: string
    subtitle?: string
  } | null
  coordinates: string
  xp: number
  level: number
  relicsCount: number
  totalRelics: number
  expeditionPrompt?: { name: string; action: string }
  expeditionObjective?: string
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
  minimal3D?: boolean
  onToggleAudio?: () => void
  onToggleWeather?: () => void
  onInspectSite: () => void
  /** Kept for callers; the always-visible Pause control now covers this (it only ever opened Pause). */
  onExitToMenu?: () => void
  onOpenMap: () => void
  onOpenJournal?: () => void
  onOpenSettings?: () => void
  qualityLabel?: string
  rendererNotice?: string
  onSwitchTo3D?: () => void
  showTouchControls?: boolean
  onToggleTouchControls?: () => void
  onVirtualKeyDown?: (code: string) => void
  onVirtualKeyUp?: (code: string) => void
  onJoystickMove?: (x: number, y: number) => void
}

const WorldHUD = memo(function WorldHUD({
  currentRegion,
  coordinates,
  xp,
  level,
  relicsCount,
  totalRelics,
  nearbySite,
  expeditionPrompt,
  expeditionObjective,
  canInteract,
  isRaining = false,
  stamina = 100,
  health = 100,
  nearestSiteInfo = null,
  activeQuest = null,
  questDistance = null,
  isAudioMuted = false,
  minimal3D = false,
  onToggleAudio,
  onToggleWeather,
  onInspectSite,
  onOpenMap,
  onOpenJournal,
  onOpenSettings,
  qualityLabel,
  rendererNotice,
  onSwitchTo3D,
  showTouchControls = false,
  onToggleTouchControls,
  onVirtualKeyDown,
  onVirtualKeyUp,
  onJoystickMove,
}: WorldHUDProps) {
  const [isDetailsOpen, setIsDetailsOpen] = useState(() => (
    !minimal3D && !window.matchMedia('(max-width: 600px), (max-height: 540px)').matches
  ))
  const [showControlsHint, setShowControlsHint] = useState(true)
  const [isKitOpen, setIsKitOpen] = useState(false)
  const [stickOffset, setStickOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 })

  // Auto-hide bottom controls hint bar after initial 8s onboarding in 3D mode
  useEffect(() => {
    if (!minimal3D) return
    const timer = setTimeout(() => {
      setShowControlsHint(false)
    }, 8000)
    return () => clearTimeout(timer)
  }, [minimal3D])

  const activeObjectiveLine = expeditionObjective ?? (activeQuest
    ? activeQuest.objectives.find((o) => !o.isCompleted)?.description ?? activeQuest.title
    : 'Explore the Forgotten Forest')

  const holdControl = (event: PointerEvent<HTMLButtonElement>, code: string) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    onVirtualKeyDown?.(code)
  }

  return (
    <div className="world-hud-container" aria-label="Tideline Forest Exploration HUD">
      {/* TOP MINIMALIST NAVIGATION BAR */}
      <header className="world-top-bar">
        {/* TOP-LEFT COMPACT VITALS, OBJECTIVE & COLLAPSIBLE DETAILS */}
        <div className={`hud-location-block forest-hud-block ${!isDetailsOpen ? 'hud-block-compact' : ''}`}>
          <div className="hud-brand">
            <HudIcon name="contour" className="brand-dot" />
            <span className="brand-text">
              {currentRegion ? currentRegion.name : 'THE FORGOTTEN FOREST'}
            </span>
            <button
              type="button"
              className="hud-collapse-btn"
              onClick={() => setIsDetailsOpen((prev) => !prev)}
              title={isDetailsOpen ? 'Collapse Rank, XP & Region Lore' : 'Expand Rank, XP & Region Lore'}
              aria-label={isDetailsOpen ? 'Collapse HUD Details' : 'Expand HUD Details'}
            >
              {isDetailsOpen ? '▲' : '▼'}
            </button>
          </div>

          {/* Always-visible slim VIT & STA bars + compact active objective */}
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

          <div className="hud-compact-objective">
            <span className="gps-dot forest-dot" />
            <span className="compact-obj-text" title={activeObjectiveLine}>
              {activeObjectiveLine}
            </span>
            <span className="gps-readout compact-coords">{coordinates}</span>
          </div>

          {rendererNotice && <p className="renderer-notice" role="status">{rendererNotice}</p>}

          {/* Collapsible secondary Rank / XP / Aquifers / Region description */}
          {isDetailsOpen && (
            <div className="hud-collapsible-details">
              {currentRegion && (
                <div className="hud-region-meta">
                  <span className="zone-ancient-title">
                    {currentRegion.ancientTitle ?? currentRegion.subtitle}
                  </span>
                  <span className="zone-tagline">{currentRegion.description}</span>
                </div>
              )}

              <div className="hud-stats-card forest-stats hud-stats-inline">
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

              {activeQuest && (
                <QuestTracker
                  activeQuest={activeQuest}
                  distanceMeters={questDistance}
                  onOpenJournal={onOpenJournal ?? (() => {})}
                />
              )}
            </div>
          )}
        </div>

        {/* CENTER COMPASS GUIDANCE PILL */}
        {nearestSiteInfo && (
          <div className="hud-compass-pill forest-compass" title="Bearing to the nearest recorded site, from its mapped position">
            <span className="compass-eyebrow">Nearest site</span>
            <span className="compass-name">{nearestSiteInfo.name}</span>
            <span className="compass-dist">{nearestSiteInfo.distMeters} m</span>
            <span
              className="compass-arrow"
              role="img"
              aria-label={`Bearing ${Math.round(((nearestSiteInfo.directionDeg % 360) + 360) % 360)} degrees`}
              style={{ transform: `rotate(${nearestSiteInfo.directionDeg}deg)` }}
            >
              <HudIcon name="needle" />
            </span>
          </div>
        )}

        {/* EXPEDITION STATS & ACTION DOCK */}
        <div className="hud-right-panel">
          <div className="hud-action-buttons">
            {/* Instruments the explorer reaches for most: always visible. */}
            {onOpenJournal && (
              <button
                type="button"
                className="hud-button hud-btn-journal"
                onClick={onOpenJournal}
                title="Open Explorer Field Journal [J]"
                aria-label="Journal [J]"
                aria-keyshortcuts="J"
              >
                <HudIcon name="journal" /><span className="hud-btn-label">Journal</span><kbd className="hud-key">J</kbd>
              </button>
            )}
            <button
              type="button"
              className="hud-button hud-btn-map"
              onClick={onOpenMap}
              title="Open Forest Expedition Map [M]"
              aria-label="Map [M]"
              aria-keyshortcuts="M"
            >
              <HudIcon name="map" /><span className="hud-btn-label">Map</span><kbd className="hud-key">M</kbd>
            </button>
            {onOpenSettings && (
              <button
                type="button"
                className="hud-button hud-btn-settings"
                onClick={onOpenSettings}
                title="Graphics Quality, Brightness & Settings [G]"
                aria-label={`Settings${qualityLabel ? `, quality ${qualityLabel}` : ''} [G]`}
                aria-keyshortcuts="G"
              >
                <HudIcon name="settings" /><span className="hud-btn-label">{qualityLabel ?? 'Settings'}</span><kbd className="hud-key">G</kbd>
              </button>
            )}
            {onToggleTouchControls && (
              <button
                type="button"
                className={`hud-button hud-btn-touch ${showTouchControls ? 'hud-btn-active' : ''}`}
                onClick={onToggleTouchControls}
                title="Toggle Virtual Touch Controls"
                aria-label="Touch controls"
                aria-pressed={showTouchControls}
              >
                <HudIcon name="touch" /><span className="hud-btn-label">Touch</span>
              </button>
            )}
            {/* Occasional controls sit in the field kit so they do not crowd the view. */}
            <button
              type="button"
              className={`hud-button hud-btn-kit ${isKitOpen ? 'hud-btn-active' : ''}`}
              onClick={() => setIsKitOpen((open) => !open)}
              title="Field kit: weather, sound and key hints"
              aria-label="Field kit"
              aria-expanded={isKitOpen}
              aria-controls="hud-field-kit"
            >
              <HudIcon name="kit" /><span className="hud-btn-label">Kit</span>
            </button>
            {onSwitchTo3D && (
              <button type="button" className="hud-button hud-btn-renderer" onClick={onSwitchTo3D}>
                {rendererNotice ? 'Retry 3D' : 'Switch to 3D Forest'}
              </button>
            )}
          </div>
          <div id="hud-field-kit" className="hud-field-kit" role="group" aria-label="Field kit" hidden={!isKitOpen}>
            {onToggleWeather && (
              <button
                type="button"
                className={`hud-button hud-btn-weather ${isRaining ? 'weather-active' : ''}`}
                onClick={onToggleWeather}
                title="Toggle Forest Rain / Mist [R]"
                aria-keyshortcuts="R"
              >
                <HudIcon name={isRaining ? 'rain' : 'mist'} /><span className="hud-btn-label">Weather: {isRaining ? 'rain' : 'mist'}</span><kbd className="hud-key">R</kbd>
              </button>
            )}
            {onToggleAudio && (
              <button
                type="button"
                className={`hud-button hud-btn-audio ${isAudioMuted ? 'hud-btn-active' : ''}`}
                onClick={onToggleAudio}
                title={isAudioMuted ? 'Unmute Audio' : 'Mute Audio'}
                aria-pressed={isAudioMuted}
              >
                <HudIcon name={isAudioMuted ? 'muted' : 'sound'} /><span className="hud-btn-label">Mute</span>
              </button>
            )}
            <button
              type="button"
              className={`hud-button ${showControlsHint ? 'hud-btn-active' : ''}`}
              onClick={() => setShowControlsHint((prev) => !prev)}
              title="Show / Hide Keyboard Controls"
              aria-pressed={showControlsHint}
            >
              <HudIcon name="keys" /><span className="hud-btn-label">Key hints</span>
            </button>
          </div>
        </div>
      </header>

      {/* PROXIMITY DISCOVERY BANNER */}
      {expeditionPrompt ? (
        <div className="proximity-prompt-banner forest-prompt prompt-active">
          <div className="prompt-content">
            <div className="prompt-text-group">
              <h3 className="prompt-site-name">{expeditionPrompt.name}</h3>
            </div>
            <button type="button" className="prompt-inspect-btn forest-inspect-btn" onClick={onInspectSite}>
              {expeditionPrompt.action} [E]
            </button>
          </div>
        </div>
      ) : nearbySite && (
        <div
          className={`proximity-prompt-banner forest-prompt ${
            canInteract ? 'prompt-active' : 'prompt-detecting'
          }`}
          role="status"
          aria-live="polite"
        >
          <div className="prompt-content">
            <div className="prompt-text-group">
              <p className="prompt-status-line">
                {canInteract ? 'Within reach' : 'Nearby'}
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
                <span>Investigate ruin</span>
                <kbd className="hud-key">E</kbd>
              </button>
            )}
          </div>
        </div>
      )}

      {/* VIRTUAL TOUCH CONTROLS (MOBILE / TRACKPAD) */}
      {showTouchControls && onVirtualKeyDown && onVirtualKeyUp && (
        <div className="virtual-controls-layer">
          {onJoystickMove ? (
            <div
              className="analog-joystick-pad"
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
              }}
              onPointerMove={(e) => {
                if (e.buttons === 0) return
                const rect = e.currentTarget.getBoundingClientRect()
                const cx = rect.left + rect.width / 2
                const cy = rect.top + rect.height / 2
                const maxR = rect.width * 0.36
                const dx = e.clientX - cx
                const dy = e.clientY - cy
                const dist = Math.hypot(dx, dy)
                const scale = dist > maxR ? maxR / dist : 1
                const nx = (dx * scale) / maxR
                const ny = (dy * scale) / maxR
                setStickOffset({ x: nx * maxR, y: ny * maxR })
                onJoystickMove(nx, ny)
              }}
              onPointerUp={() => {
                setStickOffset({ x: 0, y: 0 })
                onJoystickMove(0, 0)
              }}
              onLostPointerCapture={() => {
                setStickOffset({ x: 0, y: 0 })
                onJoystickMove(0, 0)
              }}
            >
              <div
                className="analog-joystick-knob"
                style={{ transform: `translate(${stickOffset.x}px, ${stickOffset.y}px)` }}
              />
            </div>
          ) : (
            <div className="virtual-dpad">
              <button
                type="button"
                className="dpad-btn dpad-up"
                onPointerDown={(event) => holdControl(event, 'KeyW')}
                onLostPointerCapture={() => onVirtualKeyUp('KeyW')}
              >
                ▲
              </button>
              <div className="dpad-mid">
                <button
                  type="button"
                  className="dpad-btn dpad-left"
                  onPointerDown={(event) => holdControl(event, 'KeyA')}
                  onLostPointerCapture={() => onVirtualKeyUp('KeyA')}
                >
                  ◀
                </button>
                <div className="dpad-center" />
                <button
                  type="button"
                  className="dpad-btn dpad-right"
                  onPointerDown={(event) => holdControl(event, 'KeyD')}
                  onLostPointerCapture={() => onVirtualKeyUp('KeyD')}
                >
                  ▶
                </button>
              </div>
              <button
                type="button"
                className="dpad-btn dpad-down"
                onPointerDown={(event) => holdControl(event, 'KeyS')}
                onLostPointerCapture={() => onVirtualKeyUp('KeyS')}
              >
                ▼
              </button>
            </div>
          )}

          <div className="virtual-actions">
            <button
              type="button"
              className="action-circle-btn btn-sprint"
              onPointerDown={(event) => holdControl(event, 'ShiftLeft')}
              onLostPointerCapture={() => onVirtualKeyUp('ShiftLeft')}
            >
              Sprint
            </button>
            {minimal3D && (
              <button
                type="button"
                className="action-circle-btn btn-jump"
                onPointerDown={(event) => holdControl(event, 'Space')}
                onLostPointerCapture={() => onVirtualKeyUp('Space')}
              >
                ▲ Jump
              </button>
            )}
            <button
              type="button"
              className="action-circle-btn btn-action-e"
              onClick={onInspectSite}
            >
              Act [E]
            </button>
          </div>
        </div>
      )}

      {/* BOTTOM TACTICAL CONTROLS BAR (Auto-hides after onboarding) */}
      {showControlsHint && (
        <footer className="world-bottom-bar">
          <div className="controls-hint-pill forest-hint-pill">
            {/* Each key stays on the same line as its meaning when the bar wraps. */}
            <span className="hint-group">
              <span className="key-cap">W</span>
              <span className="key-cap">A</span>
              <span className="key-cap">S</span>
              <span className="key-cap">D</span>
              <span className="hint-label">Move</span>
            </span>
            <span className="hint-pipe" aria-hidden="true">|</span>
            <span className="hint-group">
              <span className="key-cap">SHIFT</span>
              <span className="hint-label">Sprint</span>
            </span>
            {minimal3D && (
              <>
                <span className="hint-pipe" aria-hidden="true">|</span>
                <span className="hint-group">
                  <span className="key-cap">SPACE</span>
                  <span className="hint-label">Jump</span>
                </span>
                <span className="hint-pipe" aria-hidden="true">|</span>
                <span className="hint-group">
                  <span className="key-cap">DRAG / WHEEL</span>
                  <span className="hint-label">Camera [V]</span>
                </span>
              </>
            )}
            <span className="hint-pipe" aria-hidden="true">|</span>
            <span className="hint-group">
              <span className="key-cap">E</span>
              <span className="hint-label">Investigate</span>
            </span>
            <span className="hint-pipe" aria-hidden="true">|</span>
            <span className="hint-group">
              <span className="key-cap">J</span>
              <span className="hint-label">Journal</span>
            </span>
            {onOpenSettings && (
              <>
                <span className="hint-pipe" aria-hidden="true">|</span>
                <span className="hint-group">
                  <span className="key-cap">G</span>
                  <span className="hint-label">Settings</span>
                </span>
              </>
            )}
          </div>
        </footer>
      )}
    </div>
  )
})

export default WorldHUD
