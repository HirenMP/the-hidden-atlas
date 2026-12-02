# TIDELINE — QA TEST RESULTS REPORT
**Phase:** 3.2 Modular QA Recovery & Verification  
**Date:** 2026-11-30  
**GPU / Environment:** AMD Radeon 740M (Direct3D11 / ANGLE), 1280x720, Chrome (WebGL2)  
**Dev Server:** Vite v8.3.5 on `http://localhost:5173/`

---

## Executive Summary

| Test Suite | Target Area | Status | Key Metric / Verification | Console / Page Errors |
|---|---|---|---|---|
| **Test A** | 3D Graphics & Assets | **PASS** | 17 GLBs intact, WebGL2 OK, no bad meshes, no NaN/Inf vertices | 0 errors |
| **Test B** | Character Movement & Controls | **PASS** | Walk: 6.7, Run: 23.3, Sprint: 40.7, Jump Advance: 31.8, Stamina drain & regen | 0 errors |
| **Test C** | Rapier 3D Physics & Collisions | **PASS** | Tent blocked slide: 26.9, Forest slope traversal: 96.9, `[H]` recovery functional | 0 errors |
| **Test D** | Third-Person Camera & Angles | **PASS** | Orbit yaw: 6°→-65°→6°, Pitch, Zoom (3.8m–14m), High-angle [V], Raycast recovery | 0 errors |
| **Test E** | End-to-End Gameplay & Saves | **PASS** | Waypoint nav (48 steps), Site discovery, Puzzle solved, Rank 2 / 300 XP awarded, Journal updated, Save persisted on reload | 0 errors |
| **Test F** | Hardware Performance Benchmark | **PASS** | Low: 40–49 FPS / 61–115 dc; Medium: 28–33 FPS / 215–287 dc; Settled return p95: 83.4ms | 0 errors |
| **Test G** | Phase 4 Ancient Temple Exploration | **PASS** | Forest approach, smooth subterranean transition, stela reading, hydraulic console & puzzle solve, water surge & gate opening, talisman relic retrieval, 60 FPS locked, surface return & save persistence | 0 errors |

---

## Detailed Test Breakdown

### Test G: Phase 4 Ancient Temple Exploration (The Sunken Water Gate)
- **Status:** PASS (Duration: 63.8s)
- **Target Subsystem:** Subterranean 3D Architecture, Rapier Sloped Ramps, Twin Sluice Channels, Hydraulic Conduit Alignment, Interactive Epigraphy, and Quest Progression
- **Hardware Telemetry:**
  - GPU: AMD Radeon 740M (Direct3D11 / ANGLE)
  - Resolution: 1280 × 720
  - Frame sample (120 frames): **60 FPS** (16.55 ms avg frame time, 58 FPS 1% low, 17.0 ms p95)
  - Memory: 193 MB used / 305 MB allocated heap
- **Gameplay Flow Validated:**
  1. Forest approach from campsite to The Sunken Water Gate entrance at the riverbank.
  2. Proximity triggers `[E] INVESTIGATE RUIN` and Mission Dossier drawer.
  3. Clicking `DESCEND & ALIGN CONDUITS` smoothly fades into the subterranean 3D temple environment without scene reloads.
  4. Explorer starts on the entrance landing, holding their lantern with warm dynamic illumination.
  5. Player navigates to the Vestibule Inscription Stela and reads the *Chronicles of the High Tide Sluice*.
  6. Player descends the Grand Stairs (navigated via custom sloped Rapier ramp collider) into the Hypostyle Hall.
  7. Player operates the central Hydraulic Console dais, opening the 5x5 water routing matrix.
  8. 5x5 conduit matrix solved, releasing water into the subterranean sluice.
  9. Automatic transition to 3D scene: water surges with caustic light, stone grinding audio plays, and the monumental water gate raises upward.
  10. Objective updates: "Sanctum Awakened · Inner Chamber Accessible".
  11. Player walks through the opened gate into the semicircular Inner Sanctum.
  12. Player examines the floating *Verdant Sluice Talisman* relic and secures it into their inventory.
  13. 300 XP and Rank 2 awarded; quest *The Awakening of the Sluice* marked COMPLETED; next quest *Whispers Across the Chasm* unlocked.
  14. Player returns to the forest surface via the `Surface [Exit]` HUD action, seamlessly reappearing at the riverbank with water flowing.
  15. Save persistence verified: full page reload retains Rank 2, 300 XP, 1/3 Aquifers restored, and completed quest state in the Ancient Journal `[J]`.
- **Artifacts Generated:**
  - `test-g-01-forest-temple-entrance.png`
  - `test-g-02-temple-entrance-landing.png`
  - `test-g-03-temple-inscription.png`
  - `test-g-04-temple-hydraulic-console.png`
  - `test-g-05-temple-water-restored.png`
  - `test-g-06-inner-sanctum-relic.png`
  - `test-g-07-return-to-forest.png`
  - `test-g-08-journal-completed.png`
  - `tideline-temple-qa.webm` (Full recorded Phase 4 gameplay video)
- **Output JSON:** `out/test-g-ancienttemple.json`

### Test A: 3D Graphics & Environment Geometry
- **Status:** PASS
- **Verified Assets:** 17 GLB models verified finite bounds and valid geometry:
  - Oak Hero Tree (`oak_autumn_02.glb` ~9,747 tris)
  - Broadleaf Canopy Tree (`pachira_aquatica_01.glb` ~10,022 tris)
  - Shrub Dense (`shrub_dense_03.glb` ~3,392 tris)
  - Ground flora, ancient arches, columns, fallen logs, firepit, lantern
- **Artifacts Generated:**
  - `test-a-01-campsite.png`
  - `test-a-02-dense-forest.png`
  - `test-a-03-explorer-ground.png`
- **Output JSON:** `out/test-a-graphics.json`

### Test B: Character Locomotion & Physics Motion
- **Status:** PASS (Duration: 21.3s)
- **Telemetry:**
  - `walkDist`: 6.7 grid units (walk mode `[C]` + W for 900ms)
  - `runDist`: 23.3 grid units (default run W for 900ms)
  - `sprintDist`: 40.7 grid units (sprint `ShiftLeft` + W for 1100ms)
  - `turnDist`: 16.3 grid units (strafe turning KeyD)
  - `jumpAdvance`: 31.8 grid units (jump during sprint)
  - `stamina`: 100% (after walk) → 82% (sprinting) → 91% (regenerated)
- **Artifacts Generated:**
  - `test-b-jump-midair.png`
- **Output JSON:** `out/test-b-movement.json`

### Test C: Rapier 3D RigidBody & Slope Physics
- **Status:** PASS (Duration: 18.2s)
- **Telemetry:**
  - `tentBlockedSlide`: 26.9 (character slides along tent collider without clipping through)
  - `netForestSlopeMove`: 96.9 (climbs and descends sloped forest terrain smoothly)
  - `unstuckRecovery`: Verified functional with `[H]` key
- **Artifacts Generated:**
  - `test-c-01-tent-collision.png`
  - `test-c-02-forest-slopes.png`
- **Output JSON:** `out/test-c-physics.json`

### Test D: Camera Raycast & Angle Controls
- **Status:** PASS (Duration: 23.4s)
- **Telemetry:**
  - Orbit Yaw: 6.0° → -65.0° → 6.0°
  - Zoom Extents: In ~3.8m, Out ~14.0m
  - High-Angle Scouting Mode: Toggle `[V]` functional
  - Obstruction Raycast: Smoothly dollies forward when blocked by canopy/geometry and recovers
- **Artifacts Generated:**
  - `test-d-01-pitch.png`
  - `test-d-02-zoom-in.png`
  - `test-d-03-zoom-out.png`
  - `test-d-04-high-angle.png`
  - `test-d-05-obstruction-follow.png`
- **Output JSON:** `out/test-d-camera.json`

### Test E: End-to-End Quest, Puzzle & Save Hydration
- **Status:** PASS (Duration: 44.2s)
- **Flow Validated:**
  1. Spawns at Camp (480, 480) with Rank 1, 0 XP, 0/3 Aquifers
  2. Autonomous navigation following compass heading to Sunken Gate (-98, -109.2)
  3. Site proximity triggers discovery toast and unlocks "The Sunken Gate"
  4. Player interacts via `[E]`, opening Mission Dossier
  5. Enters conduit alignment puzzle, tiles rotated to complete flow
  6. Water gate restored, unlocks Ancient Aqueduct Conduit
  7. State updated: Rank 2, 300 XP, 1/3 Aquifers restored
  8. Quest Journal `[J]` displays COMPLETED with rewarded relic
  9. Page reload triggers save hydration: Rank 2, 300 XP, 1/3 Aquifers fully preserved
- **Artifacts Generated:**
  - `test-e-01-discovery.png`
  - `test-e-02-puzzle.png`
  - `test-e-03-completion.png`
  - `test-e-04-journal.png`
  - `tideline-gameplay-qa.webm` (Full recorded end-to-end gameplay video, ~12 MB)
- **Output JSON:** `out/test-e-gameplay.json`

### Test F: Performance & Latency Benchmark
- **Status:** PASS (Duration: 92.7s)
- **GPU:** AMD Radeon 740M (Direct3D11 / ANGLE)
- **Summary:**
  - Low Quality: 40–49 FPS (61–115 draw calls)
  - Medium Quality: 28–33 FPS (215–287 draw calls)
  - High Quality: 19–21 FPS (1–363 draw calls)
  - Puzzle-to-3D return transition settled p95: 83.4 ms (target < 100 ms)
- **Artifacts Generated:**
  - `test-f-performance-end.png`
- **Output JSON:** `out/test-f-performance.json`
