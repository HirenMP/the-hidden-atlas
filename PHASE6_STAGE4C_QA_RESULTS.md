# TIDELINE — PHASE 6 STAGE 4C QA RESULTS
**Stage:** Phase 6 — Stage 4C: The Cloudspire Ridge & Cinematic Mountain Exploration  
**Target GPU / Resolution:** `ANGLE (AMD, AMD Radeon 740M Graphics (0x00001901) Direct3D11 vs_5_0 ps_5_0, D3D11)` @ `1280×720`  
**Build & Lint:** `npm run lint` (`oxlint`: 0 warnings, 0 errors on 67 files) · `npm run build` (`tsc -b && vite build` clean)

---

## 1. Subsystem Status Summary

| Subsystem | Status | Notes / Verification |
|---|---|---|
| Cloudspire Ridge Terrain & Mountain Cliffs | **PASS** | Smooth alpine ascent (`Ascending Wilds` → `Crown of Cloudspire` @ `19.2m`), carved ravine under Bridge of Winds, Skyfall cliff wall (`skyCliffNorthFade` keeps north trail open), softened plunge pool (`-1.45m`). |
| Bridge of Winds Physics & Bidirectional Traversal | **PASS** | `PlayerController.tsx` `onElevatedStructure` fix skips phantom ravine slope blocking (`groundHit.groundY > terrainY + 0.35`); flush `innerR: 13.5` approach plateaus; widened `2.8m` deck & `1.8m` rails. Verified `0` sidesteps eastbound (`4–6` steps) and westbound (`5` steps). |
| Skyfall Cascade & Cloudspire Mountain Stream | **PASS** | `cloudspire-mountain-stream` flows north-south beneath Bridge of Winds; `cloudspire-skyfall-cascade` plunge pool & `12.6m` waterfall curtain render cleanly. |
| Hollow Peak Mountain Cave | **PASS** | `hollowCaveArch` rotated (`Math.PI / 2`) with widened flanking mossy rock mounds (`±3.2m`), open cave interior, glowing cyan stela, and lantern. |
| Celestial Observatory & Crown of Cloudspire | **PASS** | 6-pillar stone terrace with cyan/bronze astronomical rings + summit terrace (`CROWN_OF_CLOUDSPIRE_POS_3D`) + working summit panorama cinematic (`viewpoint_crown_of_cloudspire`). |
| Story Cinematics & Codex (`Test-H`) | **PASS** | Fixed `CinematicCamera.tsx` `dt` clamp (`0.25s`) & immediate card push; removed 12 duplicate Codex entries in `storyData.ts` (`0` React duplicate-key warnings). |
| World Streaming & 36-Chunk Determinism (`test-phase3`) | **PASS** | 36 deterministic 120m chunks, 2,532 solid trees, minimum obstacle gap `1.45m`. |
| Interactive Map, Fog of War & 6 Viewpoints (`Test-L`) | **PASS** | All 6 Cloudspire viewpoints + 6 Codex entries unlocked; 40 fog cells charted; `tideline-stage4c-cloudspire-ridge.webm` recorded cleanly. |
| Performance & Frame-Time Consistency (`Test-F` & 6-Region Bench) | **PASS** | `Test-F` passed (`Low: 35–36 FPS`, `puzzleTransition settled p95: 99.8ms`). Cloudspire Ridge: `35 FPS` (`28.95ms` avg, `50.1ms` p95, `15` 1% low FPS) with `--video`, `36 FPS` (`28.1ms` avg, `83.2ms` p95) without video. Temple: `60 FPS` (`16.53ms` avg, `59` 1% low FPS). |

---

## 2. Stage 4C E2E & Regression Results

- **`test-phase1.mjs`:** PASS
- **`test-phase2.mjs`:** PASS
- **`test-phase3.mjs`:** PASS (`36` chunks, `2,532` solid trees, min gap `1.45m`)
- **`test-a-graphics.mjs`:** PASS (`43,086ms`, `0` errors)
- **`test-b-movement.mjs`:** PASS (`41,698ms`, walk `11.2`, run `25.5`, sprint `38.5`)
- **`test-c-physics.mjs`:** PASS (`42,584ms`, tent slide + slope recovery + Rapier checks)
- **`test-d-camera.mjs`:** PASS (`29,962ms`, yaw/pitch/zoom/obstruction)
- **`test-e-gameplay.mjs`:** PASS (`66,570ms`, `0` sidesteps, `300 XP` save/reload persistence)
- **`test-f-performance.mjs`:** PASS (`144,091ms`, `Low: 35–36 FPS`, `Med: 22–23 FPS`, `puzzleTransition settled: 24 FPS, 99.8ms p95`)
- **`test-g-temple.mjs`:** PASS
- **`test-h-story-cinematics.mjs`:** PASS (`83,498ms`, `templePerf: 60 FPS, 16.53ms avg, 59 1% low FPS`, `0` console errors)
- **`test-i-world-expansion.mjs`:** PASS (`171,388ms`, `48 FPS`, `20.65ms avg`, `33.4ms p95`, `28` 1% low FPS, `57` fog cells)
- **`test-j-shadow-thicket.mjs`:** PASS
- **`test-k-forgotten-ruins.mjs`:** PASS
- **`test-stage2-showcase.mjs`:** PASS (`52,971ms`, `26 FPS`, `38.7ms avg`)
- **`test-l-cloudspire-ridge.mjs --video`:** PASS (`131,094ms`, `35 FPS`, `28.95ms avg`, `50.1ms p95`, `67.3ms max`, `15` 1% low FPS, `263 MB / 351 MB`, `40` fog cells, all 6 Cloudspire viewpoints, `0` errors)

---

## 3. Cloudspire Ridge Screenshot & Video Inventory

- **Gameplay Video:** `scratch/qa-suite/out/tideline-stage4c-cloudspire-ridge.webm`
- **Screenshots (`stage4c-01` .. `stage4c-13`):**
  1. `stage4c-01-cloudspire-entrance.png` — Ascending Wilds entrance & prompt
  2. `stage4c-02-dense-mountain-forest.png` — Alpine pine/fir woodland
  3. `stage4c-03-winding-uphill-trail.png` — Uphill mountain switchback
  4. `stage4c-04-mountain-cliffs.png` — Ravine & mountain cliffs
  5. `stage4c-05-bridge-of-winds.png` — Bridge of Winds west approach, piers, ropes & prompt
  6. `stage4c-06-explorer-crossing-bridge.png` — Eastbound crossing & ravine
  7. `stage4c-07-skyfall-cascade.png` — Skyfall Cascade overlook & prompt
  8. `stage4c-08-waterfall-plunge-pool.png` — Waterfall plunge pool
  9. `stage4c-09-hollow-peak-cave.png` — Open Hollow Peak grotto arch & interior stela
  10. `stage4c-10-celestial-observatory.png` — Celestial Observatory terrace & glowing rings
  11. `stage4c-11-crown-of-cloudspire.png` — Crown of Cloudspire summit terrace
  12. `stage4c-12-panoramic-view.png` — Summit Panorama cinematic overlooking the Forgotten Basin
  13. `stage4c-13-world-map.png` — Interactive World Map with Cloudspire Ridge & fog-of-war charted
