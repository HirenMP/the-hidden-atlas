# TIDELINE — CINEMATIC & AUDIO SYSTEM ARCHITECTURE
**Phase 5 Technical Specification (`src/game/cinematics/` & `src/game/audioSynth.ts`)**

---

## 1. Design Principles

- **Single WebGL Context:** Cinematics run inside the existing `ForestWorld3D` and `SunkenWaterGateTemple3D` `<Canvas>` instances, reusing all loaded GLTF models, PBR textures, and shaders with zero duplicate scene creation.
- **Exclusive Camera Ownership:** When `isCinematicActive` is `true`, `<ThirdPersonCamera disabled={true} />` yields control cleanly and `<PlayerController controlsLocked={true} />` disables locomotion. Upon completion or skip, `ThirdPersonCamera` re-initializes smoothly behind the explorer with zero camera fighting.
- **Throttled UI Bridge:** `CinematicCamera.tsx` runs camera interpolation at native display refresh rate in `useFrame` while throttling React overlay updates (`elapsedSec`, subtitles, banners) to ~11 Hz or discrete cue boundaries.

---

## 2. Module Breakdown

| Module | Responsibility |
|---|---|
| `cinematicTypes.ts` | Keyframe, subtitle, audio cue, animation event, and title banner interfaces |
| `CinematicManager.ts` | Pure frame evaluator (`evaluateCinematicFrame`) with cubic ease-in-out / ease-out / linear interpolation and one-shot cue tracking |
| `cinematicData.ts` | Authored sequences: `opening_prologue`, `temple_entrance`, `temple_restoration`, `sanctum_relic_memory`, `forest_return_epilogue` |
| `CinematicCamera.tsx` | R3F frame driver updating `camera.position` & `camera.lookAt` and dispatching `audioSynth` cues |
| `CinematicOverlay.tsx` | 16:9 letterbox, smooth black fade curtain, chapter title banners, Expedition Notes & Relic Memory cards, synchronized subtitles, Pause/Resume, and Skip `[ESC]` |
| `Cinematic.css` | Gold, deep forest green, and muted cyan adventure presentation + reduced-motion support |

---

## 3. Procedural Cinematic Audio (`src/game/audioSynth.ts`)

- **Autoplay-Safe Web Audio:** Lazy `AudioContext` initialization and automatic resume on user gesture.
- **Independent Channel Gain & Persistence (`tideline_audio_prefs_v1`):**
  - `masterVolume`, `musicVolume`, `ambientVolume`, `sfxVolume`
  - `subtitleSize` (`small | medium | large`)
  - `reducedMotion` (`boolean`)
- **Crossfaded Themes & Cues:**
  - `playOpeningAmbientTheme()`, `playForestMysteryAmbience()`, `playUndergroundSuspenseAmbience()`, `playWaterRestorationTheme()`
  - `playDiscoveryCue()`, `playInscriptionSound()`, `playRelicHarmonicSound()`, `playChapterCompletionTheme()`
