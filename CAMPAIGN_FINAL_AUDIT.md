# Campaign Continuity and the Chapter 3 Handoff · final audit

**11 December 2026 · Branch `work` · HEAD `fe7b7cb1c0176e2fef0fb907205496e2136cd7cf`**

## Executive summary

The Reservoir prerequisite works through both forest renderers, map and briefing, the next-section transition, and reload. In a single Chromium tab, the first Reservoir win wrote its reward and Chapter 4 handoff together, and a normal reload and replay retained one reward. Versions 1–4 passed the save fixtures. The Silent Meridian remains optional and chapter-neutral. The corrected Primordial Sanctuary inlet has eight solver-confirmed solutions.

**Commit blocker.** A second tab sharing the same save can overwrite a successfully persisted Reservoir win with pre-win state during ordinary Map navigation. The fresh Chromium reproduction lost 750 XP, the Core, the completed quest and Chapter 4. Reloading the stale tab let it grant the win and show the reward toast again. The audited persistence guarantee therefore holds only while one live session writes the save. Existing Phase 2 work was preserved, and the audit changed only this document. [Milestone audit](NEXT_MILESTONE_AUDIT.md) · [Implementation report](CAMPAIGN_CONTINUITY_IMPLEMENTATION_REPORT.md) · [Phase 3 audit](PHASE3_FINAL_AUDIT.md)

## Campaign progression verification

| Entry point or transition | Audit result |
|---|---|
| Surface dossier in 3D and 2D | **Pass.** Both display the prerequisite, and the App's world launch callback checks it before changing screens or accepting the quest. Chromium verified denial in both renderers before and after reload from a fixture containing stale unlocks. Inspecting the ruins remains available. [3D dossier](src/game/world/ForestWorld3D.tsx#L1299) · [2D dossier](src/components/world/TopDownForestWorld.tsx#L692) · [World launch](src/App.tsx#L335) |
| Adventure Map, location preview, briefing and board | **Pass.** Campaign status determines the cards. Selection and the shared puzzle launcher check the same prerequisite, and the puzzle render and win handler guard the selected location. Chromium verified disabled Reservoir and Sanctuary cards before the Aqueduct, with legitimate launch by dossier and briefing after completion. [Eligibility](src/game/story/campaignProgress.ts#L13) · [Navigation](src/App.tsx#L555) · [Board render](src/App.tsx#L730) |
| Internal handoff | **Pass.** The next-section handler rechecks eligibility. The generic Aqueduct board now records its story handoff. The dedicated Aqueduct uses its existing relic and surface-return path. The generic board-to-briefing transition passed in the browser, and the dedicated Aqueduct remains covered by its full browser journey. [Aqueduct return](src/App.tsx#L439) · [Generic transition](src/App.tsx#L493) · [Next section](src/App.tsx#L567) |
| Save restore and direct launch | **Pass.** The reader normalizes an unsupported saved puzzle screen to world. A saved active quest or unlock list alone cannot authorize Chapter 3. Valid Aqueduct story, quest, site, relic or sanitized completed sanctum evidence restores eligibility. Tests cover legitimate old saves and a sanctum reached before collecting the relic. [Save reader](src/game/save/saveManager.ts#L91) · [Campaign restore](src/game/story/campaignProgress.ts#L51) |
| Chapter 3 → Chapter 4 | **Pass in a single session.** Eligible entry sets Chapter 3 in progress. A win completes it, opens **Beyond the Forbidden Forest** and advances the pointer to Chapter 4. Normal reload retains it. Legitimate later pointers survive reconciliation. An old out-of-order Reservoir reward remains earned and does not open the campaign before the Aqueduct. The Primordial Sanctuary is the existing next map board. Its solve has no authored Chapter 4 story event. [Story transitions](src/game/story/storyManager.ts#L233) · [Pointer recovery](src/game/story/storyPersistence.ts#L28) |
| Optional discoveries | **Pass.** Viewpoints use a neutral Codex unlock. The old discovery reducer also distinguishes the Sunken Gate from optional Codex IDs. The design lock, cabinet, optics, panorama and 315° chart remain unchanged. The chart records once and has no role in Reservoir eligibility or chapter recovery. The new 2D Journal path displays the same saved chart. [Viewpoint dispatch](src/game/world/ForestWorld3D.tsx#L792) · [Survey gate](src/game/observatory/silentMeridian.ts#L34) · [Browser coverage](test-campaign-continuity-browser.mjs#L158) |

## Rewards and save persistence

**Normal same-tab flow.** The guarded win handler computes the full reward and progression snapshot, writes it synchronously to the existing v4 key, and then updates React state. The browser test reads the key in the same task as two winning clicks, before a debounced save. It sees 1,550 XP from an 800 XP fixture, one Core, one completed site, a completed quest and Chapter 3, `chapter_4` selected and location 4 available. The same test reloads and replays without adding another reward. The in-memory fixtures verify versions 1–4, replay, interrupted pre-win reload, legacy completion evidence, Prologue behavior, and recovery to Chapter 2 for a missing or invalid pointer in a post-Aqueduct save before Reservoir completion. [Snapshot writer](src/App.tsx#L241) · [Win handler](src/App.tsx#L464) · [Save fixtures](test-campaign-continuity.mjs)

**High severity · stale tabs can erase a successful win.** Both tabs initialize their state once and share `tideline_forest_save_v2`. The debounced and lifecycle saves each write a whole snapshot without comparing it with the current stored progress. The new win guard is local to one App instance. After a successful write, a still-open tab carrying an older snapshot can erase the reward and chapter evidence. The existing save architecture predates the milestone. The observed data loss affects the new Reservoir durability and replay criteria. [App initialization](src/App.tsx#L49) · [Autosave and lifecycle flush](src/App.tsx#L279) · [Storage write](src/game/save/saveManager.ts#L72)

Fresh reproduction used `node --input-type=module` with Playwright Chromium, one isolated browser context and two pages on the existing production bundle `index-B72O7DwO.js`. Both pages loaded the same valid post-Aqueduct v4 fixture before either played the Reservoir. After setup, the test used the normal dossier, board, Map and browser reload.

| Step | Observed stored state |
|---|---|
| Tab A solves the Reservoir. Inspect the same-task write and wait for A's debounced save. | 1,550 XP, one Core, Reservoir site and quest complete, Chapter 3 complete, Chapter 4 selected. |
| Tab B opens the Expedition Map. Wait for its normal autosave. | 800 XP, zero Cores, no completed Reservoir site, quest and Chapter 3 available, Chapter 2 selected. |
| Reload Tab B and solve from its dossier. | New 750 XP award toast and one Core. The save returns to 1,550 XP and Chapter 4. The stored total on both wins was 1,550 XP. |

The inline probe exited 0 because it asserted and observed the regression. The second tab remained open after the first successful write and replaced that write when the player opened the Map.

## Puzzle solver evidence

The Primordial Sanctuary destination at zero-based row 4, column 4 stays fixed. The prior rotation `3` opens south off the board edge. Rotation `0` opens west toward the existing route. A fresh in-memory `node --input-type=module` run enumerated the **16,384** allowed rotations with the unchanged runtime solver. The south inlet produced **zero** solutions and the west inlet produced **eight**, counting symmetric tile orientations. The fresh campaign browser suite solved the rendered board. [Destination configuration](src/game/puzzleLevels.ts#L156) · [Solver regression](test-campaign-continuity.mjs)

## Phase 2 and Phase 3 evidence

### Executed in this audit

| Command | Result |
|---|---|
| `node test-phase1.mjs`, `node test-phase2.mjs`, `node test-phase3.mjs`, `node test-phase2-stabilization.mjs`, `node test-silent-meridian.mjs`, `node test-campaign-continuity.mjs` | All exited 0. Covered the earlier engine and quest baseline, Aqueduct save fixtures, 64 survey alignments and idempotent discoveries, legacy Chapter 2 recovery, campaign save fixtures and Sanctuary solvability. The corrupt JSON fixture warned as expected and Rapier printed its existing initialization deprecation. |
| `./node_modules/.bin/tsc -p tsconfig.app.json --noEmit --incremental false`, equivalent command for `tsconfig.node.json`, `npm run lint`, `git diff --check`, `git diff --cached --check` | Exited 0. The type checks emitted no files. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3012/ timeout 540s node test-campaign-continuity-browser.mjs` | Exited 0 on the retained production build. Verified both early gates, map and briefing, instant persisted win, subsequent normal replay, one chart in the 2D Journal and Sanctuary solve. This harness uses one page per context and does not exercise stale-tab writes. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3012/ timeout 600s node test-aqueduct-browser.mjs` | Exited 0. Verified descent, both branches, checkpoint and mechanism reloads, the Master Control board, sanctum, one reward, post-relic temple resume and the surface handoff to Chapter 3. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3012/ timeout 600s node test-responsive-browser.mjs` | Exited 0. All three 2D spawn cases and the five viewport sizes for forest HUD and Aqueduct touch and scrolling passed. |
| `env -u TIDELINE_SCREEN_DIR TIDELINE_TEST_URL=http://127.0.0.1:3013/ timeout 850s node test-silent-meridian-browser.mjs` | The first fresh run exited 1 on its initial test-hook readiness timeout. The previous dev service was unreachable on follow-up. Its six-case successful run from the implementation turn remains historical evidence. |
| `env -u TIDELINE_SCREEN_DIR TIDELINE_TEST_URL=http://127.0.0.1:3013/ timeout 650s node test-silent-meridian-browser.mjs expedition early` | Both selected cases passed, exit 0, using a restarted Vite dev service with its cache in `/tmp`. Verified live placement, range, panorama, mirror solve, partial and completed reloads, one recorded chart, unchanged plot and rewards, and the early legacy gate. |
| Inline Node and Playwright two-tab probe, production port 3012 · inline Node inlet enumeration | Actual outputs establish the data-loss blocker and the 0-versus-8 solution comparison above. |

### Prior command provenance

The implementation turn shows successful command output for `npm run build`, all six Node runs, TypeScript, lint and the four Chromium suites. The final production build emitted `index-B72O7DwO.js` with Vite's existing size advisory. The current audit confirmed the served HTML references that asset and reused it. Building again would rewrite generated files, so the build result here is historical. Earlier campaign browser locator failures were corrected in the harness and the full command was then run to exit 0. The Phase 3 audit's saved-pointer parity, production hydration and responsive baseline comparisons refer to their recorded earlier runs. The responsive interception was seen in both the Phase 2 and Phase 3 baseline builds, so it remains a pre-existing intermittent issue. [Implementation commands](CAMPAIGN_CONTINUITY_IMPLEMENTATION_REPORT.md#verification) · [Phase 2 validation](PHASE2_STABILIZATION_REPORT.md#validation) · [Phase 3 evidence](PHASE3_FINAL_AUDIT.md#3-verification-evidence)

## Complete Git working-tree inventory

The index started empty and stayed empty. Before this deliverable there were **17 unstaged tracked modifications and 11 untracked paths**. There were no tracked deletions or renames. Eight tracked paths are Phase 2 only, seven are campaign only, and two carry both. The tracked delta against HEAD has 611 additions and 227 removals. This audit adds one untracked report. Ignored `dist/` and `node_modules/` are existing generated build and dependency directories outside the 28 reviewed paths.

| Tracked modified path | Origin and contents |
|---|---|
| [src/App.tsx](src/App.tsx) | **Phase 2 and campaign.** Preserved post-relic Aqueduct resume. Adds canonical quest focus, gate and navigation, campaign hydration and the complete win save. |
| [src/components/AdventureMap.tsx](src/components/AdventureMap.tsx) | **Campaign.** Lets the App validate each map selection before entering the location. |
| [src/components/puzzle/Puzzle.css](src/components/puzzle/Puzzle.css) | **Phase 2.** Narrow layout and board/action spacing. |
| [src/components/puzzle/PuzzleBoard.tsx](src/components/puzzle/PuzzleBoard.tsx) | **Phase 2.** Optional initial tile rotations and callbacks for changes, undo and restart. Used by the Aqueduct. |
| [src/components/world/ForestWorld.css](src/components/world/ForestWorld.css) | **Phase 2.** Responsive HUD layout, touch targets and settings scrolling. |
| [src/components/world/MissionDossierDrawer.tsx](src/components/world/MissionDossierDrawer.tsx) | **Campaign.** Shared locked action label with site-specific prerequisite text. |
| [src/components/world/TopDownForestWorld.tsx](src/components/world/TopDownForestWorld.tsx) | **Phase 2 and campaign.** Preserves tent spawn correction, collision and periodic position/stamina save. Adds dossier gating and live story data for the Journal. |
| [src/game/player/PlayerController.tsx](src/game/player/PlayerController.tsx) | **Phase 2.** Scene-specific underground recovery bounds with existing Gate defaults. |
| [src/game/puzzleLevels.ts](src/game/puzzleLevels.ts) | **Campaign.** Only the fixed Primordial Sanctuary inlet rotation. |
| [src/game/story/storyManager.ts](src/game/story/storyManager.ts) | **Campaign.** Reservoir lifecycle, pointer preservation, neutral optional discoveries and legacy evidence identifiers. |
| [src/game/story/storyPersistence.ts](src/game/story/storyPersistence.ts) | **Campaign.** Chapter 4 fallback for missing or invalid pointers after durable Chapter 3 completion. |
| [src/game/story/storyTypes.ts](src/game/story/storyTypes.ts) | **Campaign.** Reservoir entry and restoration event IDs. |
| [src/game/temple/SunkenTemple.css](src/game/temple/SunkenTemple.css) | **Phase 2.** Shared narrow overlays, controls and prompt stability. |
| [src/game/temple/SunkenWaterGateTemple3D.tsx](src/game/temple/SunkenWaterGateTemple3D.tsx) | **Phase 2.** Shared temple touch movement integration. |
| [src/game/temple/WhisperingAqueductTemple3D.tsx](src/game/temple/WhisperingAqueductTemple3D.tsx) | **Phase 2.** Safety bounds, ramps and colliders, touch, valid texture, authored hint progression, and master-board resume. |
| [src/game/temple/aqueductTypes.ts](src/game/temple/aqueductTypes.ts) | **Phase 2.** Save normalization for checkpoints, mechanisms, optional rotations and hints. |
| [src/game/world/ForestWorld3D.tsx](src/game/world/ForestWorld3D.tsx) | **Campaign.** Shared dossier lock and optional viewpoint Codex routing. |

| Untracked path | Origin and contents |
|---|---|
| [CAMPAIGN_CONTINUITY_IMPLEMENTATION_REPORT.md](CAMPAIGN_CONTINUITY_IMPLEMENTATION_REPORT.md) | **Campaign.** Implementation, commands, observed results and manual checks. |
| [NEXT_MILESTONE_AUDIT.md](NEXT_MILESTONE_AUDIT.md) | **Prior audit.** Authoritative scope, original 16-path inventory and evidence. |
| [PHASE2_STABILIZATION_REPORT.md](PHASE2_STABILIZATION_REPORT.md) | **Phase 2.** Accepted stabilization record, defects, scope and test matrix. |
| [PROJECT_MASTER_PLAN.md](PROJECT_MASTER_PLAN.md) | **Phase 2 planning reference.** Matches the supplied attachment byte for byte. |
| [src/game/story/campaignProgress.ts](src/game/story/campaignProgress.ts) | **Campaign.** Required runtime dependency for shared eligibility, recovery and reward calculation. |
| [src/game/temple/TempleTouchControls.tsx](src/game/temple/TempleTouchControls.tsx) | **Phase 2.** Required runtime dependency imported by both temple scenes. Handles pointer capture and cleanup. |
| [test-aqueduct-browser.mjs](test-aqueduct-browser.mjs) | **Phase 2.** Dossier, branches, board, post-relic reload and surface-return regression. |
| [test-campaign-continuity-browser.mjs](test-campaign-continuity-browser.mjs) | **Campaign.** Production route, win write, replay, 2D Journal and Sanctuary. |
| [test-campaign-continuity.mjs](test-campaign-continuity.mjs) | **Campaign.** Save matrix, gates, story idempotence and exhaustive solver checks. |
| [test-phase2-stabilization.mjs](test-phase2-stabilization.mjs) | **Phase 2.** v1–v4, malformed data, checkpoint and hint recovery. |
| [test-responsive-browser.mjs](test-responsive-browser.mjs) | **Phase 2.** 2D spawn and save, five viewport sizes for HUD and Aqueduct controls. |
| [CAMPAIGN_FINAL_AUDIT.md](CAMPAIGN_FINAL_AUDIT.md) | **Current audit.** Only file added by this review. |

Fourteen of the 16 existing Phase 2 paths match the saved pre-campaign snapshot byte for byte. The exact original Phase 2 patch passes a reverse dry run, including the existing changes in the two overlap files. `NEXT_MILESTONE_AUDIT.md` also matches its snapshot. The Observatory module, scenery, chart, Journal component, Phase 3 records and Phase 3 tests match the commit. No unrelated overwritten, generated or disposable path was identified among the original 28. The two untracked runtime modules are required alongside their callers.

Before and after the audit, SHA-256 fingerprints matched for all 28 original pending paths, the index and both Git patches. HEAD stayed at the stated checkpoint.

## Remaining risks and manual validation

- **Release blocker:** protect a completed reward and chapter state from older live writers. The existing autosave and page lifecycle flush share the same overwrite behavior.
- If a storage write fails, the win handler still advances the in-memory session and can show the reward. Subsequent autosaves can retry. Browser quota or denied-storage recovery was inspected in code and remains unverified in this audit.
- Before release, perform a fresh Prologue-to-Reservoir walkthrough, real mobile touch and orientation checks, Safari and Firefox desktop checks, and integrated-GPU profiling. Phase 3 manual checks still include the continuous Hollow Peak route, full panorama playback at both motion settings, and real-device input and framing. The Chromium runs use seeded saves, emulated touch where enabled, and software WebGL for the existing 3D suites.
- Generic Reservoir rotations remain session-local before a win. The existing Chapter 4 story title and next playable map board remain separate. The historical Journal/Map interception stays tracked under Phase 2.

## Recommended next milestone

**Save durability and release validation.** Keep Reservoir completion and its reward as one coherent saved update and prevent a stale writer from replacing it. Choose and verify a single-active-session policy or a conflict-aware save strategy that preserves later progress and optional discoveries. Add same-origin two-tab regressions for delayed autosaves, closing or reloading the stale tab, and simultaneous completion. Verify one reward and a durable Chapter 4 handoff, plus v1–v4 compatibility and visible recovery when storage cannot save. Then rerun the single-tab campaign, Aqueduct and Silent Meridian journeys and record the pending device checks. Preserve the full Phase 2 and campaign inventory for the eventual commit.

## Final recommendation

**NOT READY TO COMMIT**
