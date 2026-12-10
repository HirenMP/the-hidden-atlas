import { useEffect } from 'react'
import { RELIC_MEMORIES } from '../story/storyData.ts'
import type { ContextualDialogue } from '../story/storyTypes.ts'
import type { CinematicUIState } from './CinematicCamera.tsx'
import type { CinematicSequence } from './cinematicTypes.ts'
import './Cinematic.css'

interface CinematicOverlayProps {
  sequence: CinematicSequence | null
  uiState: CinematicUIState | null
  paused: boolean
  subtitleSize: 'small' | 'medium' | 'large'
  reducedMotion: boolean
  onTogglePause: () => void
  onSkip: () => void
}

export function CinematicOverlay({
  sequence,
  uiState,
  paused,
  subtitleSize,
  reducedMotion,
  onTogglePause,
  onSkip,
}: CinematicOverlayProps) {
  useEffect(() => {
    if (!sequence) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && sequence.skippable) {
        e.preventDefault()
        e.stopPropagation()
        onSkip()
      } else if (e.code === 'KeyP') {
        e.preventDefault()
        onTogglePause()
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [sequence, onSkip, onTogglePause])

  if (!sequence || !uiState) return null

  const progressPct = Math.min(
    100,
    Math.round((uiState.elapsedSec / Math.max(0.1, uiState.durationSec)) * 100)
  )
  const memory = RELIC_MEMORIES[0]

  return (
    <div
      className={`cinematic-overlay-root ${reducedMotion ? 'cinematic-reduced-motion' : ''}`}
      role="region"
      aria-label={`Cinematic: ${sequence.name}`}
    >
      {/* Letterbox Bars */}
      <div className="cinematic-letterbox cinematic-letterbox-top" />
      <div className="cinematic-letterbox cinematic-letterbox-bottom" />

      {/* Smooth Fade Curtain */}
      <div
        className="cinematic-fade-curtain"
        style={{ opacity: uiState.fadeOpacity }}
      />

      {/* Top Controls (Pause / Skip) */}
      <div className="cinematic-controls-bar">
        <span className="cinematic-chapter-pill">{sequence.name}</span>
        <div className="cinematic-btn-group">
          <button
            type="button"
            className="cinematic-ctrl-btn"
            onClick={onTogglePause}
          >
            {paused ? '▶ Resume' : '⏸ Pause'}
          </button>
          {sequence.skippable && (
            <button
              type="button"
              className="cinematic-ctrl-btn cinematic-skip-btn"
              onClick={onSkip}
            >
              Skip Cinematic [ESC] ⏭
            </button>
          )}
        </div>
      </div>

      {/* Chapter / Title Card Banner */}
      {uiState.activeBanner && (
        <div className="cinematic-title-banner">
          <span className="cinematic-banner-eyebrow">
            {uiState.activeBanner.eyebrow}
          </span>
          <h2 className="cinematic-banner-title">{uiState.activeBanner.title}</h2>
          {uiState.activeBanner.subtitle && (
            <p className="cinematic-banner-sub">{uiState.activeBanner.subtitle}</p>
          )}
        </div>
      )}

      {/* Scene 2 Expedition Notes & Aquifer Crystal Card */}
      {uiState.showExpeditionNotes && (
        <aside className="cinematic-artifact-card">
          <div className="artifact-crystal-orb" aria-hidden="true">
            ◈
          </div>
          <div>
            <span className="artifact-eyebrow">EXPEDITION NOTES // AQUIFER CRYSTAL</span>
            <h3>Fragment of the Aqualith Network</h3>
            <p>
              Field maps trace a forgotten hydraulic civilization beneath the Verdant Woods.
              The cyan crystal hums whenever directed toward the northern riverbank ruins.
            </p>
          </div>
        </aside>
      )}

      {/* Relic Memory Vision Card */}
      {uiState.showRelicMemoryCard && (
        <aside className="cinematic-memory-card">
          <span className="artifact-eyebrow">
            {memory.symbol} RELIC MEMORY // {memory.relicName.toUpperCase()}
          </span>
          <h3>{memory.title}</h3>
          {memory.fragments.map((frag, idx) => (
            <p key={idx} className="memory-fragment">
              {frag}
            </p>
          ))}
          <div className="memory-clue-box">{memory.clue}</div>
        </aside>
      )}

      {/* Synchronized Subtitles */}
      {uiState.activeSubtitle && (
        <div className={`cinematic-subtitle-box subtitle-size-${subtitleSize}`}>
          {uiState.activeSubtitle.speaker && (
            <span className="subtitle-speaker">
              {uiState.activeSubtitle.speaker}:{' '}
            </span>
          )}
          <span>{uiState.activeSubtitle.text}</span>
        </div>
      )}

      {/* Subtle Progress Hairline */}
      <div className="cinematic-progress-track">
        <div
          className="cinematic-progress-fill"
          style={{ width: `${progressPct}%` }}
        />
      </div>
    </div>
  )
}

export function ContextualDialogueBanner({
  dialogue,
  subtitleSize = 'medium',
  onDismiss,
}: {
  dialogue: ContextualDialogue | null
  subtitleSize?: 'small' | 'medium' | 'large'
  onDismiss: () => void
}) {
  if (!dialogue) return null
  return (
    <aside
      className={`contextual-dialogue-toast subtitle-size-${subtitleSize}`}
      role="status"
      aria-live="polite"
      onClick={onDismiss}
    >
      <span className="dialogue-speaker">{dialogue.speaker}</span>
      <p className="dialogue-line">“{dialogue.line}”</p>
    </aside>
  )
}
