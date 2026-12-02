import type { CinematicId } from '../story/storyTypes.ts'

export type CinematicEasing = 'linear' | 'easeInOut' | 'easeOut'

export interface Vec3Tuple {
  x: number
  y: number
  z: number
}

export interface CinematicKeyframe {
  timeSec: number
  position: Vec3Tuple
  target: Vec3Tuple
  easing?: CinematicEasing
}

export interface SubtitleCue {
  id: string
  startSec: number
  endSec: number
  speaker?: string
  text: string
}

export interface AudioCue {
  id: string
  atSec: number
  action:
    | 'opening_theme'
    | 'forest_mystery'
    | 'underground_suspense'
    | 'wind_gust'
    | 'crystal_chime'
    | 'discovery'
    | 'water_restoration'
    | 'stone_gate'
    | 'relic_harmonic'
    | 'chapter_complete'
}

export interface AnimationEventCue {
  id: string
  atSec: number
  event:
    | 'show_expedition_notes'
    | 'hide_expedition_notes'
    | 'activate_crystal_glow'
    | 'show_title_card'
    | 'hide_title_card'
    | 'show_relic_memory_card'
    | 'hide_relic_memory_card'
}

export interface TitleBannerSpec {
  startSec: number
  endSec: number
  eyebrow: string
  title: string
  subtitle?: string
}

export interface CinematicSequence {
  id: CinematicId
  name: string
  durationSec: number
  fadeInSec: number
  fadeOutSec: number
  skippable: boolean
  keyframes: CinematicKeyframe[]
  subtitles: SubtitleCue[]
  audioCues: AudioCue[]
  animationEvents: AnimationEventCue[]
  titleBanners: TitleBannerSpec[]
}

export interface EvaluatedCinematicFrame {
  position: Vec3Tuple
  target: Vec3Tuple
  fadeOpacity: number
  activeSubtitle: SubtitleCue | null
  activeBanner: TitleBannerSpec | null
  showExpeditionNotes: boolean
  crystalGlowActive: boolean
  showRelicMemoryCard: boolean
  triggeredAudioCues: AudioCue[]
  triggeredAnimationEvents: AnimationEventCue[]
  finished: boolean
}
