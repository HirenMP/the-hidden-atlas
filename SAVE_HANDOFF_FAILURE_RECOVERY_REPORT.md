# Save handoff failure recovery

**11 December 2026 · Branch `work` · Baseline `fe7b7cb1c0176e2fef0fb907205496e2136cd7cf`**

## Root cause and baseline reproduction

The lock callback previously read `tideline_forest_save_v2` once as a storage access check, threw away the result, and called `loadGame()` for a second read. That function returned `null` both for a missing save and for read or decode failures. When the check succeeded and the second read threw, the callback published a writable session with `initialSave: null`. The App mounted at the Prologue and its normal autosave replaced the previous save.

Before changing the code, an inline `node --input-type=module` Chromium probe reproduced the exact failure on production asset `index-wHf0DljW.js` served at port 3016. A waiting tab saw **1,550 XP, Chapter 4, the Core of the Deep Cistern, and Reservoir completion**. The original owner closed. A single injected exception on the second save read during the waiting tab's native Web Lock grant caused autosave to replace the fixture with **0 XP, Prologue, an empty relic list, and no Reservoir completion**. The probe asserted the loss and exited 0. [Final commit audit](FINAL_CAMPAIGN_COMMIT_AUDIT.md) · [Multi-tab implementation](MULTITAB_SAVE_INTEGRITY_REPORT.md)

## Initialization and lock behavior

The browser grants a temporary exclusive lock so the app can inspect the save. The gameplay session receives write permission only after **one authoritative read and validation under that lock**. The waiting preview can display saved data, and retry always acquires a fresh lock and reads the current key.

| State | Behavior |
|---|---|
| Confirmed missing save | Only `getItem(SAVE_KEY) === null` starts a fresh game and enables its ordinary autosave. |
| Loaded valid save | Hydrates the existing campaign and enables the ownership-scoped writer. Reads accept v1–v4, writes remain v4, and the key is unchanged. |
| Invalid or unsupported bytes | Leaves the existing value untouched and displays a read-only recovery message. A valid backup can be restored separately before trying again. An empty string counts as existing invalid data. |
| Read failure or storage unavailable | Releases the validation lock and shows a read-only error with **Retry loading save**. No gameplay component, progress write or autosave is started. |
| Pending, rejected or interrupted lock request | A pending tab waits read-only. A rejected request shows a distinct retry message. Document cleanup cancels pending acquisition and revokes the writer if already granted. A closed tab's lock is released by the browser, so the next queued tab loads independently. |
| Web Locks unavailable | The gate keeps play and writing disabled in the read-only preview. |

Failed validation returns from the lock callback, releasing the lock before the blocked state is reported. Retry requests a new exclusive lock. Canceled attempts cannot publish a writable session, and a previously released writer still rejects writes. The App and the Reservoir reward transaction are unchanged. The duplicate-reward guard remains downstream of a successful single-value write. [Reader](src/game/save/saveManager.ts) · [Lock lifecycle](src/game/save/saveSession.ts) · [Recovery UI](src/components/SaveSessionGate.tsx) · [Reward transaction](src/App.tsx#L469)

The reader validates required player and quest data and the supported version range. Existing optional Aqueduct, story and Silent Meridian sanitizers still run for valid saves. The legacy nullable query remains available to tests and read-only consumers. Gameplay initialization uses the explicit read result.

The inaccessible-storage test also found that module startup could stop in the audio preferences getter before the recovery screen appeared. Moving the storage access inside the audio loader's existing error handler allows startup to reach the save gate.

## Files and preservation

| Path | Change |
|---|---|
| [src/game/save/saveManager.ts](src/game/save/saveManager.ts) | Separates missing, loaded, invalid and failed reads through a single snapshot operation. |
| [src/game/save/saveSession.ts](src/game/save/saveSession.ts) | Validates before publishing a writer, releases failed grants, and distinguishes interrupted handoff from a save read failure. |
| [src/components/SaveSessionGate.tsx](src/components/SaveSessionGate.tsx) | Displays waiting, recoverable failure and playable states, and allows explicit retry. |
| [src/game/audioSynth.ts](src/game/audioSynth.ts) | Handles a throwing storage getter during preference initialization so the recovery gate can mount. |
| [test-save-handoff-recovery-browser.mjs](test-save-handoff-recovery-browser.mjs) | Reproduces the old read sequence and verifies loss prevention, retry, refresh, invalid data and interrupted grants with native Chromium locks. |
| [SAVE_HANDOFF_FAILURE_RECOVERY_REPORT.md](SAVE_HANDOFF_FAILURE_RECOVERY_REPORT.md) | Records the root cause, implementation and verification. |

All 36 paths present at entry remained in place. Thirty-three were byte-identical. Three pending save-related source files gained the changes above, and the previously unchanged audio loader gained the startup guard. `CAMPAIGN_FINAL_AUDIT.md`, `FINAL_CAMPAIGN_COMMIT_AUDIT.md`, the index and HEAD match the pre-fix snapshot. The pre-existing Phase 2, campaign and Silent Meridian gameplay and tests were preserved. Nothing was staged, committed or pushed.

## Fault-injection results

The final Chromium run used the production bundle with native Web Locks. It injected failures only in isolated test contexts. Failed-state assertions checked for no mounted playable game, zero save writes, and exact equality of the stored bytes after the 300 ms debounce deadline and synthetic lifecycle flushes.

| Scenario | Observed result |
|---|---|
| Original two-tab, second-read injection | Only one save read occurred under the grant, so the old injection point was unreachable. The waiting tab loaded the 1,550 XP Chapter 4 save with the Core and Reservoir completion intact. |
| One failure on the authoritative handoff read | No play and zero writes. The stored bytes matched the snapshot at grant. After Retry, a fresh successful grant read those same bytes and loaded the original progress. |
| Repeated read failures | Two failed grants released their locks and preserved identical bytes. The next successful attempt loaded the original campaign. |
| Storage inaccessible at startup and subsequent refresh | A throwing `localStorage` getter left the save intact and displayed read-only recovery. Refresh after restoring access loaded the saved campaign. |
| Invalid save data | Malformed JSON, an empty existing value, incomplete data, a future version and invalid quest states survived failed loads and repeated retries unchanged. After a verified backup was supplied externally in the test, retry loaded it. |
| Confirmed empty slot | The authoritative read returned `null`. Gameplay initialized at 0 XP and Prologue, and ordinary autosave started. |
| Interrupted lock request | An injected rejected request produced the handoff-specific recovery message, with no grant or writes. Retry loaded the existing save. |
| Tab closure during validation | The candidate closed after the real browser grant and before reading. The next waiter acquired the lock and read the same durable bytes. |

## Regression verification

| Command | Result |
|---|---|
| `node test-phase1.mjs`, `node test-phase2.mjs`, `node test-phase3.mjs`, `node test-phase2-stabilization.mjs`, `node test-silent-meridian.mjs`, `node test-campaign-continuity.mjs` | All six exited 0. Verified v1–v4 compatibility, Phase 2 checkpoint and Chapter 2 recovery, exactly-once optional discovery, campaign rewards and eight Sanctuary solutions. Expected corrupt-fixture logging and the existing Rapier initialization warning appeared. |
| `./node_modules/.bin/tsc -p tsconfig.app.json --noEmit --incremental false`, equivalent command for `tsconfig.node.json`, `npm run lint`, `git diff --check`, `git diff --cached --check` | Exited 0. |
| `npm run build` | Exited 0. Produced `index-CJwBa7em.js`. Vite emitted the existing large-chunk advisory. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3021/ timeout 480s node test-save-handoff-recovery-browser.mjs` | Exited 0 on the final production bundle. All fault scenarios above passed. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3021/ timeout 480s node test-multitab-save-integrity-browser.mjs` | Exited 0 on the final production bundle. All six scenarios passed, including competing first attempts, live preview, stale-write fencing, exactly-once rewards and safe retry after a refused reward write. |
| First `TIDELINE_TEST_URL=http://127.0.0.1:3021/ timeout 620s node test-campaign-continuity-browser.mjs` attempt | Exited 1 when the 3D dossier close button failed to become stable within Playwright's timeout. |
| Same campaign command, second attempt | Exited 0 on the final production bundle. Passed 2D and 3D early-entry gating, legitimate Aqueduct-to-Reservoir access, immediate reward save, reload, replay, the 2D chart, and a Sanctuary solve. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3021/ timeout 680s node test-aqueduct-browser.mjs` | Exited 0 on the final production bundle. Verified both Aqueduct branches, checkpoint and puzzle reloads, the sanctum, post-relic resume, single reward, surface return, and Chapter 3 unlock. |
| `env -u TIDELINE_SCREEN_DIR TIDELINE_TEST_URL=http://127.0.0.1:3022/ timeout 900s node test-silent-meridian-browser.mjs` | Exited 0 against the final source on the Vite development server for Rapier and camera instrumentation. All six cases passed, including exactly-once chart recording across reloads, traversal, emulated touch, and Reservoir access whether or not the chart was recorded. |
| First `TIDELINE_TEST_URL=http://127.0.0.1:3021/ timeout 720s node test-responsive-browser.mjs` attempt | All three 2D position and save cases passed. The run exited 1 at the Map tap after Playwright observed the Journal button intercepting pointer events. [Previously documented baseline](PHASE3_FINAL_AUDIT.md#responsive-baseline-classification) |
| Same responsive command, second attempt | Exited 0 on the final production bundle. All three 2D position and save cases, all five forest HUD navigation viewports, and all five Aqueduct touch and scroll viewports passed. |

## Limitations and manual checks

- Owners coordinate through Web Locks in a secure context and the same browser storage partition. Older game builds already open can still bypass the lock. Close or reload old tabs when updating the build.
- Invalid data stays read-only until a valid external backup is restored or an authorized recovery process changes the data. Recovery of a previously overwritten save requires an independent backup.
- Physical-device touch, Safari and Firefox, real back/forward cache restoration, browser suspension and OS-level crashes remain pending manual validation. The tests use isolated Chromium storage and injected failures. They verify preservation at the browser save-key boundary.

## Result

**The original 1,550 XP data-loss reproduction is fixed in the final Chromium build.** The original handoff reached a single save read and retained the Core, completed Reservoir and Chapter 4. Forcing that one read to fail left the original bytes intact and allowed a successful retry.
