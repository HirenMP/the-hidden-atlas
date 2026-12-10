# TIDELINE — PHASE 6 STAGE 4D QA RESULTS: THE ABYSSAL WILDS

**Stage:** Phase 6 — Stage 4D (The Abyssal Wilds)  
**Git Checkpoints:** `460dfe4` (Stage 4D.0 Performance Recovery), `de6d066` (Stage 4D Abyssal Wilds)  
**Target Hardware:** AMD Radeon 740M Graphics (Direct3D11, `vs_5_0 ps_5_0`)  
**Resolution:** `1280 × 720`  
**QA Script:** `test-m-abyssal-wilds.mjs` (verified both with `--video` and uncontended)

---

## 1. Subsystem Verification Matrix

| Subsystem | Status | Evidence & Notes |
|---|---|---|
| **7 Abyssal Wilds Landmarks** | **PASS** | All 7 landmarks implemented in `WorldCoords.ts` & `AncientRuins.tsx`: Forbidden Threshold `(-42, 178)`, Eternal Grove `(-72, 202)`, Hollow Labyrinth `(-102, 224)`, Blackwater Basin `(-58, 238)`, Monolith of Echoes `(-16, 226)`, Forgotten Catacombs `(24, 242)`, Last Sanctuary Exterior `(-34, 264)`. |
| **Physical Accessibility & Controls** | **PASS** | `test-m-abyssal-wilds.mjs` walked naturally from Base Camp through Forgotten Ruins to all 7 landmarks (`0` sidesteps at 6 of 7 landmarks; `2` sidesteps exiting Hollow Labyrinth toward Blackwater Basin in uncontended run). |
| **Cinematic Discoveries (7 Viewpoints)** | **PASS** | All 7 viewpoint triggers registered in `ForestWorld3D.tsx` (`WORLD_VIEWPOINTS`) and `cinematicData.ts`; Last Sanctuary cinematic verified (`stage4d-08-sanctuary-cinematic.png`), `discoveredViewpoints` persisted all 7 IDs. |
| **Archaeological Codex Uniqueness** | **PASS** | 7 unique Codex entries (`codex_forbidden_threshold` through `codex_last_sanctuary`) added to `storyData.ts` (`chapter_4`); zero duplicate React key warnings. |
| **Interactive World Map & MiniMap** | **PASS** | `InteractiveWorldMap.tsx` and `MiniMap.tsx` display all 7 Abyssal Wilds landmarks/viewpoints accurately (`stage4d-09-world-map.png`). |
| **Fog of War & Save Persistence** | **PASS** | `tideline_forest_save_v2` (`version: 4`) persisted `65` explored fog cells and `discoveredRegions: ["verdant_woods", "forgotten_ruins", "abyssal_wilds"]`. |
| **Last Sanctuary Remains Locked** | **PASS** | Last Sanctuary exterior is sealed with Aqualith masonry and a narrative prompt noting its bronze doors await full basin restoration; no premature interior transition exists. |
| **Prior Quests & Temple Regression** | **PASS** | `test-phase1.mjs`, `test-phase2.mjs`, `test-phase3.mjs`, and `test-a` through `test-l` all PASS (`0` console/page errors, `0` failed requests). |
| **Visual Mesh & Geometry Integrity** | **PASS** | Inspected `stage4d-01`..`09` screenshots: no floating props, no broken meshes, no terrain gaps, Blackwater Basin water sits cleanly inside its carved `-1.45m` lagoon bowl. |
| **Performance (Radeon 740M, 1280×720)** | **PASS** | Last Sanctuary (`180` frames): `54 FPS` avg (`18.52ms`, `33.3ms` p95, `20 FPS` 1% low) with `--video`; `58 FPS` avg (`17.34ms`, `17.5ms` p95, `30 FPS` 1% low) without video. |
| **Gameplay Video Recording** | **PASS** | Captured continuous exploration recording `tideline-stage4d-abyssal-wilds.webm` alongside 9 screenshots (`stage4d-01`..`09`). |
