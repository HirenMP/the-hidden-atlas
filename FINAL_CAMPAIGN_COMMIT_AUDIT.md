# Campaign Continuity and Multi-tab Save Integrity · final commit audit

**11 December 2026 · Branch `work` · HEAD `fe7b7cb1c0176e2fef0fb907205496e2136cd7cf`**

## Executive summary

The original stale-tab Map overwrite is fixed when updated tabs share one browser storage partition. Fresh Chromium runs verified the Aqueduct prerequisite, one Reservoir reward across competing attempts, live read-only progress, normal handoff and reload, safe retry after a rejected reward write, and v1–v4 compatibility. The Primordial Sanctuary has eight solutions with the unchanged solver.

**Commit blocker.** The ownership path reads storage twice. If the first read succeeds and the second throws once, the new owner mounts with a fresh game and autosaves over the valid save. A native Web Locks Chromium test reproduced the loss on startup and again when a waiting tab took over. The tested save went from 1,550 XP, a recorded Core and Chapter 4 to 0 XP, no Core and Prologue. This is an injected storage-read failure, with ordinary two-tab handoff as the passing control. [Original campaign audit](CAMPAIGN_FINAL_AUDIT.md) · [Campaign implementation](CAMPAIGN_CONTINUITY_IMPLEMENTATION_REPORT.md) · [Multi-tab implementation](MULTITAB_SAVE_INTEGRITY_REPORT.md) · [Phase 3 audit](PHASE3_FINAL_AUDIT.md)

## Architecture and verification

| Requirement | Result |
|---|---|
| 1 · Aqueduct prerequisite | **Pass.** `getCampaignLockReason` requires completed Chapter 2 for Reservoir entry. Dossier, Map and briefing, puzzle launch and render, and completion use the shared gate. A stale unlock list alone cannot restore access. The fresh browser suite exercised both renderers and the ordinary briefing transition. [Eligibility](src/game/story/campaignProgress.ts#L13) · [Launch guard](src/App.tsx#L331) · [Map and briefing](src/App.tsx#L561) |
| 2 · Reward and Chapter 4 saved together | **Pass on a successful write.** One v4 value contains XP, the Core, completed site and quest, completed Chapter 3 and the Chapter 4 handoff. Chapter 4 becomes available and selected. This transition completes Chapter 3. [Payload](src/App.tsx#L242) · [Commit path](src/App.tsx#L468) · [Story transition](src/game/story/storyManager.ts#L240) |
| 3 · Exactly once across simultaneous attempts | **Pass for updated tabs under normal storage operation.** Fresh Chromium observed one writer and one transition to a save containing the reward. The waiting tab could not launch the mission. Replay after handoff granted no reward. A separate duplicate-click test verified the in-memory callback guard. [Durable evidence](src/game/story/campaignProgress.ts#L28) · [Competing attempts](test-multitab-save-integrity-browser.mjs#L223) |
| 4 · Stale-tab overwrites | **Pass for updated lock participants.** Waiting tabs never mount the playable App, and the released writer closure rejects later writes. The original second-tab Map sequence and concurrent lifecycle signals preserved the full snapshot in Chromium. [Lock lifetime](src/game/save/saveSession.ts#L21) · [Autosave and flush](src/App.tsx#L280) |
| 5 · Live read-only progress | **Pass.** The waiting preview observes events for the save key, re-reads the initial snapshot after subscribing, and updates chapter, XP, relics and Map availability without writing. The fresh suite confirmed the preview updated and its write counter stayed at zero. [Preview](src/components/SaveSessionGate.tsx#L31) |
| 6 · Latest durable save at takeover | **Pass on normal handoff. Fails after an injected hydration-read exception.** The grant callback loads under the lock and the normal close and reload cases kept Chapter 4 and movement. The fault case below overwrote the valid snapshot. [Grant and load](src/game/save/saveSession.ts#L35) |
| 7 · Rejected Reservoir write and safe retry | **Pass.** An injected quota error left the old 800 XP save intact, gave no reward and left the aligned board retryable. Retry committed one reward. Current-session retry is verified. An unfinished board stays session-local. [Win handler](src/App.tsx#L469) · [Retry feedback](src/components/puzzle/PuzzleBoard.tsx#L132) |
| 8 · v1–v4 saves | **Pass for the valid fixtures.** Same key and v4 writes. Older payloads hydrate in the owner and preview with quest and Chapter 2 recovery, prior XP and relics, an explicit null quest focus, and chart data. [Save reader](src/game/save/saveManager.ts#L91) · [Version cases](test-multitab-save-integrity-browser.mjs#L242) |
| 9 · Phase 2 and Phase 3 | **Pass within recorded coverage.** Fresh Node verifies Aqueduct recovery, optional board rotations, legacy pointers, 64 mirror alignments and idempotent Journal discovery. Fresh campaign Chromium verifies the 2D Journal chart. The implementation's full Aqueduct and six-case Silent Meridian browser runs passed. The committed Observatory design, geometry, Journal, and regressions are unchanged. [Phase 2 tests](test-phase2-stabilization.mjs) · [Phase 3 tests](test-silent-meridian.mjs) · [Implementation verification](MULTITAB_SAVE_INTEGRITY_REPORT.md#verification) |
| 10 · Sanctuary solvability | **Pass.** The final inlet remains fixed and west-facing. Fresh solver enumeration returned **8 of 16,384** allowed rotations, including equivalent symmetric tile orientations. The fresh campaign browser suite also solved the rendered board. [Inlet](src/game/puzzleLevels.ts#L156) · [Solver regression](test-campaign-continuity.mjs) |
| 11 · Evidence provenance | Final implementation commands and results are traceable. The fresh runs, historical final runs and injected failure are distinguished below. |
| 12 · Working-tree preservation | **Pass.** The previous Phase 2 changes survive and all 35 paths present at audit entry retained their bytes. Checks are detailed in the inventory. |

## Synchronization and reward transaction

The browser holds an exclusive lock named `tideline_forest_save_v2:writer` while the grant callback awaits its ownership promise. The playable App mounts after a session is published. Its gameplay writes all flow through the ownership-scoped function. On trusted `pagehide`, the App attempts a synchronous flush before release. The released session immediately fences its own future writes, even before the promise settles. `beforeunload` attempts a flush and retains ownership if navigation is canceled. A persisted back/forward cache page reloads to acquire a fresh session. [Lock scope](src/game/save/saveSession.ts#L23) · [Page lifecycle](src/App.tsx#L290) · [Cache restoration](src/components/SaveSessionGate.tsx#L15)

Reservoir completion calculates the next campaign, quest and player state, writes it synchronously, then records the success guard, latest snapshot, UI and toast. A rejected `setItem` leaves the guard unset and the prior save available. The ordinary autosave uses the latest rendered snapshot ref, and the successful Reservoir transaction updates that ref before returning from the event handler. A later owner suppresses replay rewards from existing completion evidence when that evidence is hydrated. This establishes one stored browser transaction for the tested successful win, with gameplay writes serialized among cooperating tabs. [Autosave](src/App.tsx#L280) · [Win handler](src/App.tsx#L469) · [Replay evidence](src/game/story/campaignProgress.ts#L84) · [Storage write](src/game/save/saveManager.ts#L72)

### High severity · a failed load can overwrite a valid save

The lock callback calls `localStorage.getItem(SAVE_KEY)` as a preliminary check and discards its value. `loadGame()` then performs a second read. Its catch returns `null` for a read exception, using the same return value as an absent key. The outer lock callback still publishes a writable session. The App sees `initialSave: null`, starts a fresh Prologue and writes those defaults in its normal autosave. Browser serialization of writers does not protect the stored data from the faulty owner. [Double read](src/game/save/saveSession.ts#L35) · [Read error and null return](src/game/save/saveManager.ts#L91) · [Fresh-game defaults](src/App.tsx#L83) · [Autosave](src/App.tsx#L280)

The read-only audit ran two inline Playwright probes using `node --input-type=module` against production asset `index-wHf0DljW.js`. The probes used isolated Chromium storage and native Web Locks. They seeded a valid completed Reservoir save, then wrapped `Storage.getItem` to throw one `SecurityError` on the designated read inside a granted lock. Subsequent writes were allowed. No real browser storage outage or user save was involved.

| Probe case | Observed durable outcome |
|---|---|
| No fault | Owner autosaved 1,550 XP, one Core, the completed Reservoir and Chapter 4. |
| Fault on first read after grant | Read-only error state. Zero save writes. The exact seeded campaign data survived. |
| Fault on second read after grant | Playable session started. Autosave replaced the saved state with 0 XP, Prologue, no Core and no Reservoir completion. |
| Existing owner closes with a waiting tab | The waiting preview showed 1,550 XP and Chapter 4 before handoff. With the same second-read fault on grant, it mounted play and autosaved 0 XP, Prologue and an empty relic list. |

Both probes exited 0 because their assertions reproduced the expected control and failure outcomes. This reset erases the evidence that prevents another Reservoir reward once a player reaches it again. The ordinary Chromium tests exercise healthy reads and a failed reward **write**. They do not exercise a failed **hydration read**.

**Required before commit.** Use a single authoritative read under the lock. Distinguish a loaded save, a genuinely absent save and a read or decode failure. Keep the game read-only and preserve the existing key when loading fails. Add a regression with a valid Chapter 4 save, a failure after grant, and a successful retry or subsequent owner.

### Scope of the guarantee

Web Locks are advisory to browser clients. An updated tab can still share the key with pre-update code already open, which can write without the lock. Close or reload pre-update tabs when changing builds. Browser writes require a Web Locks-capable secure context and storage permission. Without locking, the updated app remains a read-only preview. A hard interruption can lose ordinary changes still awaiting autosave, and no physical disk durability or cross-device synchronization was tested. [Supported scope](MULTITAB_SAVE_INTEGRITY_REPORT.md#limitations-and-remaining-manual-verification)

## Regression evidence

| Provenance and command | Observed result |
|---|---|
| **Fresh** · `node test-phase1.mjs`, `node test-phase2.mjs`, `node test-phase3.mjs`, `node test-phase2-stabilization.mjs`, `node test-silent-meridian.mjs`, `node test-campaign-continuity.mjs` | Six suites passed, exit 0. The expected corrupt-JSON fixture and existing Rapier initialization warnings appeared. |
| **Fresh** · `./node_modules/.bin/tsc -p tsconfig.app.json --noEmit --incremental false`, equivalent command for `tsconfig.node.json`, `npm run lint`, `git diff --check`, `git diff --cached --check` | Exited 0. TypeScript emitted no files. |
| **Fresh** · `TIDELINE_TEST_URL=http://127.0.0.1:3017/ timeout 450s node test-multitab-save-integrity-browser.mjs` | Exited 0. All six scenarios, simultaneous startup and attempts, rejected-write retry, and absent Web Locks passed. |
| **Fresh** · `TIDELINE_TEST_URL=http://127.0.0.1:3017/ timeout 550s node test-campaign-continuity-browser.mjs` | Exited 0. Early gates, reload, both entry routes, immediate win save and replay, chart retention and rendered Sanctuary solve passed. |
| **Fresh** · inline Node/Chromium arbitration and load-failure probes on port 3017 | Both exited 0 with the control and data-loss results above. |
| **Implementation final run** · `npm run build` | Exited 0 and produced `index-wHf0DljW.js` with the existing size advisory. The audit served that existing artifact using `python3 -m http.server 3017 --bind 127.0.0.1 --directory dist`, verified the asset name, and performed no rebuild. |
| **Implementation final run** · Aqueduct browser on port 3016, Silent Meridian browser on port 3015, responsive browser on port 3016 | Each exited 0 in the recorded final run. The Meridian run passed six cases. The responsive run passed all five viewports and three 2D cases after two unsuccessful attempts, including the documented Journal tap interception. These three full browser suites were not rerun in this audit. [Exact implementation commands](MULTITAB_SAVE_INTEGRITY_REPORT.md#verification) · [Responsive baseline](PHASE3_FINAL_AUDIT.md#responsive-baseline-classification) |

## Complete working-tree inventory

At entry, the working tree contained **19 unstaged tracked modifications and 16 untracked files**. The tracked diff had 655 additions and 253 removals. The index was empty. This audit adds one untracked document. Existing ignored build output and dependencies are outside the pending changes.

| Tracked modified path | Provenance and change |
|---|---|
| [src/App.tsx](src/App.tsx) | Phase 2 resume, campaign gates and handoff, ownership-scoped saves and reward write acknowledgment. |
| [src/components/AdventureMap.tsx](src/components/AdventureMap.tsx) | Campaign selection and shared read-only Map. |
| [src/components/puzzle/Puzzle.css](src/components/puzzle/Puzzle.css) | Phase 2 responsive board layout. |
| [src/components/puzzle/PuzzleBoard.tsx](src/components/puzzle/PuzzleBoard.tsx) | Phase 2 tile rotation persistence and save-failure retry. |
| [src/components/world/ForestWorld.css](src/components/world/ForestWorld.css) | Phase 2 HUD layout, touch target and scrolling changes. |
| [src/components/world/MissionDossierDrawer.tsx](src/components/world/MissionDossierDrawer.tsx) | Campaign-specific lock message and disabled launch. |
| [src/components/world/TopDownForestWorld.tsx](src/components/world/TopDownForestWorld.tsx) | Phase 2 spawn and player saves plus campaign locks and live Journal story. |
| [src/game/player/PlayerController.tsx](src/game/player/PlayerController.tsx) | Phase 2 underground recovery bounds. |
| [src/game/puzzleLevels.ts](src/game/puzzleLevels.ts) | Primordial Sanctuary inlet rotation. |
| [src/game/save/saveManager.ts](src/game/save/saveManager.ts) | Storage getter moved inside the existing read and write error handlers. |
| [src/game/story/storyManager.ts](src/game/story/storyManager.ts) | Reservoir events, chapter pointer handling and neutral optional discoveries. |
| [src/game/story/storyPersistence.ts](src/game/story/storyPersistence.ts) | Chapter 4 recovery after durable Chapter 3 completion. |
| [src/game/story/storyTypes.ts](src/game/story/storyTypes.ts) | Reservoir event identifiers. |
| [src/game/temple/SunkenTemple.css](src/game/temple/SunkenTemple.css) | Phase 2 prompt, scrolling and touch controls layout. |
| [src/game/temple/SunkenWaterGateTemple3D.tsx](src/game/temple/SunkenWaterGateTemple3D.tsx) | Phase 2 shared touch support. |
| [src/game/temple/WhisperingAqueductTemple3D.tsx](src/game/temple/WhisperingAqueductTemple3D.tsx) | Phase 2 collision, movement, hints, controls and board resume. |
| [src/game/temple/aqueductTypes.ts](src/game/temple/aqueductTypes.ts) | Phase 2 progress, checkpoint and rotation normalization. |
| [src/game/world/ForestWorld3D.tsx](src/game/world/ForestWorld3D.tsx) | Campaign locks and chapter-neutral viewpoint discovery. |
| [src/main.tsx](src/main.tsx) | Mounts the save ownership gate. |

| Untracked path | Provenance and contents |
|---|---|
| [CAMPAIGN_CONTINUITY_IMPLEMENTATION_REPORT.md](CAMPAIGN_CONTINUITY_IMPLEMENTATION_REPORT.md) | Campaign changes and test history. |
| [CAMPAIGN_FINAL_AUDIT.md](CAMPAIGN_FINAL_AUDIT.md) | Original stale-tab reproduction and audit. |
| [MULTITAB_SAVE_INTEGRITY_REPORT.md](MULTITAB_SAVE_INTEGRITY_REPORT.md) | Lock implementation, write-failure retry and test history. |
| [NEXT_MILESTONE_AUDIT.md](NEXT_MILESTONE_AUDIT.md) | Campaign scope and original preservation inventory. |
| [PHASE2_STABILIZATION_REPORT.md](PHASE2_STABILIZATION_REPORT.md) | Accepted Phase 2 scope and verification. |
| [PROJECT_MASTER_PLAN.md](PROJECT_MASTER_PLAN.md) | Original planning reference, identical to the supplied attachment. |
| [src/components/SaveSessionGate.tsx](src/components/SaveSessionGate.tsx) | Required ownership gate and live waiting preview. |
| [src/game/save/saveSession.ts](src/game/save/saveSession.ts) | Required Web Locks runtime and ownership-scoped save API. |
| [src/game/story/campaignProgress.ts](src/game/story/campaignProgress.ts) | Required campaign gating, restore and reward code. |
| [src/game/temple/TempleTouchControls.tsx](src/game/temple/TempleTouchControls.tsx) | Required Phase 2 touch controls for both temple scenes. |
| [test-aqueduct-browser.mjs](test-aqueduct-browser.mjs) | Phase 2 traversal, mechanism and save regression. |
| [test-campaign-continuity-browser.mjs](test-campaign-continuity-browser.mjs) | Campaign entry, transaction, reload, replay and board coverage. |
| [test-campaign-continuity.mjs](test-campaign-continuity.mjs) | Campaign, fixture and solver tests. |
| [test-multitab-save-integrity-browser.mjs](test-multitab-save-integrity-browser.mjs) | Ownership, handoff, concurrency, recovery and write-retry tests. |
| [test-phase2-stabilization.mjs](test-phase2-stabilization.mjs) | Phase 2 mechanism recovery and save tests. |
| [test-responsive-browser.mjs](test-responsive-browser.mjs) | Five-viewport responsive and 2D save tests. |
| [FINAL_CAMPAIGN_COMMIT_AUDIT.md](FINAL_CAMPAIGN_COMMIT_AUDIT.md) | Current read-only audit deliverable. |

Compared against the saved pre-multi-tab snapshot, **26 of 29** paths were byte-identical. The three differences were the documented overlaps in `App.tsx`, `AdventureMap.tsx` and `PuzzleBoard.tsx`. The PuzzleBoard's Phase 2 rotation hunks were preserved. The full original Phase 2 patch passed a reverse dry run in scratch after substituting the exact pre-multi-tab PuzzleBoard snapshot, and the audit checked that only the two deliberate retry edits distinguished that snapshot from the current board. The solver, committed Phase 3 assets and tests, existing reports, HEAD, and empty index were preserved. SHA-256 checks across the audit also matched every original pending path and both Git patches.

## Remaining manual checks

- Verify storage access, ownership, tab handoff, real back/forward cache restoration, and suspension on Safari, Firefox and physical mobile browsers.
- Confirm whole-route fresh-game progression, real touch and orientation behavior, chart scrolling, full Observatory panorama and traversal, and integrated-GPU performance. The current Chromium runs include game fixtures and emulated touch. Physical-device and cross-browser verification remain pending.
- Retain the pre-existing responsive Journal/Map interception as a separately tracked issue. The implementation's final responsive run passed after earlier failures.

## Final recommendation

**NOT READY TO COMMIT**
