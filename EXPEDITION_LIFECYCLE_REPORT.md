# Expedition lifecycle

Local development on integration/hidden-atlas from c3047b8d8d1192a2e5dea776bfc05a4f30581d7b. Scope follows PROJECT_MASTER_PLAN.md §§8.1, 8.6, 8.10, 10.1 and 12.

## State and navigation

Previously the save gate mounted gameplay immediately on acquisition. App selected world or the entered Aqueduct and restored pending endings first. Home replaced the screen and the save builder interpreted non-temple screens as world. That could lose checkpoint identity. There was no shared pause.

1. Waiting tabs retain the read-only gate. The owner validates and migrates before mounting App. Blocked reads, unsupported data and migration faults still show recovery with retry and available original/current exports.
2. An unfinished solved Basin opens EndingBook first. Its existing resume, epilogue and credits rules apply. A seen ending returns to normal Home on reload. The opening prologue starts with a fresh 3D expedition. Home never marks a cinematic viewed.
3. A confirmed empty slot shows Start Expedition. Returning players see Continue Adventure. No game renderer or pending write is created by first visiting Home. The Home atlas supports world sheet, Basin, dossier and briefing. Its primary briefing action returns to the current expedition. Use the existing field navigation for mission launch. Browsing does not teleport the player or overwrite a suspended board.
4. Gameplay owns screen, mission and checkpoint independently of the menu. Existing saves retain campaign reconciliation, world coordinates, Threshold spawn rules, Sanctuary/Gallery stations and supported board drafts. A saved entered Aqueduct restores its underground checkpoint in 3D. Its 2D fallback keeps the underlying checkpoint selected. Sunken Gate interior reloads use the existing forest fallback. Arbitrary temporary puzzle layouts, undo history, exact interior coordinates and cinematic playback times have no new durable representation.
5. Pause keeps the same mounted scene. Returning Home through Pause writes the supported checkpoint first. Failure leaves the menu open with retry guidance. On success Home has no lifecycle flush payload. Continue resumes the mounted scene, including transient edits. Reload resumes only the last supported durable checkpoint. Pause and navigation are absent from save data.

## Replacement safety

The owner sees New Expedition only with an expedition present. The confirmation identifies chapter, XP and relic count, offers the existing lossless export and defaults to Cancel. Confirmation requests a new writer from SaveSession. It checks the grant, generation and expected slot, validates a fresh v5 envelope and uses the existing synchronous compare and single setItem path. No prior removal. Quota, conflict and released-session failures cannot rotate the generation. Success retires previous writes, replacement requests and releases before remount. Audio and graphics keys are separate. An immediately interrupted reset leaves a valid fresh slot. No additional slot, customization fields or version change.

The existing key remains tideline_forest_save_v2. Web Locks protect cooperating writers only. External writers can race storage operations and previously distributed clients can destroy unmigrated v4 progress. Export before replacing. There is no server backup.

## Pause and input

App owns the menu and derives one frozen state. SceneCanvas switches R3F to never, stopping frame subscribers including Rapier, controllers, camera and wildlife. Resuming restarts the renderer clock. The scoped expeditionClock cancels and re-arms 2D world and interior frames, wind, dialogue, temple cooldowns, transitions and restoration timers on game time. Input clears on blur and suspension clears buffered jump, joystick, camera drag and horizontal travel. Vertical velocity remains for airborne continuation. UI animations, status toast expiry, loading, storage ownership and audio already playing can continue. Graphics changes propagate to mounted renderers. Renderer switching stays in normal gameplay settings or initial Home to avoid tearing down a paused scene.

Native dialogs own focus and Escape. Cinematics retain skip rules. P and the inline Pause control can pause a mechanism without closing its dialog. Escape otherwise pauses gameplay or backs out of the current menu layer. Journal, Settings and map are also available via J, G and M on the pause sheet. Text entry and menu key events are isolated from window gameplay shortcuts. Presentation uses atlas tokens and native dialogs.

## Captures

Local Chromium UI captures for development review. Existing artwork rights remain unchanged.

- [Desktop Home](docs/expedition-lifecycle/home.png)
- [Desktop Pause](docs/expedition-lifecycle/pause.png)
- [Mobile Home](docs/expedition-lifecycle/mobile-home.png)
- [Mobile replacement](docs/expedition-lifecycle/mobile-replace.png)

## Verification log

Used Node 24, Chromium with Playwright, Vite dev on 127.0.0.1 port 3381 and preview on port 3382. Set TIDELINE_DEV_URL and TIDELINE_TEST_URL to the corresponding HTTP origins with trailing slashes. CAPTURES names the screenshot directory. Flat-only campaign runs used TIDELINE_CHROMIUM pointing to a local wrapper that adds --disable-gpu. Temporary browser profiles only.

- Passed all 13 non-browser Node suites. Ran `node <file>` separately for test-atlas-journal.mjs, test-basin-convergence.mjs, test-campaign-continuity.mjs, test-expedition.mjs, test-explorer.mjs, test-forbidden-threshold.mjs, test-last-sanctuary.mjs, test-phase1.mjs, test-phase2-stabilization.mjs, test-phase2.mjs, test-phase3.mjs, test-save-compatibility.mjs and test-silent-meridian.mjs. Reran test-expedition.mjs with suspended clock, interval and timeout coverage. Session tests simulate the lock, release, conflict, quota, late release and stale writer callbacks.
- Passed `npx tsc -p tsconfig.app.json --noEmit --incremental false`, `npx tsc -p tsconfig.node.json --noEmit --incremental false`, `npm run lint`, `npm run build` including tsc -b and `git diff --check`. Initial lint warnings about the context export and setter declaration order were corrected. The production build retains its chunk-size advisory.
- `node test-expedition-browser.mjs` passed on preview. Fresh slot through global and regional sheets, dossier, briefing return, 2D movement and stationary coordinates, Escape and nested dialogs, touch pause, Home and reload byte equality, cancellation, second-tab restrictions, failed reset and retry. Initial dev navigation exceeded 15 seconds. An early preview run found an unload timestamp rewrite while on Home, fixed by clearing the lifecycle payload. A later run waited for an incorrect briefing label. Corrected to Location dossier and reran successfully.
- `node test-expedition-3d-browser.mjs` passed on dev including the extended exit and re-entry run. Seeded v5 Aqueduct western checkpoint. Full Low drawing using ANGLE SwiftShader with the existing development proxy. Vite instrumentation only observed underground frame count, Rapier translation and camera. Actual movement preceded Escape. Frame count, camera and body held during pause. Resume advanced frames with under 0.1 m horizontal drift. Home preserved the Aqueduct checkpoint. The test exited to the surface and entered the temple again from its dossier. No drawing suppression or hardware performance claim.
- `node test-last-sanctuary-browser.mjs ending skipEnding storage` passed on preview during implementation. Covered pending sequence and credits reload, failures, quota, retry, exact export, postgame exploration and Journal replay. `node test-last-sanctuary-browser.mjs postgameReset lifecyclePuzzle` passed with fixtures. Verified living_water, level 9, 2,550 XP, ordered relics, five Gallery entries and Crossing Record before byte-exact export and reset. Basin rotation survived Pause and Home with Undo intact. The first puzzle probe targeted a disabled tile and timed out. The initial postgame fixture selected the Gallery while waiting for a surface canvas. Retried with an enabled tile and the actual seen-ending surface state.
- `node test-save-handoff-recovery-browser.mjs` passed eight groups including unavailable storage, interrupted grant, failed reads, malformed and future saves. `node test-multitab-save-integrity-browser.mjs` initially timed out waiting for the Reservoir replay banner after handoff. The same test passed all nine checks on an unchanged serialized retry. Keep the intermittent timing issue open. Confirmed legacy owner/observer hydration, only one reward, failed-write retry and read-only behavior without locks.
- `node test-atlas-integration-browser.mjs` passed UI navigation, failed migration export and damaged UTF-16 recovery on retry. The first run opened a blank secondary tab without a storage origin when the optional old client was absent. The fixture now navigates that tab to a local static file. No historical client run in this assignment.

## Integration limits

The tests span development iterations and isolated fixtures. Several older browser suites now explicitly select Start or Continue and were syntax checked without an end-to-end rerun. The separate Sunken Gate temple, full exterior 3D performance, uninterrupted six-chapter play, physical touch devices and other browsers remain unverified. The Aqueduct and shared renderer clock provide direct 3D pause evidence. The development explorer remains in place. No changes to campaign geography, the sealed return, optional unresolved northwest bearing, puzzle solutions or reward rules. No release or asset clearance is implied.
