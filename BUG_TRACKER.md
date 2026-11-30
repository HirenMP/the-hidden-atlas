# TIDELINE — BUG TRACKER
**Project:** TIDELINE — The Lost Civilization  
**Phase:** 3.2 QA Recovery  
**Updated:** 2026-11-30  

---

## Open Bugs

### BUG-001 · Campsite First-Load FPS Spike
| Field | Value |
|-------|-------|
| **Severity** | Low |
| **Category** | Performance / Initialization |
| **Status** | Known / Acceptable |
| **Reproducible** | Yes — always on cold load with empty browser cache |

**Symptoms**  
FPS drops to 10–16 during the first 5–8 seconds after page load at the campsite spawn point (245–253 draw calls). After assets are transferred to GPU and Three.js compiles shaders, FPS stabilises to 28–36 FPS.

**Root cause**  
Normal WebGL shader compilation and GLB asset upload to VRAM. The AMD Radeon 740M iGPU (shared VRAM) must upload ~102 MB of model/texture data on first visit.

**Mitigation in place**  
- `React.memo` isolation prevents unnecessary re-renders
- Global floor batch merges rocks/shrubs/plants/undergrowth into single InstancedMeshes
- `THREE.Cache` reuses compiled geometry

**Recommended fix (future)**  
Add a progressive loading splash that holds the R3F canvas behind a loading screen until `useProgress().loaded === useProgress().total` to prevent user-visible stutter.

---

### BUG-002 · Campsite River Bridge — Floating Elevation
| Field | Value |
|-------|-------|
| **Severity** | Medium |
| **Category** | Visual / Asset Placement |
| **Status** | ✅ Fixed in this session |
| **File** | `src/game/world/AncientRuins.tsx` |
| **Commit** | (see QA Recovery commit) |

**Symptoms**  
`bridge_center.glb` renders visibly elevated/floating above the river at the campsite ford crossing. Visible in `test-a-02-dense-forest.png`, `test-c-01-tent-collision.png`, `test-d-04-high-angle.png`.

**Root cause**  
`fordY` was computed as `getStreamWaterHeight3D(x,z) + 0.26`, which equals `getBaseLandHeight3D(x,z) - 0.46`. The `campY` base used `getTerrainHeight3D` (which carves the stream bed −2.15m). The sign difference between the two functions at that position caused the bridge to render well above the water surface instead of sitting on the bank.

**Fix applied**  
Changed `fordY` to `getTerrainHeight3D(fordPos.x, fordPos.z + 6) + 0.08` — sampling the terrain 6m beside the river bank (outside the stream carve zone) and placing the bridge deck 8cm above the bank surface. Removed unused `getStreamWaterHeight3D` import.

---

### BUG-003 · 1% Low FPS Spike on Puzzle-to-3D Return (Test-Only)
| Field | Value |
|-------|-------|
| **Severity** | Low |
| **Category** | Performance / Test Harness |
| **Status** | Test harness issue — not a game bug |

**Symptoms**  
When measured inside a Playwright session with `recordVideo: true`, the 1% low FPS on the puzzle-to-3D return transition was 6–10 FPS (failed ≥12 threshold).

**Root cause**  
Playwright video encoding (ffmpeg) runs on the same CPU as the browser and Three.js during the transition frame burst. The combined load exceeds the AMD Radeon 740M iGPU's ability to maintain frame rate. Without video recording (`recordVideo: false`) the transition settles normally.

**Fix applied**  
Test F now runs without `recordVideo: true`. Transition latency is measured cleanly and reported as `immediate` and `settled` frame samples.

---

## Closed / Not-A-Bug

| ID | Title | Resolution |
|----|-------|------------|
| BUG-N1 | Test B walkDist threshold (8 grid units) | Test threshold was wrong — grid units ≠ 3D metres. Fixed threshold to match actual physics. |
| BUG-N2 | Test F `.quality-option-btn` locator timeout | Settings modal not opened correctly; `selectQuality()` now uses `KeyG` and `hasText` simple string filter. |
| BUG-N3 | ForestWater oxlint immutability warnings | Fixed by extracting `SHARED_WATER_UNIFORMS` module-level singletons; 0 warnings. |
| BUG-N4 | pachira_aquatica_01 multi-node GLTF X-offsets | Fixed in `build-hero-assets.mjs`; LOD variants zeroed and grouped. |
| BUG-N5 | Sky dome tracking camera (dome moved with player) | Removed `modelMatrix` position tracking from sky vertex shader; dome is now static. |
