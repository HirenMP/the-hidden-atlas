# TIDELINE — THE LOST CIVILIZATION
## PHASE 6 — STAGE 4A QA RESULTS: THE SHADOW THICKET & WHISPERING AQUEDUCT

**Tagline:** *Every river remembers.*  
**Baseline Checkpoint:** `de6eaec`  
**Test Hardware:** AMD Radeon 740M Graphics (Direct3D11, Chromium WebGL2, 1280×720)  
**Lint & Build:** `oxlint` (0 warnings, 0 errors across 67 files), `tsc -b && vite build` (PASS)

---

## 1. Subsystem Verification Summary

| Subsystem | Status | Details |
|---|---|---|
| **Shadow Thicket Environment** | **PASS** | Dense broadleaf/oak canopy (`shadowGroveCoords`), exposed roots, muddy trail (`SHADOW_THICKET_TRAIL_3D`), mossy cliffs, no floating vegetation or broken meshes |
| **Giant Root Tunnel** | **PASS** | Aligned along trail (`rotation={[0, 1.25, 0]}`), unobstructed passage (`0` sidesteps), lantern/firefly lighting |
| **Whispering Ravine & Stream** | **PASS** | Carved ravine (`-2.2m`), tributary stream (`shadow-thicket-stream`) flowing cleanly inside carved bed (`yExtraOffset = -1.55m`), no floating water |
| **Whispering Aqueduct Exterior** | **PASS** | 5-arch span (`AQUEDUCT_POS_3D`), elevated flume water, collapsed northern debris, maintenance stairs, 2 glyph stelae, hidden maintenance alcove, sealed future hydraulic chamber |
| **Aqueduct Overlook & Hidden Forest Cave** | **PASS** | Terrace at `(70, -72)` walkable from all sides (`0.15m` step), viewpoint prompt active (`!canInteract`), mossy rock grotto & spring pool at `(86, -92)` |
| **Region Lighting & Fog Blending** | **PASS** | Smooth `useFrame` lerp of fog color/near/far, hemisphere bounce, and directional sun intensity across region boundaries (`ForestAtmosphere.tsx`) |
| **Cinematic Discoveries & Codex** | **PASS** | All 5 viewpoints (`viewpoint_shadow_thicket_entrance`, `viewpoint_giant_root_tunnel`, `viewpoint_whispering_ravine`, `viewpoint_aqueduct_overlook`, `viewpoint_hidden_forest_cave`) & 4 Codex entries verified |
| **Interactive Map & Minimap Sync** | **PASS** | Shadow Thicket landmarks, viewpoints, Fog-of-War (`33` cells revealed on journey), and `tideline_forest_save_v2` persistence verified |
| **Story & Quest Integrity** | **PASS** | `site_whispering_aqueduct` discovery does NOT falsely complete Chapter 2 or mark aqueduct restored |
| **Browser Runtime Stability** | **PASS** | `0` console errors, `0` page errors, `0` failed requests |

---

## 2. Performance Benchmarks (AMD Radeon 740M, 1280×720)

| Route / Preset | Avg FPS | Avg Frame Time | p95 Frame Time | Max Frame Time | 1% Low FPS | Memory (Heap) |
|---|---|---|---|---|---|---|
| **Shadow Thicket Exploration (Medium, No Video, 180 frames)** | **32 FPS** | 31.64 ms | 49.9 ms | 66.9 ms | 15 FPS | 312 MB |
| **Shadow Thicket Exploration (Medium, Video On, 180 frames)** | **30 FPS** | 33.29 ms | 66.7 ms | 100.1 ms | 12 FPS | 269 MB |
| **Forest Interior (Low Preset, Test-F)** | **58 FPS** | 17.22 ms | 19.8 ms | 33.6 ms | 30 FPS | 243 MB |
| **Forest Interior (Medium Preset, Test-F)** | **28 FPS** (`39 FPS` pill) | 35.95 ms | 50.1 ms | 83.5 ms | 12 FPS | 199 MB |
| **Puzzle Return Settled (Medium, Test-F)** | **28 FPS** | 35.91 ms | 50.0 ms | 50.3 ms | 20 FPS | 260 MB |
| **Sunken Water Gate Temple (Test-G)** | **60 FPS** | 16.54 ms | 16.8 ms | 16.9 ms | 59 FPS | 186 MB |
| **Drowned Valley Showcase (Test-Stage2)** | **34 FPS** | 29.36 ms | 33.4 ms | 36.7 ms | 30 FPS | 253 MB |

---

## 3. Automated Test Suite Results

- `npm run lint` (`oxlint`): **PASS** (0 warnings, 0 errors)
- `npm run build` (`tsc -b && vite build`): **PASS**
- `test-phase1.mjs`: **PASS**
- `test-phase2.mjs`: **PASS**
- `test-phase3.mjs`: **PASS** (36 chunks, 2,519 solid trees, `1.45m` min gap)
- `test-a-graphics.mjs` through `test-f-performance.mjs`: **PASS** (0 errors)
- `test-g-temple.mjs`: **PASS** (0 errors)
- `test-h-story-cinematics.mjs`: **PASS** (0 errors)
- `test-stage2-showcase.mjs`: **PASS** (0 errors)
- `test-i-world-expansion.mjs`: **PASS** (`46 FPS` avg, `33.5ms` p95, `50.0ms` max, `20 FPS` 1% low, 0 errors)
- `test-j-shadow-thicket.mjs`: **PASS** (both without video and `--video`, 0 errors)

---

## 4. Captured Stage 4A Artifacts

- **Full Continuous Gameplay Recording (Verdant Woods → Shadow Thicket):**
  - `C:\Users\kk075\.gemini\antigravity\brain\acced5bd-0d77-44be-a265-5f3f06c3f19d\scratch\qa-suite\out\tideline-stage4a-shadow-thicket.webm`
- **Screenshots (`scratch/qa-suite/out/`):**
  - `stage4a-01-shadow-thicket-entrance.png`
  - `stage4a-02-giant-root-tunnel.png`
  - `stage4a-03-dense-forest-interior.png`
  - `stage4a-04-whispering-ravine.png`
  - `stage4a-05-whispering-aqueduct.png`
  - `stage4a-06-explorer-beside-ruins.png`
  - `stage4a-07-aqueduct-overlook.png`
  - `stage4a-08-aqueduct-panorama.png`
  - `stage4a-09-hidden-forest-cave.png`
  - `stage4a-10-world-map.png`
