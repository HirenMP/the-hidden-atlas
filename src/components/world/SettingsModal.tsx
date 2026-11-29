import { useEffect } from 'react'
import {
  GRAPHICS_PRESETS,
  type GraphicsQuality,
  type UserGraphicsPreferences,
} from '../../game/settings/GraphicsSettings'
import type { PerformanceMetrics } from '../../game/settings/PerformanceSettings'

interface SettingsModalProps {
  isOpen: boolean
  preferences: UserGraphicsPreferences
  recommendedQuality: GraphicsQuality
  rendererMode: '3d' | '2d'
  metrics: PerformanceMetrics | null
  onChangePreferences: (next: UserGraphicsPreferences) => void
  onSwitchRenderer: (mode: '3d' | '2d') => void
  onRecoverPosition?: () => void
  onClose: () => void
}

const QUALITY_ORDER: GraphicsQuality[] = ['low', 'medium', 'high', 'ultra']

export default function SettingsModal({
  isOpen,
  preferences,
  recommendedQuality,
  rendererMode,
  metrics,
  onChangePreferences,
  onSwitchRenderer,
  onRecoverPosition,
  onClose,
}: SettingsModalProps) {
  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'KeyG') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const activePreset = GRAPHICS_PRESETS[preferences.quality]

  return (
    <div
      className="settings-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Graphics & World Settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="settings-modal-card">
        <div className="settings-modal-header">
          <div>
            <span className="settings-eyebrow">EXPEDITION ENGINE // CONFIGURATION</span>
            <h2>Graphics & World Settings</h2>
          </div>
          <button
            type="button"
            className="settings-close-btn"
            onClick={onClose}
            aria-label="Close Settings"
          >
            ✕
          </button>
        </div>

        {/* Graphics Quality Presets */}
        <section className="settings-section">
          <div className="settings-section-head">
            <h3>3D Forest Quality Preset</h3>
            <span className="settings-rec-tag">
              Recommended: {GRAPHICS_PRESETS[recommendedQuality].label}
            </span>
          </div>

          <div className="quality-grid">
            {QUALITY_ORDER.map((q) => {
              const cfg = GRAPHICS_PRESETS[q]
              const isSelected = preferences.quality === q
              return (
                <button
                  key={q}
                  type="button"
                  className={`quality-option-btn ${isSelected ? 'quality-selected' : ''}`}
                  onClick={() =>
                    onChangePreferences({
                      ...preferences,
                      quality: q,
                    })
                  }
                >
                  <strong>{cfg.label}</strong>
                  <span>{Math.round(cfg.treeDensity * 650)} trees · {cfg.drawDistance}m</span>
                </button>
              )
            })}
          </div>
          <p className="settings-help-text">{activePreset.description}</p>
        </section>

        {/* Brightness & Visibility */}
        <section className="settings-section">
          <div className="settings-section-head">
            <label htmlFor="brightness-range">Canopy Exposure / Brightness</label>
            <strong>{Math.round(preferences.brightness * 100)}%</strong>
          </div>
          <input
            id="brightness-range"
            type="range"
            min={0.7}
            max={1.6}
            step={0.05}
            value={preferences.brightness}
            onChange={(e) =>
              onChangePreferences({
                ...preferences,
                brightness: Number(e.target.value),
              })
            }
            className="settings-slider"
          />
        </section>

        {/* Performance Telemetry & Renderer Switch */}
        <section className="settings-section settings-row-toggles">
          <label className="settings-toggle-item">
            <input
              type="checkbox"
              checked={Boolean(preferences.showPerformanceMetrics)}
              onChange={(e) =>
                onChangePreferences({
                  ...preferences,
                  showPerformanceMetrics: e.target.checked,
                })
              }
            />
            <span>Show FPS & Frame Time Overlay [F3]</span>
          </label>

          {metrics && (
            <div className="settings-metrics-preview">
              Live: <strong>{metrics.fps} FPS</strong> · {metrics.frameTimeMs} ms avg ·{' '}
              {metrics.p95FrameTimeMs} ms p95
            </div>
          )}
        </section>

        <section className="settings-section settings-footer-actions">
          <div className="renderer-switcher">
            <span>Engine Mode:</span>
            <button
              type="button"
              className={`renderer-pill ${rendererMode === '3d' ? 'pill-active' : ''}`}
              onClick={() => onSwitchRenderer('3d')}
            >
              3D World
            </button>
            <button
              type="button"
              className={`renderer-pill ${rendererMode === '2d' ? 'pill-active' : ''}`}
              onClick={() => onSwitchRenderer('2d')}
            >
              2D Classic
            </button>
          </div>

          {onRecoverPosition && rendererMode === '3d' && (
            <button
              type="button"
              className="recover-btn"
              onClick={() => {
                onRecoverPosition()
                onClose()
              }}
            >
              🧭 Return to Ground / Unstuck [H]
            </button>
          )}
        </section>
      </div>
    </div>
  )
}
