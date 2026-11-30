// =========================================================
// TIDELINE: THE FORGOTTEN FOREST — PROCEDURAL AUDIO SYNTHESIZER
// 100% Zero-asset Web Audio API synthesis: Wind, Leaves, Birds,
// Rivers, Ancient Hydraulic Stones, Rain, Thunder & Animal Calls
// =========================================================

let audioCtx: AudioContext | null = null
let isMuted = false

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (AudioContextClass) {
      audioCtx = new AudioContextClass()
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

export function toggleAudioMute(): boolean {
  isMuted = !isMuted
  return isMuted
}

export function getAudioMuted(): boolean {
  return isMuted
}

/**
 * Footstep sound tailored for wilderness ground types
 */
let lastStepTime = 0
export function playFootstep(groundType: 'mud' | 'leaves' | 'stone' | 'water' = 'leaves') {
  if (isMuted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  if (now - lastStepTime < 0.22) return
  lastStepTime = now

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  if (groundType === 'mud') {
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(95, now)
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.08)
    gain.gain.setValueAtTime(0.06, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08)
  } else if (groundType === 'stone') {
    osc.type = 'sine'
    osc.frequency.setValueAtTime(140, now)
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.05)
    gain.gain.setValueAtTime(0.05, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05)
  } else if (groundType === 'water') {
    osc.type = 'sine'
    osc.frequency.setValueAtTime(240, now)
    osc.frequency.exponentialRampToValueAtTime(90, now + 0.09)
    gain.gain.setValueAtTime(0.07, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
  } else {
    // Leaves / pine needles (default)
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(120, now)
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.07)
    gain.gain.setValueAtTime(0.045, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07)
  }

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.1)
}

/**
 * Jump liftoff sound
 */
export function playJumpSound() {
  if (isMuted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'sine'
  osc.frequency.setValueAtTime(110, now)
  osc.frequency.exponentialRampToValueAtTime(260, now + 0.18)

  gain.gain.setValueAtTime(0.05, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.18)
}

/**
 * Ancient Subterranean Ruin harmonic chime
 */
let lastChimeTime = 0
export function playAnomalyChime() {
  if (isMuted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  if (now - lastChimeTime < 1.5) return
  lastChimeTime = now

  // Harmonic ancient chord: D4, F#4, A4, D5 (ethereal mystical tuning)
  const notes = [293.66, 369.99, 440.0, 587.33]

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now + idx * 0.08)

    const noteStart = now + idx * 0.08
    gain.gain.setValueAtTime(0, noteStart)
    gain.gain.linearRampToValueAtTime(0.08, noteStart + 0.06)
    gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + 1.8)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(noteStart)
    osc.stop(noteStart + 1.85)
  })
}

/**
 * Distant ancient forest beast / stag echo
 */
let lastAnimalTime = 0
export function playAnimalCall() {
  if (isMuted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  if (now - lastAnimalTime < 8.0) return
  lastAnimalTime = now

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const filter = ctx.createBiquadFilter()

  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(320, now)
  osc.frequency.exponentialRampToValueAtTime(180, now + 0.4)
  osc.frequency.exponentialRampToValueAtTime(260, now + 0.9)

  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(750, now)

  gain.gain.setValueAtTime(0.001, now)
  gain.gain.linearRampToValueAtTime(0.035, now + 0.15)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2)

  osc.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + 1.25)
}

/**
 * Forest wind & canopy leaf rustle
 */
let lastWindTime = 0
export function playForestWindGust() {
  if (isMuted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  if (now - lastWindTime < 6.0) return
  lastWindTime = now

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const filter = ctx.createBiquadFilter()

  osc.type = 'triangle'
  osc.frequency.setValueAtTime(80, now)
  osc.frequency.linearRampToValueAtTime(160, now + 1.5)
  osc.frequency.exponentialRampToValueAtTime(50, now + 3.2)

  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(350, now)

  gain.gain.setValueAtTime(0.001, now)
  gain.gain.linearRampToValueAtTime(0.04, now + 1.2)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4)

  osc.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + 3.5)
}

/**
 * Distant monsoon thunder rumble
 */
export function playMonsoonThunder() {
  if (isMuted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const filter = ctx.createBiquadFilter()

  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(50, now)
  osc.frequency.exponentialRampToValueAtTime(24, now + 1.6)

  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(120, now)

  gain.gain.setValueAtTime(0.001, now)
  gain.gain.linearRampToValueAtTime(0.18, now + 0.25)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.0)

  osc.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + 2.05)
}

/**
 * Spring water restoration surge chime
 */
export function playWaterSurgeChime() {
  if (isMuted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const notes = [261.63, 329.63, 392.0, 523.25, 659.25] // C Major pentatonic arpeggio

  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now + idx * 0.09)

    const start = now + idx * 0.09
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(0.09, start + 0.03)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.9)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(start)
    osc.stop(start + 0.95)
  })
}

/**
 * Ancient subterranean stone gate grinding open sound
 */
export function playStoneGateGrindSound() {
  if (isMuted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime
  const duration = 2.8

  // Low rumble oscillator
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(64, now)
  osc.frequency.linearRampToValueAtTime(48, now + duration * 0.6)
  osc.frequency.linearRampToValueAtTime(40, now + duration)

  gain.gain.setValueAtTime(0.01, now)
  gain.gain.linearRampToValueAtTime(0.12, now + 0.4)
  gain.gain.setValueAtTime(0.11, now + duration - 0.5)
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration)

  // Filtered noise for stone friction
  const bufferSize = ctx.sampleRate * duration
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) {
    data[i] = Math.random() * 2 - 1
  }

  const noise = ctx.createBufferSource()
  noise.buffer = buffer

  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(180, now)
  filter.frequency.linearRampToValueAtTime(260, now + duration * 0.5)
  filter.Q.value = 2.5

  const noiseGain = ctx.createGain()
  noiseGain.gain.setValueAtTime(0.01, now)
  noiseGain.gain.linearRampToValueAtTime(0.09, now + 0.3)
  noiseGain.gain.linearRampToValueAtTime(0.08, now + duration - 0.4)
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + duration)

  osc.connect(gain)
  gain.connect(ctx.destination)

  noise.connect(filter)
  filter.connect(noiseGain)
  noiseGain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + duration)
  noise.start(now)
  noise.stop(now + duration)
}

/**
 * Hydraulic mechanism gear turn & pressure lock clunk
 */
export function playHydraulicActivationSound() {
  if (isMuted) return
  const ctx = getAudioContext()
  if (!ctx) return

  const now = ctx.currentTime

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(140, now)
  osc.frequency.exponentialRampToValueAtTime(45, now + 0.35)

  gain.gain.setValueAtTime(0.18, now)
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35)

  osc.connect(gain)
  gain.connect(ctx.destination)

  osc.start(now)
  osc.stop(now + 0.36)
}

// Backward compatibility alias
export const playAutoHorn = playAnimalCall
export const playKaapiSip = playWaterSurgeChime
export const playElaneerSip = playWaterSurgeChime
export const playVehicleDoorSound = playJumpSound
