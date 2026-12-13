import { useGameDialog } from '../useGameDialog'
import { useEffect, useState } from 'react'
import {
  getAudioPreferences,
  saveAudioPreferences,
  type AudioPreferences,
} from '../../game/audioSynth'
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

const QUALITY_ORDER: GraphicsQuality[] = ['low', 'medium', 'high', 'ultra', 'cinematic']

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
  const [audioPrefs, setAudioPrefs] = useState<AudioPreferences>(() => getAudioPreferences())

  const updateAudioPref = (patch: Partial<AudioPreferences>) => {
    const next = saveAudioPreferences({ ...audioPrefs, ...patch })
    setAudioPrefs(next)
  }

  const dialogRef = useGameDialog(isOpen)

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (!e.repeat && e.code === 'KeyG') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const activePreset = GRAPHICS_PRESETS[preferences.quality]

  return (
    <dialog
      ref={dialogRef}
      className="settings-modal-overlay game-modal-overlay"
      onCancel={(event) => { event.preventDefault(); onClose() }}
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
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: '#cbd5e1' }}>
              <span>Camera Mode:</span>
              {(['standard', 'cinematic', 'elevated', 'photo'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={`renderer-pill ${(preferences.cameraMode ?? 'standard') === mode ? 'pill-active' : ''}`}
                  onClick={() => onChangePreferences({ ...preferences, cameraMode: mode })}
                >
                  {mode}
                </button>
              ))}
            </div>
            <label className="settings-toggle-item">
              <input
                type="checkbox"
                checked={Boolean(preferences.adaptiveQuality)}
                onChange={(e) =>
                  onChangePreferences({
                    ...preferences,
                    adaptiveQuality: e.target.checked,
                  })
                }
              />
              <span>Adaptive GPU Scaling</span>
            </label>
          </div>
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

        {/* Audio Volume & Cinematic Accessibility */}
        <section className="settings-section">
          <div className="settings-section-head">
            <h3>Audio & Cinematics</h3>
            <span className="settings-rec-tag">Subtitles: {audioPrefs.subtitleSize.toUpperCase()}</span>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 16px' }}>
            {(
              [
                { key: 'masterVolume', label: 'Master Volume' },
                { key: 'musicVolume', label: 'Music Theme' },
                { key: 'ambientVolume', label: 'World Ambience' },
                { key: 'sfxVolume', label: 'Sound Effects' },
              ] as { key: keyof Pick<AudioPreferences, 'masterVolume' | 'musicVolume' | 'ambientVolume' | 'sfxVolume'>; label: string }[]
            ).map((ch) => (
              <label key={ch.key} style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '0.78rem', color: '#cbd5e1' }}>
                <span>
                  {ch.label}: <strong>{Math.round(audioPrefs[ch.key] * 100)}%</strong>
                </span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={audioPrefs[ch.key]}
                  onChange={(e) => updateAudioPref({ [ch.key]: Number(e.target.value) })}
                  className="settings-slider"
                />
              </label>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.78rem', color: '#cbd5e1' }}>
              <span>Subtitle Size:</span>
              {(['small', 'medium', 'large'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  className={`renderer-pill ${audioPrefs.subtitleSize === sz ? 'pill-active' : ''}`}
                  onClick={() => updateAudioPref({ subtitleSize: sz })}
                >
                  {sz}
                </button>
              ))}
            </div>
            <label className="settings-toggle-item">
              <input
                type="checkbox"
                checked={audioPrefs.reducedMotion}
                onChange={(e) => updateAudioPref({ reducedMotion: e.target.checked })}
              />
              <span>Reduced Cinematic Motion</span>
            </label>
          </div>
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
                onClose()
                requestAnimationFrame(onRecoverPosition)
              }}
            >
              🧭 Return to Ground / Unstuck [H]
            </button>
          )}
        </section>
      </div>
    </dialog>
  )
}
