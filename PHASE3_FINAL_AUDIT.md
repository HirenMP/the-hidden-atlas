# Phase 3 final audit — The Silent Meridian

**11 December 2026 · READY TO COMMIT**

The chapter-pointer fix restores Phase 2 recovery to Chapter 2 when a post-Aqueduct save has a missing or invalid pointer. The Observatory expedition, exactly-once Journal discovery, optional gate and Silent Reservoir launch checks passed on the repaired code. Physical-device checks remain pending.

## Scope and baseline

Reviewed the complete worktree delta against the [design lock](PHASE3_DESIGN_LOCK.md), its linked [design review](PHASE3_SILENT_MERIDIAN_DESIGN_REVIEW.md), and the Phase 3 implementation verification posted in the conversation. That conversation contains the reported commands and their results. No separate Phase 3 verification report was present in the checkout.

The base commit is `afe0a833e836f0c6ec73a539e7aa452c8e97a2c3`. The preserved Phase 2 comparison build lives at `/tmp/tideline-phase2-baseline.A8m6HM`. The reconstructed Phase 2 tracked patch still matches its recorded SHA-256, `16baba667963d362b0d9e29314bb57eff0a4c92cec88cfdf046bfe8501b4f069`. The current tracked patch is `47c2c4d956d369569d7424f0519f658241975e74fd0d621b8948a67cf733c0e1`. Excluding `storyPersistence.ts` gives the exact pre-fix tracked patch. The original portion of the Meridian Node suite, the browser suite and the design lock match their recorded fingerprints. The file list below is relative to Phase 2 and includes the untracked Phase 3 source and tests.

## 1. Design-lock compliance

| Requirement | Audit result |
|---|---|
| East-facing cabinet on the existing Observatory deck | **Meets.** The base is local `(−4.70, +0.19, +1.00)`. Computed world base is `(−4.70, 16.9065858469631, −243.00)`. The visual envelope is 1.90 m wide along Z, 0.90 m deep along X and 1.20 m high. A single fixed box uses half-extents `(0.45, 0.635, 0.95)` and extends from the existing deck collision top to the cabinet top. The deck, terrace columns and armillary geometry are the Phase 2 geometry. [Scene mounting](src/game/world/AncientRuins.tsx#L1561) · [Cabinet](src/game/observatory/SurveyCabinet.tsx#L66) |
| Tray, optics and 315° bearing | **Meets.** The tray is 0.98 m above the base, with a 1.20 × 0.84 m inset. The board centers at `(−1, 1.5)`, scales at 0.14 m per unit and maps +u to −Z and +v to −X. The same trace drives the diagram and world beam. All 64 detent pairs were enumerated, with one emitter → A → B → receiver solution and partial feedback when A reaches B. The audit geometry probe computed the outgoing compass bearing as 315°. [Optics](src/game/observatory/silentMeridian.ts#L66) · [World mapping](src/game/observatory/SurveyCabinet.tsx#L31) |
| Shutter and chart reveal | **Meets.** The east-facing opening is 0.78 × 0.50 m, centered at local Z +0.60 m. Sill and recess are 0.30 m and 0.12 m. Shutter travel is +0.80 m along Z. The shutter spans local Z +0.21 to +0.99 m when closed and +1.01 to +1.79 m when open, within the +0.05 to +1.95 m footprint. The chart stays fixed. Reduced motion applies the target position directly. [Opening and animation](src/game/observatory/SurveyCabinet.tsx#L92) |
| Front-side range and input | **Meets in code and the tested cases.** The common check uses local X ≥ −4.25, inclusive 1.65 m planar range from `(−4.25, +0.12, +1.00)` and ±0.55 m deck height. The two distances have a 10 µm Float32 allowance. E, the onscreen action and virtual touch share the range and overlay gate. The survey dialog locks forest controls. The browser exercised 1.64/1.65/1.66 m and front/side rejection. Rear-half-plane and deck-height limits also have Node assertions. [Range](src/game/observatory/silentMeridian.ts#L17) · [Input](src/game/world/ForestWorld3D.tsx#L809) |
| Optional gate and independent panorama | **Meets.** Chapter 2 completion plus an unlocked Chapter 3 enables the station. Early visits show the locked title and instruction. The Observatory retains a separate **Survey panorama** action within its existing viewpoint radius. The Crown prompt, map markers and authored cinematic sequence are retained. [Eligibility](src/game/observatory/silentMeridian.ts#L34) · [Prompts](src/game/world/ForestWorld3D.tsx#L1340) |
| Locked copy and chart artwork | **Meets.** The five inscription lines, image alternative, title, location, Journal prose, historical significance, record/revisit labels and confirmation match the lock. The artwork gives the two lines matching three-notch marks, labels the seasonal endpoint Skyfall Gauge, and leaves the northwest endpoint unmarked. The unique catalog entry is a discovery with Chapter 3 metadata. [Chart data](src/game/observatory/silentMeridian.ts#L4) · [Artwork](src/game/observatory/surveyChartArt.ts#L33) · [Journal catalog](src/game/story/storyData.ts#L284) |
| Exactly one discovery | **Meets.** Solving opens the cabinet. Recording uses the existing idempotent Codex unlock for `codex_silent_meridian_chart`. The save reader deduplicates Codex IDs, and the Journal hides this catalog entry until the ID is present. The original Observatory entry remains separate. The browser recorded, reloaded immediately, revisited and found one chart card and one saved ID. The Node test submitted the same ID twice. [Record handler](src/game/world/ForestWorld3D.tsx#L1376) · [Codex unlock](src/game/story/storyManager.ts#L33) · [Journal](src/components/quest/QuestJournal.tsx#L255) · [Save deduplication](src/game/story/storyPersistence.ts#L39) |
| Chapter, quest and Silent Reservoir invariants | **Meets.** Both Observatory discovery paths use the chapter-neutral unlock. The post-fix browser suite compared chapter, quest, XP, relic, memory and location state through the expedition and launched Expedition 003 with and without the chart. The save-recovery probe verified identical chapter outcomes for recorded and unrecorded saves. [Viewpoint dispatch](src/game/world/ForestWorld3D.tsx#L792) · [Hydration](src/game/story/storyManager.ts#L226) |
| Save compatibility | **Meets.** The `tideline_forest_save_v2` key, v4 write format and page lifecycle flush are retained. Versions 1–4 load. The optional alignment field accepts two integer detents from 0 to 7, and the Codex ID marks recording. Partial and solved alignments round-trip, and the recorded cabinet opens with invalid detents. Missing and invalid pointers recover to Chapter 2 in the post-Aqueduct fixtures. Recognized pointers are retained in those fixtures, and Prologue starts stay at Prologue. [Save manager](src/game/save/saveManager.ts#L91) · [Story fallback](src/game/story/storyPersistence.ts#L28) · [Save orchestration](src/App.tsx#L243) |

## 2. Files changed

| File | Phase 3 change |
|---|---|
| [App.tsx](src/App.tsx) | Stores alignment in the existing save payload, wires the neutral unlock, and preserves an explicitly null active quest on restore. |
| [QuestJournal.tsx](src/components/quest/QuestJournal.tsx) | Hides the unrecorded chart, shows its illustration when recorded and adds the optional lead to the existing Observatory card. |
| [saveManager.ts](src/game/save/saveManager.ts) | Reads and validates the optional v4 alignment field. |
| [storyData.ts](src/game/story/storyData.ts) | Adds exactly one chart entry to Discoveries. |
| [storyManager.ts](src/game/story/storyManager.ts) | Preserves the hydrated pointer when Chapter 2 is complete and Chapter 3 is unlocked. |
| [storyPersistence.ts](src/game/story/storyPersistence.ts) | Selects Chapter 2 as the fallback for a missing or invalid pointer when the saved Chapter 2 state is complete. |
| [AncientRuins.tsx](src/game/world/AncientRuins.tsx) | Mounts the cabinet in the existing Observatory group and excludes its meshes from landmark shadow toggles. |
| [ForestWorld3D.tsx](src/game/world/ForestWorld3D.tsx) | Owns survey interaction, eligibility, modal state and chapter-neutral Observatory discovery. |
| [silentMeridian.ts](src/game/observatory/silentMeridian.ts) | Provides design constants, range and save validation, and the finite-ray optics solver. |
| [SurveyCabinet.tsx](src/game/observatory/SurveyCabinet.tsx) | Builds the cabinet, collision, shutter, illuminated tray and in-world chart plane. |
| [SilentMeridianPanel.tsx](src/game/observatory/SilentMeridianPanel.tsx) | Provides keyboard/touch alignment, feedback, chart reading and recording actions. |
| [SilentMeridian.css](src/game/observatory/SilentMeridian.css) | Styles the survey prompt, dialog, and chart image. |
| [surveyChartArt.ts](src/game/observatory/surveyChartArt.ts) | Draws the chart inscription and routes for both the cabinet and Journal. |
| [test-silent-meridian.mjs](test-silent-meridian.mjs) | Tests optics, range, idempotence and v1–v4 reads. The recovery cases cover missing and invalid pointers, valid Chapter 2 and Chapter 3 pointers, Prologue saves and both chart states. |
| [test-silent-meridian-browser.mjs](test-silent-meridian-browser.mjs) | Exercises the rendered expedition, traversal, gating, emulated touch, Reservoir entry and camera framing. |

The puzzle, world-HUD stylesheet, top-down world, player controller, temple and Aqueduct changes match the accepted Phase 2 baseline. The shared interaction guard hides viewpoint prompts while a forest modal is open, consistent with the overlay exclusion. The `App.tsx` null-quest hydration change applies across saves. Production hydration fixtures exercised an explicit null quest, and the full expedition fixture uses an active quest.

## 3. Verification evidence

| Command or probe | Observed result and scope |
|---|---|
| `npm run build` | **Passed after the fix**, including `tsc -b`. Vite emitted the existing large-chunk advisory. The production service on port 3012 serves the verified `index-DDUXH52y.js` bundle. The final audit reused that build. |
| `tsc -p tsconfig.app.json --noEmit --incremental false`, equivalent command for `tsconfig.node.json`, `npm run lint`, `git diff --check` | **Passed in the final audit.** Both TypeScript commands used the repository-local compiler and exited 0. |
| `node test-phase1.mjs`, `node test-phase2.mjs`, `node test-phase3.mjs`, `node test-phase2-stabilization.mjs`, `node test-silent-meridian.mjs` | **Passed in the final audit.** The new recovery tests failed on the pre-fix Prologue fallback and passed after the change. The final rerun confirms the prior Node regressions and the complete save-reader and story-reconciliation cases. |
| `node test-silent-meridian-browser.mjs` | **All six cases passed after the fix**, exit 0. Expedition covered placement, input, panorama launch, partial and solved alignment reloads, immediate reload after recording, one Journal card and one saved chart ID, and preserved quest, chapter and rewards. Traversal, early gate, emulated touch, Silent Reservoir entry for both chart states, and front-camera framing with invalid saved detents also passed. |
| `node --input-type=module` production hydration smoke using Playwright on port 3012 | **Four cases passed after the fix.** Missing pointer in v1 and invalid pointer with the chart recorded in v4 recovered to Chapter 2. Saved Chapter 3 and Prologue remained at their saved chapters. |
| `node --input-type=module` in-memory Phase 2 parity probe | **80 cases passed in the final audit.** The probe varied v1–v4, recorded and unrecorded saves, and missing, null, invalid and recognized chapter IDs. Recovery cases matched the Phase 2 story result. Explicit IDs, survey eligibility, Codex entries and unlocked locations were preserved in the completed-Aqueduct fixtures. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3012/ node test-aqueduct-browser.mjs` | **Passed in the earlier implementation verification.** Actual output covered both branches, Master Control, sanctum, single reward, post-relic resume and Chapter 3 availability. |

### Responsive baseline classification

The Phase 3 implementation run of `TIDELINE_TEST_URL=http://127.0.0.1:3012/ node test-responsive-browser.mjs` timed out when the Journal HUD button intercepted a tap targeting **Open Forest Expedition Map [M]**. The same command with port 3014 and the verified Phase 2 build produced the same interception and exit code 1. The responsive script copies match byte-for-byte, and the shared HUD layout source matches the Phase 2 baseline. Earlier Phase 2 runs also passed the responsive suite. This classifies the interception as a **pre-existing intermittent responsive failure**. [Responsive test](test-responsive-browser.mjs#L80)

The audit reran the two commands sequentially. Both exited 0, including the three 2D scenarios, forest HUD navigation at all five viewports, and Aqueduct touch controls at all five viewports. The combined run ended with `Responsive exit codes current=0 baseline=0`.

## 4. Known limitations and outstanding checks

- **Physical-device checks pending.** Touch, prompt placement, focus and chart scrolling still need verification on actual mobile devices. The 390 × 844 touch result used Chromium emulation.
- A continuous walkthrough from Hollow Peak proper, around the terrace, to the Crown and back. The movement fixture begins at the upper approach `(16, −238)`, outside the Hollow Peak viewpoint, and uses a jump at the existing deck lip. The rear and vertical interaction limits have predicate coverage and still merit a live device check.
- Full panorama playback at normal and reduced motion on representative devices. Automated checks launched and skipped the panorama, and the retained images cover individual views. The existing armillary crosses the foreground from the northeast. Verify sustained framing and readable in-cabinet detail in live play.
- A retained post-Aqueduct checkpoint and an explicit null active quest in a complete expedition round-trip. The current expedition fixture compares the default Aqueduct payload and a non-null quest. The separate Phase 2 and Aqueduct regressions verify their respective save flows.

## 5. Risks and regressions

### F1 — Legacy chapter-pointer recovery resolved

Before the fix, `sanitizeStoryState()` supplied `prologue` for an absent or invalid pointer. Phase 3's `hasPostAqueductStory` guard then retained that fallback whenever Chapter 2 was completed and Chapter 3 was unlocked. The sanitizer now chooses `chapter_2` for missing or invalid values when the saved Chapter 2 state is complete. Explicit recognized values take precedence. The fallback depends only on chapter state, so the chart ID has no role in recovery. Legacy saves without a story payload still recover through the existing site, relic and quest reconciliation. [Sanitization](src/game/story/storyPersistence.ts#L28) · [Reconciliation guard](src/game/story/storyManager.ts#L232) · [App hydration](src/App.tsx#L124)

| Fixture | Verified result |
|---|---|
| Post-Aqueduct save with missing, null or invalid pointer | Recovers to `chapter_2`, matching Phase 2. |
| Post-Aqueduct save with an explicit recognized pointer | Retains the stored ID, including `chapter_1`, `chapter_2` and `chapter_3`. |
| Prologue save | Remains at `prologue`. |
| Recorded and unrecorded Silent Meridian saves | Same chapter recovery and gate outcomes. Recording remains a single Codex discovery. |

### F2 — Existing viewpoint progression behavior on the wider route

Hollow Peak and the Crown still trigger the legacy `ancient_site_discovered` reducer. A read-only probe replayed each event from Chapter 3 and obtained Chapter 1 on both. The Observatory uses the neutral Codex path, and the movement suite does not compare story state after passing the Crown. Keep the claim of chapter neutrality scoped to the Observatory expedition. The wider route behavior predates Phase 3. [Viewpoint dispatch](src/game/world/ForestWorld3D.tsx#L792) · [Legacy reducer](src/game/story/storyManager.ts#L120)

## 6. Final recommendation

**READY TO COMMIT.** The Phase 2 recovery regression is resolved, and the post-fix save/load and Observatory browser regressions passed. No additional commit blocker was identified in the reviewed Phase 3 diff. Physical-device acceptance remains pending, and the pre-existing HUD issue remains tracked separately.

The final audit updated this report only. Source, test scripts and repository history match their pre-audit state.
