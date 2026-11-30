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

---

## Detailed Test Breakdown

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
