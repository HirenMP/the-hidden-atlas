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

// =========================================================
// PHASE 5: CINEMATIC & NARRATIVE AUDIO ENGINE
// Independent Master / Music / Ambient / SFX Volume + Crossfades
// =========================================================

export const AUDIO_PREFS_KEY = 'tideline_audio_prefs_v1'

export interface AudioPreferences {
  masterVolume: number
  musicVolume: number
  ambientVolume: number
  sfxVolume: number
  subtitleSize: 'small' | 'medium' | 'large'
  reducedMotion: boolean
  /** Interface preference (master plan §10.1). Stored here with the other accessibility settings, never in the save. */
  highContrast: boolean
  /** Field HUD shows only the region, objective, prompts, Journal, Map and Pause. Device setting, never in the save. */
  minimalHud: boolean
}

const DEFAULT_AUDIO_PREFS: AudioPreferences = {
  masterVolume: 0.85,
  musicVolume: 0.75,
  ambientVolume: 0.75,
  sfxVolume: 0.9,
  subtitleSize: 'medium',
  reducedMotion: false,
  highContrast: false,
  minimalHud: false,
}

export function loadAudioPreferences(): AudioPreferences {
  if (typeof window === 'undefined') {
    return { ...DEFAULT_AUDIO_PREFS }
  }
  try {
    const raw = window.localStorage.getItem(AUDIO_PREFS_KEY)
    if (!raw) return { ...DEFAULT_AUDIO_PREFS }
    const parsed = JSON.parse(raw) as Partial<AudioPreferences>
    return {
      masterVolume:
        typeof parsed.masterVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.masterVolume))
          : DEFAULT_AUDIO_PREFS.masterVolume,
      musicVolume:
        typeof parsed.musicVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.musicVolume))
          : DEFAULT_AUDIO_PREFS.musicVolume,
      ambientVolume:
        typeof parsed.ambientVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.ambientVolume))
          : DEFAULT_AUDIO_PREFS.ambientVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.sfxVolume))
          : DEFAULT_AUDIO_PREFS.sfxVolume,
      subtitleSize:
        parsed.subtitleSize === 'small' ||
        parsed.subtitleSize === 'medium' ||
        parsed.subtitleSize === 'large'
          ? parsed.subtitleSize
          : DEFAULT_AUDIO_PREFS.subtitleSize,
      reducedMotion: Boolean(parsed.reducedMotion),
      highContrast: parsed.highContrast === true,
      minimalHud: parsed.minimalHud === true,
    }
  } catch {
    return { ...DEFAULT_AUDIO_PREFS }
  }
}

let activeAudioPrefs: AudioPreferences = loadAudioPreferences()

export function getAudioPreferences(): AudioPreferences {
  return { ...activeAudioPrefs }
}

export function saveAudioPreferences(next: AudioPreferences): AudioPreferences {
  activeAudioPrefs = { ...next }
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(activeAudioPrefs))
    } catch {
      // Ignore restricted storage
    }
  }
  updateActiveChannelGains()
  return { ...activeAudioPrefs }
}

let activeMusicBus: { oscs: OscillatorNode[]; gain: GainNode; mode: string } | null = null
let activeAmbientBus: { oscs: OscillatorNode[]; gain: GainNode; mode: string } | null = null

function effectiveMusicGain(): number {
  if (isMuted) return 0
  return activeAudioPrefs.masterVolume * activeAudioPrefs.musicVolume * 0.08
}

function effectiveAmbientGain(): number {
  if (isMuted) return 0
  return activeAudioPrefs.masterVolume * activeAudioPrefs.ambientVolume * 0.055
}

function effectiveSfxGain(base = 1): number {
  if (isMuted) return 0
  return base * activeAudioPrefs.masterVolume * activeAudioPrefs.sfxVolume
}

function updateActiveChannelGains() {
  const ctx = audioCtx
  if (!ctx) return
  const now = ctx.currentTime
  if (activeMusicBus) {
    activeMusicBus.gain.gain.setTargetAtTime(effectiveMusicGain(), now, 0.25)
  }
  if (activeAmbientBus) {
    activeAmbientBus.gain.gain.setTargetAtTime(effectiveAmbientGain(), now, 0.25)
  }
}

export function stopCinematicAudioLoops(fadeSec = 0.6) {
  const ctx = audioCtx
  if (!ctx) return
  const now = ctx.currentTime
  if (activeMusicBus) {
    const bus = activeMusicBus
    activeMusicBus = null
    try {
      bus.gain.gain.setTargetAtTime(0.0001, now, fadeSec * 0.35)
      setTimeout(() => {
        for (const o of bus.oscs) {
          try {
            o.stop()
            o.disconnect()
          } catch {
            // Already stopped
          }
        }
        bus.gain.disconnect()
      }, Math.round(fadeSec * 1000) + 150)
    } catch {
      // Ignore
    }
  }
  if (activeAmbientBus) {
    const bus = activeAmbientBus
    activeAmbientBus = null
    try {
      bus.gain.gain.setTargetAtTime(0.0001, now, fadeSec * 0.35)
      setTimeout(() => {
        for (const o of bus.oscs) {
          try {
            o.stop()
            o.disconnect()
          } catch {
            // Already stopped
          }
        }
        bus.gain.disconnect()
      }, Math.round(fadeSec * 1000) + 150)
    } catch {
      // Ignore
    }
  }
}

function startCrossfadedPad(
  channel: 'music' | 'ambient',
  mode: string,
  freqs: number[],
  wave: OscillatorType,
  durationSec = 24
) {
  if (isMuted) return
  const ctx = getAudioContext()
  if (!ctx) return

  if (channel === 'music' && activeMusicBus?.mode === mode) return
  if (channel === 'ambient' && activeAmbientBus?.mode === mode) return

  const prevBus = channel === 'music' ? activeMusicBus : activeAmbientBus
  const now = ctx.currentTime

  if (prevBus) {
    try {
      prevBus.gain.gain.setTargetAtTime(0.0001, now, 0.4)
      setTimeout(() => {
        for (const o of prevBus.oscs) {
          try {
            o.stop()
            o.disconnect()
          } catch {
            // Ignore
          }
        }
        prevBus.gain.disconnect()
      }, 950)
    } catch {
      // Ignore
    }
  }

  const master = ctx.createGain()
  const targetLevel = channel === 'music' ? effectiveMusicGain() : effectiveAmbientGain()
  master.gain.setValueAtTime(0.0001, now)
  master.gain.linearRampToValueAtTime(Math.max(0.0001, targetLevel), now + 1.4)
  master.connect(ctx.destination)

  const oscs: OscillatorNode[] = []
  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    osc.type = wave
    osc.frequency.setValueAtTime(f, now)
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(420 + idx * 140, now)
    osc.connect(filter)
    filter.connect(master)
    osc.start(now)
    osc.stop(now + durationSec)
    oscs.push(osc)
  })

  const bus = { oscs, gain: master, mode }
  if (channel === 'music') {
    activeMusicBus = bus
  } else {
    activeAmbientBus = bus
  }
}

export function playOpeningAmbientTheme() {
  // Warm, mysterious minor-9th suspended pad (D2, A2, E3, F3)
  startCrossfadedPad('music', 'opening_theme', [73.42, 110.0, 164.81, 174.61], 'sine', 28)
}

export function playForestMysteryAmbience() {
  startCrossfadedPad('ambient', 'forest_mystery', [98.0, 146.83, 220.0], 'triangle', 45)
}

export function playUndergroundSuspenseAmbience() {
  startCrossfadedPad('ambient', 'underground_suspense', [55.0, 82.41, 123.47], 'sine', 45)
}

export function playDiscoveryCue() {
  const level = effectiveSfxGain(0.1)
  if (level <= 0) return
  const ctx = getAudioContext()
  if (!ctx) return
  const now = ctx.currentTime
  const notes = [392.0, 493.88, 587.33, 783.99]
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now + i * 0.11)
    gain.gain.setValueAtTime(0.001, now + i * 0.11)
    gain.gain.linearRampToValueAtTime(level, now + i * 0.11 + 0.05)
    gain.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.11 + 0.85)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now + i * 0.11)
    osc.stop(now + i * 0.11 + 0.9)
  })
}

export function playInscriptionSound() {
  const level = effectiveSfxGain(0.09)
  if (level <= 0) return
  const ctx = getAudioContext()
  if (!ctx) return
  const now = ctx.currentTime
  ;[293.66, 440.0, 523.25].forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc.frequency.setValueAtTime(freq, now + i * 0.14)
    gain.gain.setValueAtTime(0.001, now + i * 0.14)
    gain.gain.linearRampToValueAtTime(level, now + i * 0.14 + 0.04)
    gain.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.14 + 0.9)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now + i * 0.14)
    osc.stop(now + i * 0.14 + 0.95)
  })
}

export function playRelicHarmonicSound() {
  const level = effectiveSfxGain(0.11)
  if (level <= 0) return
  const ctx = getAudioContext()
  if (!ctx) return
  const now = ctx.currentTime
  ;[261.63, 392.0, 523.25, 659.25, 783.99].forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now + i * 0.16)
    gain.gain.setValueAtTime(0.001, now + i * 0.16)
    gain.gain.linearRampToValueAtTime(level, now + i * 0.16 + 0.08)
    gain.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.16 + 1.8)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now + i * 0.16)
    osc.stop(now + i * 0.16 + 1.9)
  })
}

export function playWaterRestorationTheme() {
  playWaterSurgeChime()
  startCrossfadedPad('music', 'water_restored', [146.83, 220.0, 293.66, 369.99], 'sine', 12)
}

export function playChapterCompletionTheme() {
  const level = effectiveSfxGain(0.11)
  if (level <= 0) return
  const ctx = getAudioContext()
  if (!ctx) return
  const now = ctx.currentTime
  ;[293.66, 369.99, 440.0, 587.33, 739.99].forEach((freq, i) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, now + i * 0.18)
    gain.gain.setValueAtTime(0.001, now + i * 0.18)
    gain.gain.linearRampToValueAtTime(level, now + i * 0.18 + 0.08)
    gain.gain.exponentialRampToValueAtTime(0.0005, now + i * 0.18 + 2.0)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now + i * 0.18)
    osc.stop(now + i * 0.18 + 2.1)
  })
}

// A short filtered wash at the crossing. No looping source survives the scene.
export function playStreamReturn() {
  const volume = effectiveSfxGain(.09)
  if (!volume) return
  const ctx = getAudioContext()
  if (!ctx) return
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const filter = ctx.createBiquadFilter()
  filter.type = 'lowpass'
  const now = ctx.currentTime
  filter.frequency.setValueAtTime(500, now)
  filter.frequency.linearRampToValueAtTime(1800, now + 1.6)
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, now)
  gain.gain.linearRampToValueAtTime(volume, now + .65)
  gain.gain.linearRampToValueAtTime(0, now + 3)
  source.connect(filter).connect(gain).connect(ctx.destination)
  source.start()
}
