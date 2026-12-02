# TIDELINE — THE LOST CIVILIZATION
## PHASE 6 STAGE 3 QA RESULTS: OPEN-WORLD EXPANSION, DROWNED VALLEY, INTERACTIVE MAP & FOG OF WAR

**Tagline:** *Every river remembers.*  
**Baseline Checkpoint:** `949382c`  
**Test Hardware:** AMD Radeon 740M Graphics (Direct3D11, Chromium WebGL2, 1280×720)  
**Lint & Build:** `oxlint` (0 warnings, 0 errors across 67 files), `tsc -b && vite build` (PASS)

---

## 1. Stage 2 Defect Resolutions Verified

1. **Emerald Cascade Waterfall Geometry (`ForestWater.tsx`, `WorldCoords.ts`, `WorldChunkManager.ts`):**
   - Adjusted eastern cliff recession behind `x = 160` so the waterfall curtain no longer intersects the rounded cliff slope.
   - Corrected waterfall curtain placement/tilt, mist particle system (`cascadeMistRef`), and tributary Euler rotation (`[-Math.PI / 2, 0, 0.24]`).
   - Added 7 natural cliff and shoreline boulders with `canPlaceSolid` (`>= 1.45m` minimum capsule clearance).
2. **Drowned Valley Landmarks Visual Polish (`AncientRuins.tsx`, `ForestWater.tsx`):**
   - Framed the **Hidden Waterfall Cave** with natural mossy rock grotto mounds (`dodecahedronGeometry` with shared `mossyStoneMat`).
   - Anchored the **Drowned Valley Stone Bridge** piers into the outlet riverbed (`bridgeY - 0.15`).
   - Elevated the **Flooded Aqualith Settlement** lagoon water plane relative to the carved basin (`getTerrainHeight3D(...) + 0.12`).

---

## 2. Implemented Stage 3 Systems

- **Expanded 600m × 600m Basin (`TERRAIN_SIZE_3D = 600`, `PLAYABLE_HALF_EXTENT_3D = 285`):** `570m × 570m` traversable area (~2.98× Phase 1–5 footprint) at `240 × 240` heightfield/terrain resolution (`2.5m` cell spacing), preserving `(0, 0) = (1200, 1200)` and all Phase 1–5 mission coordinates.
- **Six-Region World Architecture (`src/game/world/worldRegions.ts`):**
  - Completed in Stage 3: `verdant_woods`, `shadow_thicket`, `forgotten_ruins`, `drowned_valley`.
  - Stage 4 placeholders: `abyssal_wilds`, `cloudspire_ridge` (northern foothills sculpted at `z < -180`).
  - Region-weighted procedural tree species distribution (`oak`, `broadleaf`, `pine`, `fir`) across 36 deterministic `120m` chunks (`2,508` solid trees).
  - **25m Collider Streaming Hysteresis (`ForestVegetation.tsx`):** Mounts trunk/rock Rapier colliders at `<= 145m` and unloads at `> 170m`.
- **Drowned Valley Landmarks, Viewpoints & Codex:**
  - `viewpoint_drowned_overlook` (`DROWNED_OVERLOOK_POS_3D`), `viewpoint_waterfall_cave` (`WATERFALL_CAVE_POS_3D`), `viewpoint_flooded_settlement` (`FLOODED_SETTLEMENT_POS_3D`), `viewpoint_drowned_panorama` (`DROWNED_PANORAMA_POS_3D`), plus Codex entries `codex_emerald_cascade`, `codex_waterfall_cave`, `codex_flooded_settlement`.
- **Interactive Archaeological Field Chart & Fog of War (`[M]`, `InteractiveWorldMap.tsx`, `MiniMap.tsx`, `App.tsx`):**
  - 30m × 30m Fog-of-War cells revealed within 45m of the explorer, synced across `InteractiveWorldMap` and `MiniMap`.
  - Pan, zoom, 6-region selector, marker filters, custom waypoint placement/removal, and save persistence in `tideline_forest_save_v2` (`SAVE_VERSION = 4`, `WorldExpansionSaveData`).

---

## 3. Automated Test Suite Results

| Test Suite | Scope | Status | Key Metrics / Notes |
|---|---|---|---|
| `npm run lint` (`oxlint`) | All 67 source files | **PASS** | 0 warnings, 0 errors |
| `npm run build` (`tsc -b && vite build`) | Full TypeScript + Vite bundle | **PASS** | Built in 1.32s |
| `test-phase1.mjs` | 2D collision, camera, proximity, puzzle | **PASS** | All 5 checks passed |
| `test-phase2.mjs` | Quest lifecycle, idempotency, save/load | **PASS** | All 6 checks passed |
| `test-phase3.mjs` | `WorldCoords`, Rapier heightfield, 36 chunks | **PASS** | 2,508 trees, min gap `1.45m` |
| `test-a-graphics.mjs` | WebGL2, 17 GLBs, HUD, presets | **PASS** | 0 errors |
| `test-b-movement.mjs` | Walk, run, sprint, jump, stamina | **PASS** | 0 errors |
| `test-c-physics.mjs` | Tent collision, slopes, `KeyH` recovery | **PASS** | 0 errors |
| `test-d-camera.mjs` | Pitch, zoom, high-angle, obstruction | **PASS** | 0 errors |
| `test-e-gameplay.mjs` | Sunken Gate discovery, puzzle, XP/relic | **PASS** | Rank 2, 300 XP, 1/3 Aquifers |
| `test-f-performance.mjs` | Low/Med/High presets + puzzle return | **PASS** | Low 53 FPS, Med 28–40 FPS, settled return 30 FPS (`66.7ms` p95) |
| `test-g-temple.mjs` | Full Sunken Water Gate temple loop | **PASS** | **60 FPS avg, 60 FPS 1% low**, 0 errors |
| `test-h-story-cinematics.mjs` | Opening prologue, cinematics, Codex | **PASS** | 60 FPS temple, 0 errors |
| `test-stage2-showcase.mjs` | Showcase corridor & Emerald Cascade | **PASS** | 34 FPS avg (`50.0ms` p95), 0 errors |
| `test-i-world-expansion.mjs` | Base Camp → Drowned Valley, `[M]` map, waypoints, fog, reload | **PASS** | **40 FPS avg (`25.05ms`)** with video on / **31 FPS (`31.85ms`)** without; 57 fog cells revealed; 0 errors |

---

## 4. Captured Stage 3 Artifacts

- **Gameplay Video (Continuous Base Camp → Drowned Valley Journey):**
  - `C:\Users\kk075\.gemini\antigravity\brain\acced5bd-0d77-44be-a265-5f3f06c3f19d\scratch\qa-suite\out\tideline-stage3-world-expansion.webm`
- **Screenshots (`scratch/qa-suite/out/`):**
  - `stage3-01-verdant-woods-start.png` — Starting region at Explorer Base Camp
  - `stage3-02-interactive-world-map.png` — Interactive World Map (`[M]`), 6 region chips, Fog-of-War & custom waypoint placement
  - `stage3-03-drowned-valley-overlook.png` — Continuous arrival at Drowned Valley Overlook
  - `stage3-04-emerald-cascade-viewpoint.png` — Emerald Cascade Waterfall panoramic viewpoint cinematic
  - `stage3-05-waterfall-cave.png` — Hidden Waterfall Cave mossy rock grotto & Aqualith Hydro-Shrine
  - `stage3-06-drowned-bridge.png` — Drowned Valley Stone Bridge crossing
  - `stage3-07-flooded-settlement.png` — Flooded Aqualith Settlement & lagoon water
  - `stage3-08-map-fog-revealed.png` — Revealed Fog-of-War trail (`16% Charted`) & discovered regions
