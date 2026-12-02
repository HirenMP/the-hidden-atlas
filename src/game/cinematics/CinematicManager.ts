import type {
  AudioCue,
  AnimationEventCue,
  CinematicEasing,
  CinematicSequence,
  EvaluatedCinematicFrame,
  Vec3Tuple,
} from './cinematicTypes.ts'

export function applyEasing(t: number, easing: CinematicEasing = 'easeInOut'): number {
  const clamped = Math.max(0, Math.min(1, t))
  if (easing === 'linear') return clamped
  if (easing === 'easeOut') return 1 - Math.pow(1 - clamped, 3)
  // smoothstep / cubic ease-in-out
  return clamped < 0.5
    ? 4 * clamped * clamped * clamped
    : 1 - Math.pow(-2 * clamped + 2, 3) / 2
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function lerpVec3(a: Vec3Tuple, b: Vec3Tuple, t: number): Vec3Tuple {
  return {
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    z: lerp(a.z, b.z, t),
  }
}

export function evaluateCinematicFrame(
  sequence: CinematicSequence,
  elapsedSec: number,
  firedIds: Set<string>,
  reducedMotion = false
): EvaluatedCinematicFrame {
  const t = Math.max(0, Math.min(sequence.durationSec, elapsedSec))
  const frames = sequence.keyframes

  let position: Vec3Tuple = frames[0]?.position ?? { x: 0, y: 10, z: 0 }
  let target: Vec3Tuple = frames[0]?.target ?? { x: 0, y: 0, z: 0 }

  if (frames.length >= 2) {
    let prev = frames[0]
    let next = frames[frames.length - 1]
    for (let i = 0; i < frames.length - 1; i++) {
      if (t >= frames[i].timeSec && t <= frames[i + 1].timeSec) {
        prev = frames[i]
        next = frames[i + 1]
        break
      }
    }
    const span = Math.max(0.0001, next.timeSec - prev.timeSec)
    const rawRatio = (t - prev.timeSec) / span
    const eased = applyEasing(rawRatio, reducedMotion ? 'linear' : next.easing ?? 'easeInOut')
    position = lerpVec3(prev.position, next.position, eased)
    target = lerpVec3(prev.target, next.target, eased)
  }

  let fadeOpacity = 0
  if (sequence.fadeInSec > 0 && t < sequence.fadeInSec) {
    fadeOpacity = 1 - t / sequence.fadeInSec
  } else if (sequence.fadeOutSec > 0 && t > sequence.durationSec - sequence.fadeOutSec) {
    fadeOpacity = (t - (sequence.durationSec - sequence.fadeOutSec)) / sequence.fadeOutSec
  }
  fadeOpacity = Math.max(0, Math.min(1, fadeOpacity))

  const activeSubtitle =
    sequence.subtitles.find((s) => t >= s.startSec && t <= s.endSec) ?? null

  const activeBanner =
    sequence.titleBanners.find((b) => t >= b.startSec && t <= b.endSec) ?? null

  const triggeredAudioCues: AudioCue[] = []
  for (const cue of sequence.audioCues) {
    if (t >= cue.atSec && !firedIds.has(cue.id)) {
      firedIds.add(cue.id)
      triggeredAudioCues.push(cue)
    }
  }

  const triggeredAnimationEvents: AnimationEventCue[] = []
  let showExpeditionNotes = false
  let crystalGlowActive = false
  let showRelicMemoryCard = false

  for (const ev of sequence.animationEvents) {
    if (t >= ev.atSec) {
      if (!firedIds.has(ev.id)) {
        firedIds.add(ev.id)
        triggeredAnimationEvents.push(ev)
      }
      if (ev.event === 'show_expedition_notes') showExpeditionNotes = true
      if (ev.event === 'hide_expedition_notes') showExpeditionNotes = false
      if (ev.event === 'activate_crystal_glow') crystalGlowActive = true
      if (ev.event === 'show_relic_memory_card') showRelicMemoryCard = true
      if (ev.event === 'hide_relic_memory_card') showRelicMemoryCard = false
    }
  }

  return {
    position,
    target,
    fadeOpacity,
    activeSubtitle,
    activeBanner,
    showExpeditionNotes,
    crystalGlowActive,
    showRelicMemoryCard,
    triggeredAudioCues,
    triggeredAnimationEvents,
    finished: elapsedSec >= sequence.durationSec,
  }
}
