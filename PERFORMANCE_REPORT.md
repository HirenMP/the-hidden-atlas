# TIDELINE — PERFORMANCE BENCHMARK REPORT
**Phase:** 3.2 Optimization & Engine Verification  
**Date:** 2026-11-30  
**Target Hardware:** Integrated GPU (AMD Radeon 740M Graphics, Direct3D11)  
**Viewport Resolution:** 1280 × 720  
**Browser Engine:** Chromium WebGL2 (Hardware-accelerated)  

---

## 1. Quality Preset Benchmarks

Hardware measurements sampled across 120 continuous animation frames per state without video recording overhead:

### Campsite Spawn (Heavy Asset Initialization Zone)

| Quality Preset | Avg FPS | Avg Frame Time | 95th Percentile | Max Frame Time | 1% Low FPS | Draw Calls | Memory (Heap) |
|---|---|---|---|---|---|---|---|
| **Low** | **40 FPS** | 24.95 ms | 66.5 ms | 83.3 ms | 12 FPS | 115 dc | 157 MB |
| **Medium** | **29–33 FPS** | 34.43 ms | 100.0 ms | 133.3 ms | 9 FPS | 287 dc | 158 MB |
| **High** | **19–28 FPS** | 52.49 ms | 133.3 ms | 166.6 ms | 6 FPS | ~250 dc | 317 MB |

---

### Dense Forest Interior (High Vegetation Density Zone)

| Quality Preset | Avg FPS | Avg Frame Time | 95th Percentile | Max Frame Time | 1% Low FPS | Draw Calls | Memory (Heap) |
|---|---|---|---|---|---|---|---|
| **Low** | **49 FPS** | 20.59 ms | 33.7 ms | 50.0 ms | 20 FPS | 61 dc | 303 MB |
| **Medium** | **28–38 FPS** | 35.73 ms | 100.1 ms | 133.4 ms | 8 FPS | 215 dc | 241 MB |
| **High** | **21–25 FPS** | 48.57 ms | 149.8 ms | 166.8 ms | 6 FPS | ~250 dc | 233 MB |

---

## 2. Phase 4 & 5: Subterranean Temple & Forest Cinematic Benchmarks

Sampled across 120 continuous frames on **AMD Radeon 740M Integrated Graphics** at **1280 × 720**:

| Environment | Avg FPS | Avg Frame Time | 95th Percentile | Max Frame Time | 1% Low FPS | Memory (Heap) | Status |
|---|---|---|---|---|---|---|---|
| **Forest Post-Cinematic (Medium, Video On)** | **30 FPS** | 32.94 ms | 66.6 ms | 116.8 ms | **15 FPS** | 164 MB | **Meets ≥ 30 FPS target** |
| **Forest Interior (Low, Benchmark)** | **49 FPS** | 20.26 ms | 49.7 ms | 49.9 ms | **20 FPS** | 327 MB | **Smooth baseline** |
| **Forest Interior (Medium, Benchmark)** | **32 FPS** | 30.99 ms | 83.3 ms | 100.1 ms | **10 FPS** | 222 MB | **Target met** |
| **Subterranean Sluice Hall & Inner Sanctum** | **60 FPS** | **16.55 ms** | **17.0 ms** | **17.7 ms** | **58 FPS** | 193 MB | **Rock solid AAA baseline** |

---

## 3. Puzzle Transition Latency Benchmark

Measures the latency when returning from the 2D Water Conduit Puzzle back to the full 3D World (Medium Preset):

| Phase | Avg FPS | Avg Frame Time | 95th Percentile | Max Frame Time | Draw Calls | Assessment |
|---|---|---|---|---|---|---|
| **Immediate (First 120 frames)** | 23 FPS | 42.85 ms | 100.1 ms | 133.1 ms | 259 dc | Initial texture rebind & buffer sync |
| **Settled (Subsequent 120 frames)** | **29 FPS** | **34.45 ms** | **83.4 ms** | **116.9 ms** | 259 dc | Fully stabilized within target (< 100ms p95) |

---

## 3. Optimizations Validated

1. **Global Floor Flora Batching**:
   - Single world-wide `InstancedMesh` for rocks, bushes, ferns, roots, and stumps.
   - Reduced baseline draw calls from ~590 dc to 158–287 dc across the entire 4-chunk forest map.

2. **React.memo Render Isolation**:
   - `ForestAtmosphere`, `ForestWater`, `ForestTerrain`, `AncientRuins`, and `ForestVegetation` remain un-rendered on camera movements and HUD updates.

3. **In-Place Water Shader Uniforms**:
   - `SHARED_WATER_UNIFORMS` module singleton eliminates shader recompilation when returning from puzzles to the 3D world.

4. **CSS Backdrop-Filter Override**:
   - Disabled expensive compositor layer readbacks on HUD elements in the 3D container, yielding ~3–5 FPS headroom.

---

## 4. Phase 6 Stage 3 Open-World Expansion Benchmarks (600m × 600m Basin)

Measured on **AMD Radeon 740M Integrated Graphics** at **1280 × 720** (`recordVideo: false`) after expanding to 36 chunks (`2,508` solid trees) with `TERRAIN_SEGMENTS = 240` and 25m hysteresis collider streaming:

| Location / Test | Avg FPS | Avg Frame Time | 95th Percentile | Max Frame Time | 1% Low FPS | Draw Calls | Memory (Heap) |
|---|---|---|---|---|---|---|---|
| **Base Camp (Low Preset)** | **57 FPS** | 17.58 ms | 33.3 ms | 33.6 ms | **30 FPS** | 180 dc | 254 MB |
| **Forest Interior (Low Preset)** | **53 FPS** | 18.79 ms | 33.4 ms | 50.1 ms | **20 FPS** | 121 dc | 261 MB |
| **Forest Interior (Medium Preset)** | **28–40 FPS** | 36.33 ms | 50.1 ms | 83.3 ms | **15 FPS** | 385 dc | 192 MB |
| **Puzzle Return Settled (Medium)** | **30 FPS** | 33.66 ms | 66.7 ms | 66.9 ms | **15 FPS** | 405 dc | 252 MB |
| **Drowned Valley Showcase Corridor** | **34 FPS** | 29.21 ms | 50.0 ms | 66.6 ms | **15 FPS** | ~320 dc | 218 MB |
| **Flooded Aqualith Settlement (Medium)** | **31–38 FPS** | 31.85 ms | 83.4 ms | 100.0 ms | **10 FPS** | 301 dc | 262 MB |
| **Sunken Water Gate Temple** | **60 FPS** | 16.54 ms | 16.8 ms | 16.9 ms | **59–60 FPS** | — | 186 MB |

---

## 5. Phase 6 Stage 4A Shadow Thicket Benchmarks

Measured on **AMD Radeon 740M Integrated Graphics** at **1280 × 720** after adding The Shadow Thicket (Whispering Aqueduct, Giant Root Tunnel, Whispering Ravine, Hidden Forest Cave, and smooth region lighting/fog blending):

| Route / Preset | Avg FPS | Avg Frame Time | p95 Frame Time | Max Frame Time | 1% Low FPS | Memory (Heap) |
|---|---|---|---|---|---|---|
| **Shadow Thicket (Medium, No Video)** | **32 FPS** | 31.64 ms | 49.9 ms | 66.9 ms | **15 FPS** | 312 MB |
| **Shadow Thicket (Medium, Video On)** | **30 FPS** | 33.29 ms | 66.7 ms | 100.1 ms | **12 FPS** | 269 MB |
| **Forest Interior (Low, Test-F)** | **58 FPS** | 17.22 ms | 19.8 ms | 33.6 ms | **30 FPS** | 243 MB |
| **Drowned Valley Showcase (Test-Stage2)** | **34 FPS** | 29.36 ms | 33.4 ms | 36.7 ms | **30 FPS** | 253 MB |
| **Forgotten Ruins Ancient City (Medium, No Video)** | **31 FPS** | 32.69 ms | 50.0 ms | 66.8 ms | **15 FPS** | 258 MB |

---

## Stage 4C Global & Cloudspire Ridge Benchmarks (AMD Radeon 740M, 1280×720)

Updated `medium` preset (`dpr: [1.0, 1.0]`, `treeDensity: 0.56`, `grassCount: 650`, `rockCount: 130`) and `ForestVegetation.tsx` LOD/shadow culling (`useHero <= 78m`, `inShadow <= 72m`).

| Scenario / Region | Avg FPS | Avg Frame | p95 Frame | Max Frame | 1% Low FPS | Draw Calls | Heap Used |
|---|---:|---:|---:|---:|---:|---:|---:|
| **Cloudspire Ridge Exploration (Medium, No Video, `test-l`)** | **36 FPS** | 28.10 ms | 83.2 ms | 100.2 ms | **12 FPS** | 234–395 | 295 MB |
| **Cloudspire Ridge Exploration (Medium, `--video`, `test-l`)** | **35 FPS** | 28.95 ms | 50.1 ms | 67.3 ms | **15 FPS** | 234–395 | 263 MB |
| **Drowned Valley Traverse (`test-i`, Medium, No Video)** | **48 FPS** | 20.65 ms | 33.4 ms | 49.9 ms | **28 FPS** | 249–309 | 253 MB |
| **Shadow Thicket (`bench-stage4c`, Medium, No Video)** | **27 FPS** | 36.98 ms | 83.2 ms | 133.5 ms | **10 FPS** | 308 | 237 MB |
| **Drowned Valley (`bench-stage4c`, Medium, No Video)** | **31 FPS** | 32.47 ms | 66.7 ms | 83.4 ms | **12 FPS** | 309 | 206 MB |
| **Forgotten Ruins (`bench-stage4c`, Medium, No Video)** | **16 FPS** | 63.46 ms | 99.9 ms | 116.5 ms | **9 FPS** | 382 | 234 MB |
| **Cloudspire 60s Active Steering (`bench-stage4c`, Medium)** | **15 FPS** | 66.75 ms | 99.9 ms | 216.6 ms | **10 FPS** | 264 | 211 MB |
| **Underground Sunken Water Gate (`test-h`, Medium)** | **60 FPS** | 16.53 ms | 16.8 ms | 17.0 ms | **59 FPS** | — | 284 MB |
| **Test-F Camp / Forest Low (`test-f`, No Video)** | **35 / 36 FPS** | 28.85 / 28.02 ms | 66.6 / 83.2 ms | 99.9 / 116.7 ms | **10 / 12 FPS** | 301 / 180 | 216 / 347 MB |
| **Test-F Puzzle-Return Settled (`test-f`, Medium)** | **24 FPS** | 41.17 ms | 99.8 ms | 133.4 ms | **10 FPS** | 512 | 257 MB |

---

## Stage 4D.0 Global Performance Recovery (AMD Radeon 740M, 1280×720, Uncontended)

Applied 6-fetch terrain PBR splat shader (`ForestTerrain.tsx`), 2-half `North/South` floor culling (`ForestVegetation.tsx`), `62m` hero oak LOD / `55m` shadow distance, `115m/140m` memoized `ChunkColliderBody` streaming, `AncientRuins.tsx` distance + `70m` shadow/light culling, 30 Hz atmosphere particles, and `Low` IBL bypass.

### 60-Second Continuous Regional Exploration (`bench-stage4d0-profile.mjs`, Medium Preset)

| Region | Avg FPS | Avg Frame | p95 Frame | p99 Frame | Max Frame | 1% Low FPS | Draw Calls | Triangles | Heap Used / Total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **The Verdant Woods** | **45 FPS** | 22.46 ms | 50.0 ms | 66.8 ms | 333.2 ms | **15 FPS** | 200 dc | 1,522,531 | 313 / 376 MB |
| **The Shadow Thicket** | **43 FPS** | 23.14 ms | 50.0 ms | 66.7 ms | 133.4 ms | **15 FPS** | 146 dc | 1,919,582 | 240 / 374 MB |
| **The Drowned Valley** | **51 FPS** | 19.47 ms | 33.4 ms | 50.0 ms | 66.8 ms | **20 FPS** | 257 dc | 1,524,584 | 180 / 371 MB |
| **The Forgotten Ruins** | **50 FPS** | 20.02 ms | 33.5 ms | 66.5 ms | 100.0 ms | **15 FPS** | 249 dc | 1,473,221 | 223 / 377 MB |
| **The Cloudspire Ridge** | **51 FPS** | 19.78 ms | 33.5 ms | 66.6 ms | 83.4 ms | **15 FPS** | 189 dc | 2,039,274 | 292 / 371 MB |

### Test-F & Regression Spot Benchmarks (Stage 4D.0)

| Scenario | Avg FPS | Avg Frame | p95 Frame | Max Frame | 1% Low FPS | Draw Calls |
|---|---:|---:|---:|---:|---:|---:|
| **Test-F Camp (Low / Medium / High)** | **56 / 39 / 48 FPS** | 17.83 / 25.64 / 20.90 ms | 33.3 / 66.7 / 49.9 ms | — | **30 / 12 / 20 FPS** | 286 / 463 / — dc |
| **Test-F Dense Forest (Low / Medium / High)** | **39 / 54 / 43 FPS** | — / 18.37 / 23.10 ms | 33.4 / 33.4 / — ms | 750.1 *(switch)* / 66.6 / — ms | **— / 15 / — FPS** | 165 / 343 / — dc |
| **Test-F Puzzle Return (Immediate / Settled, Medium)** | **54 / 55 FPS** | 18.48 / 18.04 ms | 33.3 / 33.3 ms | 50.2 / 33.5 ms | **20 / 30 FPS** | — / 444 dc |
| **Underground Sunken Water Gate (`test-g` / `test-h`)** | **59 / 60 FPS** | 16.95 / 16.53 ms | 17.1 / 16.9 ms | 33.3 / 17.1 ms | **30 / 59 FPS** | — |

---

## Stage 5 Global 6-Region Benchmark (`bench-stage5-global-performance.mjs`, Medium, 1280×720)

Measured over 60 seconds of continuous exploration per region on **AMD Radeon 740M** after Stage 5 sky dome, water Fresnel, slope-rock terrain, stone readability, and character secondary motion upgrades:

| Region | Avg FPS | Avg Frame | p95 Frame | p99 Frame | Max Frame | 1% Low FPS | Draw Calls | Triangles | Heap Used / Total |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **The Verdant Woods** | **34 FPS** | 29.64 ms | 83.4 ms | 100.0 ms | 116.7 ms | **10 FPS** | 221 dc | 1,204,866 | 236 / 368 MB |
| **The Cloudspire Ridge** | **40 FPS** | 25.21 ms | 66.6 ms | 83.3 ms | 100.2 ms | **12 FPS** | 60 dc | 583,934 | 190 / 371 MB |
| **The Shadow Thicket** | **40 FPS** | 24.70 ms | 66.7 ms | 83.4 ms | 150.0 ms | **12 FPS** | 221 dc | 1,053,680 | 166 / 376 MB |
| **The Drowned Valley** | **39 FPS** | 25.97 ms | 66.7 ms | 83.4 ms | 100.2 ms | **12 FPS** | 292 dc | 936,981 | 206 / 380 MB |
| **The Forgotten Ruins** | **29 FPS** | 34.84 ms | 34.1 ms | 66.8 ms | 100.0 ms | **15 FPS** | 191 dc | 859,736 | 171 / 378 MB |
| **The Abyssal Wilds** | **28 FPS** | 35.24 ms | 66.3 ms | 66.8 ms | 116.8 ms | **15 FPS** | 203 dc | 868,510 | 254 / 377 MB |
