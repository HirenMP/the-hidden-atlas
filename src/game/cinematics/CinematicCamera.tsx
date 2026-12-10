import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  playAnomalyChime,
  playChapterCompletionTheme,
  playDiscoveryCue,
  playForestMysteryAmbience,
  playForestWindGust,
  playOpeningAmbientTheme,
  playRelicHarmonicSound,
  playStoneGateGrindSound,
  playUndergroundSuspenseAmbience,
  playWaterRestorationTheme,
} from '../audioSynth.ts'
import { evaluateCinematicFrame } from './CinematicManager.ts'
import type {
  AudioCue,
  CinematicSequence,
  EvaluatedCinematicFrame,
} from './cinematicTypes.ts'

export interface CinematicUIState {
  elapsedSec: number
  durationSec: number
  fadeOpacity: number
  activeSubtitle: EvaluatedCinematicFrame['activeSubtitle']
  activeBanner: EvaluatedCinematicFrame['activeBanner']
  showExpeditionNotes: boolean
  crystalGlowActive: boolean
  showRelicMemoryCard: boolean
}

interface CinematicCameraProps {
  sequence: CinematicSequence | null
  paused: boolean
  reducedMotion: boolean
  onUIStateChange: (state: CinematicUIState) => void
  onComplete: () => void
}

function dispatchAudioCue(cue: AudioCue) {
  switch (cue.action) {
    case 'opening_theme':
      playOpeningAmbientTheme()
      break
    case 'forest_mystery':
      playForestMysteryAmbience()
      break
    case 'underground_suspense':
      playUndergroundSuspenseAmbience()
      break
    case 'wind_gust':
      playForestWindGust()
      break
    case 'crystal_chime':
      playAnomalyChime()
      break
    case 'discovery':
      playDiscoveryCue()
      break
    case 'water_restoration':
      playWaterRestorationTheme()
      break
    case 'stone_gate':
      playStoneGateGrindSound()
      break
    case 'relic_harmonic':
      playRelicHarmonicSound()
      break
    case 'chapter_complete':
      playChapterCompletionTheme()
      break
  }
}

export function CinematicCamera({
  sequence,
  paused,
  reducedMotion,
  onUIStateChange,
  onComplete,
}: CinematicCameraProps) {
  const { camera } = useThree()
  const elapsedRef = useRef(0)
  const firedCuesRef = useRef<Set<string>>(new Set())
  const completedRef = useRef(false)
  const lastUiPushRef = useRef(-1)
  const lastSubIdRef = useRef<string | null>(null)
  const lastBannerTitleRef = useRef<string | null>(null)
  const lastShowNotesRef = useRef(false)
  const lastShowMemoryRef = useRef(false)

  useEffect(() => {
    elapsedRef.current = 0
    firedCuesRef.current = new Set()
    completedRef.current = false
    lastUiPushRef.current = -1
    lastSubIdRef.current = null
    lastBannerTitleRef.current = null
    lastShowNotesRef.current = false
    lastShowMemoryRef.current = false
  }, [sequence?.id])

  useFrame((_, rawDelta) => {
    if (!sequence || completedRef.current) return
    if (!paused) {
      const dt = Math.min(rawDelta, 0.25)
      elapsedRef.current += dt
    }

    const frame = evaluateCinematicFrame(
      sequence,
      elapsedRef.current,
      firedCuesRef.current,
      reducedMotion
    )

    camera.position.set(frame.position.x, frame.position.y, frame.position.z)
    camera.lookAt(frame.target.x, frame.target.y, frame.target.z)

    for (const cue of frame.triggeredAudioCues) {
      dispatchAudioCue(cue)
    }

    const subId = frame.activeSubtitle?.id ?? null
    const bannerTitle = frame.activeBanner?.title ?? null
    const now = performance.now()
    const keyChanged =
      subId !== lastSubIdRef.current ||
      bannerTitle !== lastBannerTitleRef.current ||
      frame.showExpeditionNotes !== lastShowNotesRef.current ||
      frame.showRelicMemoryCard !== lastShowMemoryRef.current

    if (keyChanged || now - lastUiPushRef.current >= 90 || frame.finished) {
      lastUiPushRef.current = now
      lastSubIdRef.current = subId
      lastBannerTitleRef.current = bannerTitle
      lastShowNotesRef.current = frame.showExpeditionNotes
      lastShowMemoryRef.current = frame.showRelicMemoryCard
      onUIStateChange({
        elapsedSec: Math.min(elapsedRef.current, sequence.durationSec),
        durationSec: sequence.durationSec,
        fadeOpacity: frame.fadeOpacity,
        activeSubtitle: frame.activeSubtitle,
        activeBanner: frame.activeBanner,
        showExpeditionNotes: frame.showExpeditionNotes,
        crystalGlowActive: frame.crystalGlowActive,
        showRelicMemoryCard: frame.showRelicMemoryCard,
      })
    }

    if (frame.finished && !completedRef.current) {
      completedRef.current = true
      onComplete()
    }
  })

  return null
}
