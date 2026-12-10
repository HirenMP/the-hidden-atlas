# TIDELINE — PHASE 6 STAGE 5 QA RESULTS

**Stage:** Phase 6 — Stage 5 (Global Visuals, Character Motion, Weather & Audio)  
**Target Hardware:** AMD Radeon 740M Graphics (Direct3D11, `vs_5_0 ps_5_0`)  
**Resolution:** `1280 × 720`  
**Prior Checkpoints:** `460dfe4` (Stage 4D.0), `de6d066` (Stage 4D Abyssal Wilds), `0f81b1a` (Stage 5 Sky & Water)

---

## 1. Subsystem Verification Matrix

| Subsystem | Status | Evidence & Measured Results |
|---|---|---|
| **Stage 5A Global Visual Audit** | **PASS** | Inspected all 6 regions in actual gameplay (`PHASE6_STAGE5_VISUAL_AUDIT.md`); resolved slope-soil stretching & shadowed stone readability. |
| **Stage 5B Shaders & Presets (`test-n-global-visuals.mjs`)** | **PASS** | All 5 presets (`Low: 57 FPS`, `Medium: 40 FPS`, `High: 31 FPS`, `Ultra: 12 FPS`, `Cinematic: 14 FPS`) rendered with `glError: 0`, `0` console/page errors; captured `stage5-preset-*.png`. |
| **Stage 5C Character Motion (`test-o-character-motion.mjs`)** | **PASS** | Verified walk (`4.01m`), sprint+turn (`11.76m`), jump (`stage5-char-jump.png`), slope traversal (`8.96m`), backpack/lantern secondary motion, and `tideline-stage5-showcase.webm`. |
| **Stage 5E Weather & Audio (`test-p-weather-audio.mjs`)** | **PASS** | Verified `⛅ Mist` (`51 FPS`) ↔ `🌧️ Rain` (`52 FPS`, `17ms` p95), audio mute toggle (`🌿` ↔ `🔇`), `glError: 0`, `0` console/page errors. |
| **6-Region 60s Exploration (`bench-stage5-global-performance.mjs`)** | **PASS** | Completed 60s routes across all 6 regions on Medium (`1280×720`): Verdant Woods `34 FPS`, Cloudspire Ridge `40 FPS`, Shadow Thicket `40 FPS`, Drowned Valley `39 FPS`, Forgotten Ruins `29 FPS`, Abyssal Wilds `28 FPS`; `1% low: 10–15 FPS`. |
| **Prior Regression Suite (Phase 1–6)** | **PASS** *(except legacy Stage 2)* | `test-phase1..3`, `test-a..m` all PASS (`0` console/page errors). Legacy `test-stage2-showcase.mjs` remains documented as `BUG-022` (superseded by `test-i-world-expansion.mjs`). |

---

## 2. Performance Target Accounting (AMD Radeon 740M, 1280×720)

- **Low (`45–60 FPS` target):** **MET** (`57 FPS` in `test-n`, `55–56 FPS` in `test-f`).
- **Medium (`≥ 30 FPS` target):** **MET in 4 of 6 regions (`34–40 FPS`)** in 60s `bench-stage5` (`40 FPS` static/camp in `test-n`, `53–55 FPS` in `test-f`); **Forgotten Ruins (`29 FPS`) and Abyssal Wilds (`28 FPS`)** fell `1–2 FPS` shy of `30 FPS` during sustained 60s steering (`56 FPS` and `58 FPS` in `test-k`/`test-m` spot samples).
- **Medium 1% Low (`≥ 24 FPS` target):** **UNMET on sustained 60s movement (`10–15 FPS`)** due to chunk-boundary/GC `66.6–100ms` frames on shared-memory iGPU (`30 FPS` 1% low met in `test-f` settled puzzle return and `test-m` Last Sanctuary).
- **Underground Temple (`~60 FPS` target):** **MET** (`59–60 FPS` in `test-g` / `test-h`).
- **Ultra & Cinematic:** Optional showcase presets (`12–14 FPS` on Radeon 740M due to `dpr` up to `2.0`, `2048px` shadows, `2400–2800` grass, and `N8AO` + `Bloom`).
