# TIDELINE — THE LOST CIVILIZATION
## PHASE 6 — STAGE 4B QA RESULTS: THE FORGOTTEN RUINS

**Tagline:** *Every river remembers.*  
**Baseline Checkpoint:** `10a7121`  
**Test Hardware:** AMD Radeon 740M Graphics (Direct3D11, Chromium WebGL2, 1280×720)  
**Lint & Build:** `oxlint` (0 warnings, 0 errors across 67 files), `tsc -b && vite build` (PASS)

---

## 1. Subsystem Verification Summary

| Subsystem | Status | Details |
|---|---|---|
| **A. Gateway of Ancients** | **PASS** | Twin stone arches (`GATEWAY_ANCIENTS_POS_3D`), 4 guardian pillars, stone stairs, lanterns, unobstructed passage (`0` sidesteps) |
| **B. Forgotten Streets** | **PASS** | Paved stone avenue (`FORGOTTEN_STREETS_POS_3D`), flanking ruined walls, courtyard, broken pillars, stairs, historical stela |
| **C. Hall of Ancient Guardians** | **PASS** | Circular ceremonial courtyard (`GUARDIANS_HALL_POS_3D`), 4 guardian monoliths, 2 fallen columns, glowing historical record stela |
| **D. Temple of Currents** | **PASS** | Archway, walkable bridge (`currentsBridge`), distribution basin, and water channel (`forgotten-currents-channel`) |
| **E. Silent Reservoir Entrance** | **PASS** | Preserved `RESERVOIR_POS_3D` & `site_silent_reservoir`, grand north staircase, monumental portal arch, 2 glyph stelae, dormant vault door |
| **F. Lost City Overlook** | **PASS** | Elevated southern ridge terrace (`LOST_CITY_OVERLOOK_POS_3D`, `7.2m`), panoramic view across entire city & distant Aqueduct |
| **Region Lighting & Fog Blending** | **PASS** | Warm golden-stone sun highlights (`#ffebb8`, `1.08×`) smoothly lerped on entering `forgotten_ruins` (`ForestAtmosphere.tsx`) |
| **Cinematic Discoveries & Codex** | **PASS** | All 6 skippable viewpoints & 6 Codex entries (`codex_gateway_ancients` .. `codex_lost_city_overlook`) verified |
| **Interactive Map & Save Integrity** | **PASS** | All landmarks charted, `42` Fog-of-War cells revealed, `tideline_forest_save_v2` persisted, Chapter 3 NOT prematurely completed |
| **Browser Runtime Stability** | **PASS** | `0` console errors, `0` page errors, `0` failed requests |

---

## 2. Performance Benchmarks (AMD Radeon 740M, 1280×720)

| Route / Preset | Avg FPS | Avg Frame Time | p95 Frame Time | Max Frame Time | 1% Low FPS | Memory (Heap) |
|---|---|---|---|---|---|---|
| **Forgotten Ruins Exploration (Medium, No Video, 180 frames)** | **31 FPS** | 32.69 ms | 50.0 ms | 66.8 ms | **15 FPS** | 258 MB |
| **Forgotten Ruins Exploration (Medium, Video On, 180 frames)** | **28 FPS** | 35.20 ms | 66.8 ms | 100.0 ms | **12 FPS** | 228 MB |

---

## 3. Automated Test Suite Results

- `npm run lint` (`oxlint`): **PASS** (0 warnings, 0 errors)
- `npm run build` (`tsc -b && vite build`): **PASS**
- `test-phase1.mjs`: **PASS**
- `test-phase2.mjs`: **PASS**
- `test-phase3.mjs`: **PASS** (36 chunks, 2,526 solid trees, `1.45m` min gap)
- `test-j-shadow-thicket.mjs` (Stage 4A regression): **PASS** (`0` sidesteps across all Shadow Thicket landmarks, 0 errors)
- `test-k-forgotten-ruins.mjs`: **PASS** (both without video and `--video`, 0 errors)

---

## 4. Captured Stage 4B Artifacts

- **Full Continuous Gameplay Recording:**
  - `C:\Users\kk075\.gemini\antigravity\brain\acced5bd-0d77-44be-a265-5f3f06c3f19d\scratch\qa-suite\out\tideline-stage4b-forgotten-ruins.webm`
- **Screenshots (`scratch/qa-suite/out/`):**
  - `stage4b-01-gateway-of-ancients.png` through `stage4b-12-world-map.png`
