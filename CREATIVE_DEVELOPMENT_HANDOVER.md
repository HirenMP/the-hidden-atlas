# The Hidden Atlas: Creative Development Handover (Claude → Codex)

Date: 14 December 2026. This closes the Claude creative assignments (1–7). It documents what exists on the creative branch and what Codex still needs to engineer. Nothing in this document is a release recommendation.

**Status words used:** IMPLEMENTED (in code on the creative branch, verified as described) · PARTIAL (some of the requirement exists) · MISSING (nothing yet) · BLOCKED (cannot proceed without an external input) · FUTURE SCOPE (deliberately deferred by the master plan).

---

## A. Repository and checkpoint history

| Item | Value |
|---|---|
| Repository | `HirenMP/the-hidden-atlas` |
| Original work baseline | `b42ba55` "chore: hand off TIDELINE through Chapter 5 for Codex migration". This is the same commit as `origin/work`, which is the merge-base of the creative branch. |
| Cumulative creative branch | `design/creative-complete` (pushed). Each phase was a fast-forward commit. Nothing was force-pushed. |
| Phase 7 state | Committed with the owner's authorization as the final creative checkpoint, directly on top of `cd9832b`, and pushed to `design/creative-complete` only. |
| `origin/main` | `afe0a83` (not touched) |
| `origin/master` | `bf6061a` (not touched) |
| `origin/work` | `b42ba55` (not touched) |

**Checkpoints on `design/creative-complete`**

| # | Commit | Message |
|---|---|---|
| 1 | `0504e61` | feat(ui): establish The Hidden Atlas cinematic visual identity |
| 2 | `34f3a14` | feat(ui): introduce realistic expedition cartography and mission dossiers |
| 3 | `d6d45f4` (merged by `4c79251`) | feat(graphics): enhance Forest Basin lighting materials and atmosphere |
| 4 | `7193d11` | feat(ui): introduce explorer field journal and evidence investigation |
| 5 | `29f5eda` | feat(ui): introduce physical mechanism puzzles and atlas exploration HUD |
| 6 | `482774a` | feat(ui): establish global Earth atlas and continental navigation |
| 7 | `cd9832b` | feat(ui): refine expedition settings discovery and cinematic presentation |
| 8 | this commit (child of `cd9832b`) | feat(graphics): enhance regional realism and finalize creative development handover |

**Other branches (preserved, not deleted):** `design/brand-and-home`, `design/atlas-navigation`, `design/3d-visual-enhancement` and `claude/stoic-keller-1z712y`. Their content is already contained in `design/creative-complete`.

**Stash status:** `stash@{0}` ("design/atlas-navigation Phase 2 (uncommitted, awaiting approval)") is redundant with `34f3a14`. It has been kept intact throughout and should only be dropped by the owner.

**Cumulative size `b42ba55..cd9832b`:** 169 files changed, +5,938 / −1,623. This includes QA screenshots under `qa-artifacts/`. Phase 7 adds one new source file, edits four others and adds two documents.

### Integration-sensitive files (merge with care)

| File | Why it is sensitive |
|---|---|
| `src/App.tsx` | Changed in `0504e61` and `34f3a14` only. Adds Home-level Journal and Settings overlays (presentation state), a `homeProgress` object, `completedLocationIds` props and footer text. Codex's Chapter 6 and v5-save work almost certainly also edits this file. **Highest conflict risk.** |
| `src/components/quest/QuestJournal.tsx` | Rewritten as the field journal (+886/−). It shares the `quests` / `storyState` props with Codex's campaign code. |
| `src/components/journal/journalData.ts` | Derives records from story, quest and catalogue data. Its identifiers are display-only. Stable catalogue IDs are still needed (see D6). |
| `src/components/world/SettingsModal.tsx` | Reworked. Its props interface (`preferences`, `metrics`, `onSwitchRenderer`) is shared with `ForestWorld3D` / `TopDownForestWorld`. |
| `src/components/AdventureMap.tsx`, `src/components/atlas/*` | The `'map'` screen now opens the Global atlas first (see `GLOBAL_ATLAS_IMPLEMENTATION_REPORT.md` §7). |
| `src/components/puzzle/*`, `src/components/mechanism/*` | Presentation only. `simulateWater()` and the puzzle logic are unchanged. |
| `src/game/world/ForestTerrain.tsx` | Terrain shader patch (Phase 3 macro variation; Phase 7 regional ground). The program cache key changed to `tideline_terrain_pbr_splat_v6_regional`. |
| `src/game/world/AncientRuins.tsx`, `src/game/temple/SunkenWaterGateTemple3D.tsx`, `src/game/temple/WhisperingAqueductTemple3D.tsx` | Phase 7 material weathering and `ensureProjectedUVs` at stone-material assignment, render-only. Any Codex edits to these materials' construction will conflict textually. |
| `src/game/world/ForestAtmosphere.tsx`, `ForestWater.tsx`, `ForestVegetation.tsx`, `src/game/engine/AssetManager.ts` | Phase 3 grading, bloom, fog, water and foliage tint. |
| `src/styles/atlas-tokens.css` and new `*.css` files | Design tokens. Low conflict risk, but every new screen should use them. |

**Untouched throughout:** save architecture, storage keys, Web Locks, progression, puzzle logic, rewards, prerequisites, endings, discovery identifiers, colliders, movement and physics, world coordinates and mission triggers.

---

## B. Master-plan alignment

These references are to `PROJECT_MASTER_PLAN.md`. "Creative" means the presentation layer delivered here.

| Master-plan area | Status | Notes |
|---|---|---|
| 1.1 Name "The Hidden Atlas" | IMPLEMENTED | Brand in the UI (D-001). Storage keys still say `tideline_*`, intentionally. |
| 2.1–2.2 Feeling and visual direction | PARTIAL | Grounded cinematic direction (D-004) applied to Home, maps, journal, puzzles, HUD, settings and 3D grading. Real key art is still a required asset. |
| 2.3 Sound and music | MISSING (creative) | Not in scope for these assignments. The existing weather and audio system is unchanged. |
| 2.4 Story delivery | PARTIAL | Cinematic subtitles and letterbox were restyled. Story content is unchanged. |
| 3.1–3.2 Global structure and navigation hierarchy | IMPLEMENTED (presentation) | Home → Global atlas → Forest Basin survey → dossier/briefing → world. Navigation semantics need confirmation (D10). |
| 3.3 Candidate locations | PARTIAL | Locations 1–3 are plotted. Locations 4–6 are **unplotted** because they have no canonical coordinates (D8). |
| 3.4 Fiction and reality | IMPLEMENTED (policy) | The Forest Basin has no real-world placement. Natural Earth geography is used for the atlas only. |
| 3.5 Regional identity | PARTIAL | Phase 7 gives the six 3D regions distinct ground, stone and moisture character (render-only). Soundscape, flora and fauna differences and region-specific architecture are not done. |
| 4.4 Evidence and theory | PARTIAL | Evidence board UI exists. Player-authored connections are session-only (D7). |
| 5–6 Gameplay and puzzles | PARTIAL (presentation) | Physical mechanism styling for the water puzzle family. Other puzzle families are not built (FUTURE SCOPE, Codex). |
| 7.4 / 8.3 Explorer customization | BLOCKED | Needs a character model, licensing and v5 save fields (D5). |
| 8.1 Adventure Home | IMPLEMENTED (presentation) | Safe New Expedition flow and startup behaviour need engineering (D2). |
| 8.2 Global Adventure Map | IMPLEMENTED | 2D Natural Earth atlas (globe explicitly not approved). |
| 8.4 Location preview and briefing | IMPLEMENTED (presentation) | |
| 8.5 Exploration HUD | IMPLEMENTED (presentation) | Atlas-style HUD. Phase 7 improves the 3D world rendering. |
| 8.6 Puzzle gameplay UI | IMPLEMENTED (presentation) | |
| 8.7 Investigation and Evidence Board | PARTIAL | See D7. |
| 8.8 Discovery and rewards | PARTIAL | The discovery toast was restyled. A full discovery screen needs a schema (D12). |
| 8.9 Explorer Journal | IMPLEMENTED (presentation) | Uses existing data. Stable IDs are still needed (D6). |
| 8.10 Pause, settings, profile | PARTIAL | Settings and profile are restyled. Pause is MISSING (D3). High contrast is MISSING (D4). |
| 8.11 / 9 Multiplayer | FUTURE SCOPE | |
| 10.1 Accessibility | PARTIAL | Reduced motion exists. Keyboard paths and touch targets were checked in Chromium only. High contrast, screen-reader pass and automated axe are missing (D16). |
| 10.2 Responsive | PARTIAL | Checked at desktop, tablet and phone viewport sizes in Chromium only. No physical devices. |
| 10.3 Performance | PARTIAL | The five presets, adaptive quality, streaming, instancing and LOD are preserved. No real-GPU measurement exists for any creative phase (D15). |
| 12 Saving and integrity | NOT CHANGED by creative work | Codex owns this (D1). |
| 13.3 Asset pipeline and provenance | IMPLEMENTED (records) | `ASSET_ATTRIBUTIONS.md`. Phase 7 added no assets. |
| 17.3 Evidence discipline | IMPLEMENTED | Each report separates real gameplay captures, fixtures and harness captures. |

---

## C. Inventory of the seven creative assignments

| # | Assignment | Main deliverables | Report |
|---|---|---|---|
| 1 | Brand and Adventure Home | Hidden Atlas identity, design tokens, procedural cinematic Home background (zero image files), Home progress card, Home Journal and Settings entry points | `BRAND_AND_HOME_IMPLEMENTATION_REPORT.md` |
| 2 | Atlas navigation and mission dossiers | Survey-map styling, location preview, mission briefing and dossier presentation, Forest Basin survey terrain | `ATLAS_NAVIGATION_IMPLEMENTATION_REPORT.md` |
| 3 | 3D visual enhancement (Forest Basin) | Colour grade, calmer bloom, fog blend, terrain macro variation, foliage tint, water calming, dust motes | `3D_VISUAL_ENHANCEMENT_REPORT.md` |
| 4 | Field journal and evidence board | Journal rewrite (records, missions, evidence), record cards, evidence board | `JOURNAL_AND_EVIDENCE_IMPLEMENTATION_REPORT.md` |
| 5 | Gameplay UI, physical puzzles, HUD | Mechanism panel and tiles, puzzle flow presentation, atlas HUD, in-world map styling | `GAMEPLAY_UI_IMPLEMENTATION_REPORT.md` |
| 6 | Global Earth atlas | 2D Natural Earth SVG atlas, continent sheets, navigation level memory | `GLOBAL_ATLAS_IMPLEMENTATION_REPORT.md` |
| 6b | Final interfaces, discovery, cinematics | Settings and profile, save-status wording, discovery toast, cinematic overlay styling, loading badge | `FINAL_INTERFACES_IMPLEMENTATION_REPORT.md` |
| 7 | Advanced 3D realism and handover | Fix for untextured-looking ruins (the ruin GLBs have no UVs; projected UVs are now added at material assignment), procedural stone weathering (ruins and two temples), regional ground identity for six regions, this handover | `ADVANCED_3D_REALISM_REPORT.md` |

(The owner numbered the assignments 1–7. The Phase 6 final-interfaces work counts as the sixth assignment and the Global atlas as the fifth. Both are listed here for completeness.)

---

## D. Outstanding engineering requirements (for Codex)

Each item lists the requirement, its status and the source report.

1. **Chapter 6 and v5 save-integrity integration.** MISSING on this branch. Creative work never touched `tideline_forest_save_v2`, the v4 serializer, Web Locks or `saveSession.ts`. Codex's Chapter 6 ("The Return of the Tide") and v5 work must be merged with the creative App.tsx and Journal changes (see E). Remaining known save-integrity acceptance items (`MULTITAB_SAVE_INTEGRITY_REPORT.md` limitations, `CODEX_NEW_CHAT_HANDOFF.md` item 3) are:
   - real Safari/Firefox and mobile browsers;
   - back/forward cache restoration;
   - sleep and process termination;
   - debounce-window loss on hard interruption;
   - a full fresh Prologue-to-Reservoir run;
   - the historical Journal/Map interception issue.
   **Issues known only from Codex's unpublished workspace** are *externally reported and need reconciliation*. Claude has not seen that workspace and cannot verify or list them.
2. **Home startup and a safe New Expedition flow.** PARTIAL. The Home shows progress but does not distinguish fresh from returning players beyond existing data. "New Expedition" must not overwrite an existing save without an explicit, confirmable reset (master plan §12). This needs App-level state and save APIs.
3. **Pause and resume architecture.** MISSING. Use a single `paused` flag that:
   - stops Rapier physics, movement, wildlife and timers;
   - blocks input;
   - offers only Resume, Journal, Map, Settings and Home (no reset or restart);
   - shows truthful save status;
   - toggles on Escape only when no other overlay is open.
   Source: `FINAL_INTERFACES_IMPLEMENTATION_REPORT.md` §4.1.
4. **Persistent high-contrast preference.** MISSING. Needs an approved preference key or schema extension, plus a token override set in `atlas-tokens.css`. An optional dedicated mute switch belongs here too.
5. **Character licensing and customization.** BLOCKED. `explorer_base.glb` is absent and was not retrieved. Requirements:
   - a licensed, rigged, realistic explorer (CC0, CC-BY or commissioned), about 15–25k triangles, with walk/run/idle/interact clips;
   - an approval record in `ASSET_ATTRIBUTIONS.md`;
   - v5 save fields for name, outfit, headwear and backpack;
   - a naming and validation rule;
   - then the Profile UI.
6. **Stable catalogue identifiers.** MISSING. Journal and evidence records currently derive keys from existing data. Codex should define permanent IDs for relics, records, evidence and discoveries before any persistence references them.
7. **Persistent player-authored evidence connections.** MISSING. Evidence board connections are session-only. They need a save field (v5) keyed by stable IDs (item 6).
8. **Canonical map coordinates for Locations 4–6, and 2D/3D map reconciliation.** MISSING. Locations 4–6 are deliberately unplotted. Codex must also state whether the 2D survey schematic is meant to match the 3D world, which uses its own 3D = (2D − 1200) × 0.14 mapping and `WORLD_REGIONS_PHASE6` bounds.
9. **Global Atlas navigation semantics.** PARTIAL. The `'map'` screen opens the Global atlas first, and the module-level `rememberedLevel` is not persisted. Confirm this suits flows that expect the Forest Basin (briefing "back", puzzle "Adventure Map").
10. **Existing cinematic replay coverage.** PARTIAL.
    - Existing: Journal replay buttons for the prologue, the forest-return epilogue and relic memories.
    - Missing: replay entries for Chapter 6 cinematics, a replay control in Settings or Pause, and replay inside the overlay.
    - Any addition must be story-state-safe.
11. **Discovery identifiers.** Unchanged and must stay unchanged. New discoveries need stable IDs (item 6).
12. **Full discovery experience.** PARTIAL. The current toast shows only name and title. A full screen (title, location, evidence, significance, journal update, new leads, continue) needs a discovery content schema. Discovery and dossier presentation have **only been verified with fixtures and harness states, not in a real end-to-end play session**. Real gameplay verification is required.
13. **Renderer realism follow-ups.** PARTIAL. See `ADVANCED_3D_REALISM_REPORT.md` §8. Pending items:
    - height fog;
    - light shafts;
    - shadow fitting;
    - ruin rubble and decals;
    - depth shoreline;
    - HDRI time-of-day sets;
    - cinematic camera polish.
14. **2D/3D parity of regional identity.** MISSING. Phase 7 regional identity is 3D-only. The 2D renderer is unchanged.
15. **Real GPU measurement.** MISSING. Every creative screenshot was taken in headless Chromium with SwiftShader (CPU). No frame-rate or GPU-time claim exists. On the AMD Radeon 740M at 1280×720, measure Low/Medium/High/Ultra/Cinematic with adaptive quality off, in each region and temple. Note that the High-preset draw-call telemetry is unreliable: the counter reads `renderer.info` after the composer's final pass, so it reports that pass rather than the scene. Use Spector.js or a pre-composer readout. Ultra and Cinematic could not be rendered at all in this environment: both the baseline and the Phase 7 build hit the existing 3D load-timeout fallback under SwiftShader. Phase 7 at those presets is therefore unverified.
16. **Accessibility and device testing.**
    - Screen readers: NVDA and VoiceOver.
    - Automated axe checks in CI.
    - Consistent `data-reduce-motion` across entry paths.
    - Decide whether reduced motion should gate 3D ambient animation.
    - Caption coverage for Chapter 6.
    - Physical phones and tablets.
    - Safari/WebKit and Firefox.
17. **Asset and commercial-release approval.** MISSING.
    - Every asset in `ASSET_ATTRIBUTIONS.md` needs a release sign-off.
    - The Forgotten Valley illustration (`src/assets/environments/forgotten-valley.png`) is unresolved and **must not be used** (D-003).
    - Key art (D-005) needs a provenance register before use.
    - Natural Earth data is public domain. Poly Haven textures are CC0. Both are already recorded.

---

## E. Ordered integration strategy

**Never replace Codex's branch with this one.** The creative branch is a presentation layer on top of `b42ba55`. Codex's branch carries the campaign and save truth. Integrate into Codex's branch, not the other way round.

1. **Freeze inputs.** Codex publishes its current workspace branch. The owner authorizes committing Phase 7 here. Record both heads.
2. **Reconcile externally reported issues.** Codex lists the issues known only in its workspace, and each item in D1 is marked resolved, open or not applicable.
3. **Create an integration branch from Codex's head**, not from `design/creative-complete`.
4. **Bring in low-risk, self-contained layers first,** commit by commit (cherry-pick or path-limited merges):
   - tokens and new CSS;
   - `src/components/brand/*`, `atlas/*`, `journal/*`, `mechanism/*`;
   - the Phase 3 and Phase 7 renderer files (`ForestAtmosphere`, `ForestTerrain`, `ForestWater`, `ForestVegetation`, `AncientRuins`, `stoneWeathering.ts`, the two temple files).
   Run `tsc`, lint, build and the existing campaign suites after each step.
5. **Merge the shared UI and data interfaces by hand:**
   - `QuestJournal.tsx`, `journalData.ts`, `SettingsModal.tsx`, `AdventureMap.tsx`;
   - `MissionBriefing.tsx`, `LocationPreview.tsx`, `PuzzleBoard.tsx`.
   Keep Codex's data flow and re-apply the presentation.
6. **Merge `App.tsx` last and manually.** The creative delta is small (about 53 lines: Home overlays, `homeProgress`, `completedLocationIds`, footer). Re-apply it onto Codex's version rather than accepting either side wholesale.
7. **Re-run the full campaign verification** listed in `CODEX_NEW_CHAT_HANDOFF.md`, including multi-tab save tests, in both renderers.
8. **Then engineer D2–D12** in that order of dependency: stable IDs → v5 fields → evidence persistence, customization, high contrast → pause → discovery screen.
9. **Measure on the real GPU (D15)** before changing any preset default.

---

## F. Release readiness (separate judgements)

| Dimension | Readiness | Basis |
|---|---|---|
| Creative presentation | **Substantially complete for the existing content (Chapters 1–5), with listed gaps.** The gaps are character, high contrast, pause, the full discovery screen, regional audio and flora, and several realism items. | Assignments 1–7 |
| Engineering integration | **Not started.** The creative branch has not been merged with Codex's Chapter 6 / v5 work. | Section E |
| Asset licensing | **Not cleared for commercial release.** Records exist, but owner and legal sign-off are pending. The Forgotten Valley art is unresolved. The character asset is missing. | D17 |
| Actual release readiness | **Not ready.** It needs integration, real-device and real-GPU testing, an accessibility pass and licensing sign-off. | D1–D17 |

**No deployment is recommended.** This handover does not authorize committing, pushing, merging or deploying anything.
