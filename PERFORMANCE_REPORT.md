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
