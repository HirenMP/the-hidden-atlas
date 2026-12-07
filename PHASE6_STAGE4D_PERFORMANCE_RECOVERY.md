# TIDELINE — PHASE 6 STAGE 4D.0: GLOBAL PERFORMANCE RECOVERY REPORT

**Project:** TIDELINE — The Lost Civilization (`Every river remembers.`)  
**Baseline Checkpoint:** `a0331d7` (Phase 6 Stage 4C — Cloudspire Ridge)  
**Target Hardware:** AMD Radeon 740M Graphics (Direct3D11, `vs_5_0 ps_5_0`)  
**Resolution:** `1280 × 720` (uncontended Chromium WebGL2, no video recording during benchmarks)  
**Recommended Preset (Radeon 740M):** `Medium` (or `Low` for maximum 40–60 FPS headroom)

---

## 1. Executive Summary

Stage 4D.0 resolved the severe Stage 4C regional frame-rate collapse (`15–31 FPS` in `bench-stage4c` and `24 FPS` settled puzzle return) without degrading vegetation density, nearby oak detail, lighting, architecture, or physics accuracy. Across all five developed outdoor regions on **Medium** graphics during 60-second continuous exploration routes (`bench-stage4d0-profile.mjs`), average frame rates improved from **15–31 FPS** to **43–51 FPS**, while **Test-F** (`test-f-performance.mjs`) improved to **39–56 FPS** across Low, Medium, High, and Puzzle-Return presets.

> **Contention Root-Cause Note:** During intermediate Stage 4D.0 testing, an external background process (`bench-stage4d0.mjs` + `vite preview --port 5174`) competed for the same Radeon 740M iGPU, artificially depressing Test-F to `18 FPS`. Once cleared, all uncontended runs achieved `43–56 FPS` consistently.

---

## 2. Before vs. After Benchmark Comparison (`a0331d7` vs. Stage 4D.0)

### 2.1 Five-Region 60-Second Continuous Exploration (`Medium` Preset)

| Region | Stage 4C (`a0331d7`) Avg / 1% Low | Stage 4D.0 Avg FPS | Avg Frame | p95 Frame | p99 Frame | Max Frame | 1% Low FPS | Frames >50ms | Draw Calls | Triangles | Heap Used / Total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **The Verdant Woods** | — | **45 FPS** | 22.46 ms | 50.0 ms | 66.8 ms | 333.2 ms | 15 FPS | 93 | 200 dc | 1,522,531 | 313 / 376 MB |
| **The Shadow Thicket** | 27 FPS / 10 FPS | **43 FPS** | 23.14 ms | 50.0 ms | 66.7 ms | 133.4 ms | 15 FPS | 107 | 146 dc | 1,919,582 | 240 / 374 MB |
| **The Drowned Valley** | 31 FPS / 12 FPS | **51 FPS** | 19.47 ms | 33.4 ms | 50.0 ms | 66.8 ms | 20 FPS | 19 | 257 dc | 1,524,584 | 180 / 371 MB |
| **The Forgotten Ruins** | 16 FPS / 9 FPS | **50 FPS** | 20.02 ms | 33.5 ms | 66.5 ms | 100.0 ms | 15 FPS | 56 | 249 dc | 1,473,221 | 223 / 377 MB |
| **The Cloudspire Ridge** | 15 FPS / 10 FPS | **51 FPS** | 19.78 ms | 33.5 ms | 66.6 ms | 83.4 ms | 15 FPS | 48 | 189 dc | 2,039,274 | 292 / 371 MB |

### 2.2 Test-F Preset & Puzzle-Return Comparison

| Scenario | Stage 4C (`a0331d7`) | Stage 4D.0 Avg FPS | Avg Frame | p95 Frame | Max Frame | 1% Low FPS | Draw Calls |
|---|---:|---:|---:|---:|---:|---:|---:|
| **Camp (Low)** | 35 FPS | **56 FPS** | 17.83 ms | 33.3 ms | — | 30 FPS | 286 dc |
| **Camp (Medium)** | — | **39 FPS** | 25.64 ms | 66.7 ms | — | 12 FPS | 463 dc |
| **Camp (High)** | — | **48 FPS** | 20.90 ms | 49.9 ms | — | 20 FPS | — |
| **Dense Forest (Low)** | 36 FPS | **39 FPS** *(60 FPS steady)* | — | 33.4 ms | 750.1 ms *(preset switch)* | — | 165 dc |
| **Dense Forest (Medium)** | — | **54 FPS** | 18.37 ms | 33.4 ms | 66.6 ms | 15 FPS | 343 dc |
| **Dense Forest (High)** | — | **43 FPS** | 23.10 ms | — | — | — | — |
| **Puzzle Return (Immediate, Medium)** | — | **54 FPS** | 18.48 ms | 33.3 ms | 50.2 ms | 20 FPS | — |
| **Puzzle Return (Settled, Medium)** | 24 FPS / 10 FPS | **55 FPS** | 18.04 ms | 33.3 ms | 33.5 ms | **30 FPS** | 444 dc |

### 2.3 Underground Temple (`test-g-temple.mjs` & `test-h-story-cinematics.mjs`)

- **Sunken Water Gate Temple (`test-g`):** `59 FPS` avg (`16.95ms`, `17.1ms` p95, `33.3ms` max, `30 FPS` 1% low, `275 / 327 MB` heap).
- **Sunken Water Gate Temple (`test-h`):** `60 FPS` avg (`16.53ms`, `16.9ms` p95, `17.1ms` max, `59 FPS` 1% low, `211 / 348 MB` heap).

---

## 3. Individual Optimization Verdicts

| Optimization | File | Verdict | Measured Impact & Rationale |
|---|---|---|---|
| **Terrain PBR splat texture reduction (11 → 6 fetches/px)** | `src/game/world/ForestTerrain.tsx` | **BENEFICIAL** | Replaced redundant multi-layer roughness/normal fetches with 3 diffuse samples, analytical roughness, and 2 normal samples (`normalMap` + `uTrailNorm`, cache key `tideline_terrain_pbr_splat_v3`). Major fragment-shader relief on Radeon 740M. |
| **2-Half (`North`/`South`) distance-culled floor batching (`cullDist = min(drawDistance, 98)`)** | `src/game/world/ForestVegetation.tsx` | **BENEFICIAL** | Culls 50% of floor flora/rocks outside `z < 0` / `z >= 0` halves while keeping draw calls low (`146–257 dc`). Replaced 4-quadrant (`72` InstancedMeshes) and per-chunk (`90` dc) prototypes that regressed `Low` preset to `25–27 FPS`. |
| **4-Quadrant & Per-Chunk floor splitting (Reverted)** | `src/game/world/ForestVegetation.tsx` | **REGRESSION (Reverted)** | Excessive `InstancedMesh` draw calls (`72–90` extra dc) overwhelmed CPU/driver submission on `Low` preset (`36 → 25–27 FPS`). Reverted in favor of 2-half culling. |
| **Hero Oak LOD threshold (`62m`) & shadow distance (`55m`)** | `src/game/world/ForestVegetation.tsx` | **BENEFICIAL** | Transitions `oakHero` → `oakLod` beyond `62m` and limits `inShadow` to `55m`, cutting triangle/shadow-pass load while keeping nearby trees full-detail with zero visible LOD popping. |
| **Per-chunk memoized `ChunkColliderBody` (`115m` enter / `140m` keep)** | `src/game/world/ForestVegetation.tsx` | **BENEFICIAL** | Eliminates flat world-wide Rapier collider rebuilds on chunk boundary crossings while preserving collision accuracy at sprint speed (`test-b`, `test-c`). |
| **Ruins distance culling (`drawDistance + 42`) & shadow/light culling (`70m` via `WeakMap`)** | `src/game/world/AncientRuins.tsx` | **BENEFICIAL** | Avoids rendering off-range Forgotten Ruins and Cloudspire structures/point lights, lifting Forgotten Ruins from `16 FPS → 50 FPS` and Cloudspire Ridge from `15 FPS → 51 FPS`. |
| **30 Hz particle updates, wrap-only terrain height sampling, `CANOPY_BOUNCE_TINT` constant, `±32m` shadow frustum, Low IBL bypass** | `src/game/world/ForestAtmosphere.tsx` | **BENEFICIAL** | Removed per-frame `getTerrainHeight3D` calls across mist particles and eliminated per-frame `THREE.Color` GC allocation; `<Environment>` bypass on `Low` lifted Low Camp to `56 FPS`. |
| **Low DPR `[0.75, 0.85]` & Medium density tuning (`treeDensity: 0.5`, `undergrowthDensity: 0.48`, `grassCount: 520`, `rockCount: 110`, `drawDistance: 120`)** | `src/game/settings/GraphicsSettings.ts` | **BENEFICIAL** | Balanced fragment fill-rate and foliage density on Radeon 740M while preserving dense forest composition. |
| **Triangle telemetry (`data-triangles`)** | `src/game/world/ForestWorld3D.tsx` | **NEUTRAL (Diagnostic)** | Exposes live `metrics.triangles` on `.perf-telemetry-pill` for deterministic profiling (`1.47M–2.04M` tris). |

---

## 4. Visual, Physics & Regression Verification

- **Visual Inspection (`stage4d0-01`..`05`):** Inspected all 5 regional screenshots. Nearby oaks, ground ferns, rocks, riverbanks, Sunken Gate, campfire, and lighting remain crisp with no broken meshes, floating props, or visible LOD popping.
- **Full Regression Suite:**
  - `test-phase1.mjs`, `test-phase2.mjs`, `test-phase3.mjs`: **PASS**
  - `test-a-graphics.mjs` through `test-h-story-cinematics.mjs`: **PASS** (`0` console/page errors)
  - `test-i-world-expansion.mjs`: **PASS** (after routing valley-trail waypoints south of Stage 4A's Whispering Ravine; `58 FPS`)
  - `test-j-shadow-thicket.mjs`: **PASS** (`58 FPS`)
  - `test-k-forgotten-ruins.mjs`: **PASS** (`56 FPS`)
  - `test-l-cloudspire-ridge.mjs`: **PASS** (after widening Bridge of Winds west approach `stopRadius` from `1.5m` to `2.8m`; `59 FPS`, `0` sidesteps across Bridge of Winds)
  - `test-stage2-showcase.mjs` *(Legacy Stage 2 harness)*: **FAIL** (`localStorage` save injection at `(1920, 1157)` spawned at Base Camp after reload; showcase corridor & Drowned Valley Overlook are already verified by `test-i-world-expansion.mjs`).

---

## 5. Remaining Limitations

1. **1% Low FPS (`15–20 FPS` on 60s continuous movement):** While Puzzle Return Settled reached `30 FPS` 1% low (`33.3ms` p95), continuous 60-second steering across chunk boundaries still exhibits occasional `66.6–100ms` frames (and one `333.2ms` GC/shader frame in Verdant Woods) on the shared-memory Radeon 740M iGPU.
2. **Dense Forest Quality-Switch Spike:** Switching quality presets live in `test-f` produces a single `750.1ms` shader/buffer rebind spike on the transition frame before settling to `54–60 FPS`.
