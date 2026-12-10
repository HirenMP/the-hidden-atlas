# TIDELINE — WEATHER & ENVIRONMENTAL AUDIO SYSTEM

**Stage:** Phase 6 — Stage 5E  
**Files:** `src/game/world/ForestAtmosphere.tsx`, `src/game/audioSynth.ts`, `src/game/world/ForestWorld3D.tsx`, `src/components/world/WorldHUD.tsx`

---

## 1. Weather & Atmospheric Architecture

- **Supported Weather States:**
  - **Mist / Clear (`isRaining = false`):** Warm golden-hour Mie sky dome (`#2d5446` horizon, `#0f2622` zenith, `#d8b478` solar glow), soft procedural cloud wisps, pooled 30 Hz fireflies, ground mist, and falling leaves.
  - **Light Rainfall (`isRaining = true`, toggled via HUD `.hud-btn-weather` or `[R]`):** Smoothly transitions sky dome uniforms (`SHARED_SKY_RAIN.value = 1.0`, cooler `#182c28` horizon / `#62838c` glow), attenuates directional sun intensity, enables pooled raindrop `THREE.Points` buffer (`rainRef`), and triggers procedural rainfall & distant thunder ambience.
- **Performance & Accessibility:**
  - Zero extra mesh draw calls for sky transitions (`SHARED_SKY_RAIN` module uniform).
  - Particle buffer updates throttled to 30 Hz with zero per-frame allocations (`CANOPY_BOUNCE_TINT` constant).
  - Weather toggle does not alter Rapier colliders, quest triggers, cinematics, or `tideline_forest_save_v2` persistence.

---

## 2. Procedural Environmental Audio (`audioSynth.ts`)

- **Zero-Asset Web Audio API Synthesis:**
  - **Surface-Dependent Footsteps (`playFootstep`):** Distinct frequency envelopes for `'leaves'`, `'mud'`, `'stone'`, and `'water'` triggered in `PlayerController.tsx` at speed-matched intervals (`0.27s` sprint, `0.38s` jog, `0.52s` walk).
  - **Jump Liftoff (`playJumpSound`):** Triggered cleanly on grounded/coyote jump impulse.
  - **Regional & Weather Ambience:** Procedural wind, rustling leaves, river currents, rain, thunder, and birds, controllable via HUD `.hud-btn-audio` (`toggleAudioMute()`).
