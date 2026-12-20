import { useGameDialog } from '../useGameDialog'
import { useEffect, useId, useState } from 'react'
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
import './settings-atlas.css'

interface SettingsModalProps {
  isOpen: boolean
  preferences: UserGraphicsPreferences
  recommendedQuality: GraphicsQuality
  rendererMode: '3d' | '2d'
  metrics: PerformanceMetrics | null
  onChangePreferences: (next: UserGraphicsPreferences) => void
  onSwitchRenderer?: (mode: '3d' | '2d') => void
  onRecoverPosition?: () => void
  onClose: () => void
}

const QUALITY_ORDER: GraphicsQuality[] = ['low', 'medium', 'high', 'ultra', 'cinematic']
const CAMERA_MODES = ['standard', 'cinematic', 'elevated', 'photo'] as const
const SUBTITLE_SIZES = ['small', 'medium', 'large'] as const
const VOLUMES = [
  { key: 'masterVolume', label: 'Master volume' },
  { key: 'musicVolume', label: 'Music' },
  { key: 'ambientVolume', label: 'World ambience' },
  { key: 'sfxVolume', label: 'Sound effects' },
] as const

/**
 * Presentation-only: mirrors the existing stored "reduced motion" preference onto <html> so shared
 * interface animations can honour it. It does not touch the 3D renderer; the cinematic camera and
 * survey cabinet already read the same preference themselves.
 */
function applyReducedMotion(on: boolean) {
  if (typeof document === 'undefined') return
  if (on) document.documentElement.dataset.reduceMotion = 'true'
  else delete document.documentElement.dataset.reduceMotion
}
applyReducedMotion(getAudioPreferences().reducedMotion)

/** Presentation-only: mirrors the stored high-contrast preference onto <html> (tokens in atlas-tokens.css). */
function applyHighContrast(on: boolean) {
  if (typeof document === 'undefined') return
  if (on) document.documentElement.dataset.contrast = 'high'
  else delete document.documentElement.dataset.contrast
}
applyHighContrast(getAudioPreferences().highContrast)

/** Presentation-only: mirrors the stored minimal-HUD preference onto <html> (rules in hud-atlas.css). */
function applyMinimalHud(on: boolean) {
  if (typeof document === 'undefined') return
  if (on) document.documentElement.dataset.hud = 'minimal'
  else delete document.documentElement.dataset.hud
}
applyMinimalHud(getAudioPreferences().minimalHud)

function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: readonly T[]; onChange: (next: T) => void
}) {
  return (
    <div className="st-field" role="group" aria-label={label}>
      <span className="st-field__label">{label}</span>
      <div className="st-seg">
        {options.map((option) => (
          <button key={option} type="button" className="st-seg__btn" aria-pressed={value === option} onClick={() => onChange(option)}>
            {option}
          </button>
        ))}
      </div>
    </div>
  )
}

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
  const titleId = useId()

  const updateAudioPref = (patch: Partial<AudioPreferences>) => {
    const next = saveAudioPreferences({ ...audioPrefs, ...patch })
    setAudioPrefs(next)
    if ('reducedMotion' in patch) applyReducedMotion(next.reducedMotion)
    if ('highContrast' in patch) applyHighContrast(next.highContrast)
    if ('minimalHud' in patch) applyMinimalHud(next.minimalHud)
  }

  const dialogRef = useGameDialog(isOpen)

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (!e.repeat && e.code === 'KeyG') onClose()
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
      aria-labelledby={titleId}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="settings-modal-card st-card">
        <header className="st-head">
          <div>
            <p className="st-kicker">The Hidden Atlas · Field settings</p>
            <h2 id={titleId} className="st-title">Settings</h2>
          </div>
          <button type="button" className="st-close" onClick={onClose}>Close</button>
        </header>

        {/* ---------------- Display and graphics ---------------- */}
        <section className="st-section" aria-labelledby={`${titleId}-display`}>
          <h3 id={`${titleId}-display`} className="st-h">Display and graphics</h3>

          {onSwitchRenderer && <Segmented

            label="Renderer"
            value={rendererMode}
            options={['3d', '2d'] as const}
            onChange={onSwitchRenderer}
          />}
          <p className="st-help">3d is the explorable forest; 2d is the classic top-down view and needs no WebGL.</p>

          <div className="st-field" role="group" aria-label="3D quality preset">
            <span className="st-field__label">
              3D quality preset <span className="st-tag">Recommended: {GRAPHICS_PRESETS[recommendedQuality].label}</span>
            </span>
            <div className="st-seg st-seg--wrap">
              {QUALITY_ORDER.map((q) => (
                <button key={q} type="button" className="st-seg__btn" aria-pressed={preferences.quality === q}
                  onClick={() => onChangePreferences({ ...preferences, quality: q })}>
                  {GRAPHICS_PRESETS[q].label}
                </button>
              ))}
            </div>
          </div>
          <p className="st-help">{activePreset.description}</p>

          <label className="st-check">
            <input type="checkbox" checked={Boolean(preferences.adaptiveQuality)}
              onChange={(e) => onChangePreferences({ ...preferences, adaptiveQuality: e.target.checked })} />
            <span>Adaptive quality scaling</span>
          </label>

          <Segmented
            label="Camera"
            value={preferences.cameraMode ?? 'standard'}
            options={CAMERA_MODES}
            onChange={(mode) => onChangePreferences({ ...preferences, cameraMode: mode })}
          />

          <label className="st-slider">
            <span className="st-slider__head"><span>Brightness and exposure</span><strong>{Math.round(preferences.brightness * 100)}%</strong></span>
            <input type="range" min={0.7} max={1.6} step={0.05} value={preferences.brightness}
              onChange={(e) => onChangePreferences({ ...preferences, brightness: Number(e.target.value) })} />
          </label>

          <label className="st-check">
            <input type="checkbox" checked={Boolean(preferences.showPerformanceMetrics)}
              onChange={(e) => onChangePreferences({ ...preferences, showPerformanceMetrics: e.target.checked })} />
            <span>Performance diagnostics overlay [F3]</span>
          </label>
          {metrics && (
            <p className="st-metrics">Last sample · {metrics.fps} FPS · {metrics.frameTimeMs} ms average · {metrics.p95FrameTimeMs} ms p95 · {metrics.drawCalls} draws · {metrics.triangles} triangles</p>
          )}

          {onRecoverPosition && rendererMode === '3d' && (
            <button type="button" className="st-action" onClick={() => { onClose(); requestAnimationFrame(onRecoverPosition) }}>
              Return to ground / unstuck [H]
            </button>
          )}
        </section>

        {/* ---------------- Field display ---------------- */}
        <section className="st-section" aria-labelledby={`${titleId}-field`}>
          <h3 id={`${titleId}-field`} className="st-h">Field display</h3>
          <label className="st-check">
            <input type="checkbox" checked={audioPrefs.minimalHud}
              onChange={(e) => updateAudioPref({ minimalHud: e.target.checked })} />
            <span>Minimal HUD</span>
          </label>
          <p className="st-help">
            Keeps the region, current objective, prompts, Journal, Map, touch controls, the 2D/3D switch and Pause on screen, and hides the rest.
            Settings stays on G and in Pause; weather stays on R; sound is in Settings → Audio. Saved on this device, not in your expedition.
          </p>
        </section>

        {/* ---------------- Audio ---------------- */}
        <section className="st-section" aria-labelledby={`${titleId}-audio`}>
          <h3 id={`${titleId}-audio`} className="st-h">Audio</h3>
          {VOLUMES.map((v) => (
            <label key={v.key} className="st-slider">
              <span className="st-slider__head"><span>{v.label}</span><strong>{Math.round(audioPrefs[v.key] * 100)}%</strong></span>
              <input type="range" min={0} max={1} step={0.05} value={audioPrefs[v.key]}
                onChange={(e) => updateAudioPref({ [v.key]: Number(e.target.value) })} />
            </label>
          ))}
          <p className="st-help">Set a channel to 0% to silence it. There is no separate mute switch.</p>
        </section>

        {/* ---------------- Accessibility ---------------- */}
        <section className="st-section" aria-labelledby={`${titleId}-access`}>
          <h3 id={`${titleId}-access`} className="st-h">Accessibility</h3>
          <Segmented
            label="Subtitle size"
            value={audioPrefs.subtitleSize}
            options={SUBTITLE_SIZES}
            onChange={(sz) => updateAudioPref({ subtitleSize: sz })}
          />
          <p className={`st-sample st-sample--${audioPrefs.subtitleSize}`}>
            <span className="st-sample__who">Field Journal:</span> The channel is older than the wall.
          </p>
          <label className="st-check">
            <input type="checkbox" checked={audioPrefs.reducedMotion}
              onChange={(e) => updateAudioPref({ reducedMotion: e.target.checked })} />
            <span>Reduce motion</span>
          </label>
          <p className="st-help">
            Stops interface animation and softens cinematic camera movement. It does not freeze the 3D world
            (water, foliage and wildlife keep moving). Your system’s own reduced-motion setting is also respected.
          </p>
          <label className="st-check">
            <input type="checkbox" checked={audioPrefs.highContrast}
              onChange={(e) => updateAudioPref({ highContrast: e.target.checked })} />
            <span>High contrast</span>
          </label>
          <p className="st-help">
            Brightens secondary text, makes panels opaque and strengthens lines and focus outlines. It changes the
            interface only, not the 3D world, and is saved on this device, not in your expedition.
          </p>
        </section>
      </div>
    </dialog>
  )
}
