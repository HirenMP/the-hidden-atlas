# Multi-tab save integrity

**11 December 2026 · `work` · Baseline `fe7b7cb1c0176e2fef0fb907205496e2136cd7cf`**

## Root cause and baseline reproduction

Every playable tab hydrated its own React state from `tideline_forest_save_v2`. The same key received full snapshots from the 300 ms autosave, navigation and the page lifecycle handlers. A screen change on Tab B created another snapshot using its old XP, inventory, quests and story. The localStorage write was atomic for one value. The application accepted later writes from any tab, with no shared write permission or storage-event reconciliation. The Reservoir's immediate write kept its reward and story together, and its React ref only suppressed duplicate callbacks in the tab that won.

Before changing source, an inline `node --input-type=module` Playwright Chromium probe reproduced the exact sequence against the existing production bundle `index-B72O7DwO.js` on port 3012.

| Action | Observed result |
|---|---|
| Tab A completed the Reservoir from a valid 800 XP post-Aqueduct fixture. | 1,550 XP, one Core of the Deep Cistern, and Chapter 4. A's debounced save also completed. |
| Tab B opened the ordinary Expedition Map. | The key reverted to 800 XP, Chapter 2, and the pre-Reservoir completed-site list. |
| Tab B reloaded and completed the Reservoir. | It emitted another 750 XP award toast and wrote 1,550 XP, one Core and Chapter 4 again. |

This was a stale full-snapshot overwrite. The two writes only needed to occur in sequence. [Original audit](CAMPAIGN_FINAL_AUDIT.md) · [Campaign implementation report](CAMPAIGN_CONTINUITY_IMPLEMENTATION_REPORT.md)

## Corrected behavior and synchronization

- The app uses an exclusive browser Web Lock named `tideline_forest_save_v2:writer`. A document acquires it before mounting the playable App and reads the current save while holding it. All existing gameplay writes go through the acquired session, including normal autosave, immediate Reservoir completion and lifecycle flushes. A released session's writer rejects further writes.
- Other same-origin tabs enter a read-only preview. They can open the Expedition Map and see the saved chapter, XP, inventory and location availability. Storage events reload the preview's saved data without writing. Waiting tabs have no playable board, quest mutations or autosaver, so the app avoids merging conflicting game progress and preserves every committed change from the active tab.
- A real `pagehide` flushes the most recent rendered snapshot before releasing the lock. `beforeunload` flushes while keeping ownership if navigation is canceled. The browser also releases locks for destroyed documents. The next waiting tab acquires the lock and hydrates the newest snapshot. A document restored from the back/forward cache reloads before playing again.
- The storage key and v4 serializer are unchanged. Reads still accept versions 1–4. The single-writer policy applies to the current app and uses the browser's existing Web Locks and localStorage APIs. [Lock ownership](src/game/save/saveSession.ts) · [Read-only preview](src/components/SaveSessionGate.tsx) · [Autosave and lifecycle](src/App.tsx#L280) · [Save format](src/game/save/saveManager.ts)

## Reservoir reward guarantee

The existing durable completion evidence includes the Reservoir site and quest, the Core and the restoration event. Under the exclusive lock, a win writes one snapshot containing 750 XP, one Core, the completed quest and site, Chapter 3 completion and the Chapter 4 pointer. The board, player state and award toast acknowledge the win only after the write succeeds. A repeated callback in the same session is suppressed, and a later owner loads the completed snapshot before it can replay the board.

If the write is rejected, the previous durable save stays intact. The solved board shows a retry message and allows another press of **Release the Water**. It keeps the award and chapter transition pending until a successful write. Ordinary autosave also surfaces a storage failure and can retry when gameplay changes or the page flushes. [Completion handler](src/App.tsx#L468) · [Puzzle retry](src/components/puzzle/PuzzleBoard.tsx#L124) · [Durable campaign evidence](src/game/story/campaignProgress.ts#L28)

## Files changed

| Path | Change |
|---|---|
| [src/game/save/saveSession.ts](src/game/save/saveSession.ts) | Browser lock acquisition, fresh hydration, and a write function scoped to ownership. |
| [src/game/save/saveManager.ts](src/game/save/saveManager.ts) | Handles storage access exceptions through the existing read and write error paths. |
| [src/components/SaveSessionGate.tsx](src/components/SaveSessionGate.tsx) | Gates gameplay on ownership and updates the waiting preview from storage events. |
| [src/main.tsx](src/main.tsx) | Mounts the save-session gate. |
| [src/components/AdventureMap.tsx](src/components/AdventureMap.tsx) | Reuses the existing Map in read-only mode while another tab holds the save. |
| [src/App.tsx](src/App.tsx) | Routes save operations through the owner, flushes before release, and holds Reservoir rewards until persistence succeeds. |
| [src/components/puzzle/PuzzleBoard.tsx](src/components/puzzle/PuzzleBoard.tsx) | Keeps a board with a rejected completion write playable for retry. Phase 2 rotation persistence remains intact. |
| [test-multitab-save-integrity-browser.mjs](test-multitab-save-integrity-browser.mjs) | Exercises shared save ownership, lifecycle, progression, reward idempotence, legacy fixtures and storage errors. |
| [MULTITAB_SAVE_INTEGRITY_REPORT.md](MULTITAB_SAVE_INTEGRITY_REPORT.md) | Captures reproduction, implementation and verification. |

Of the 29 paths already pending at entry, 26 remained byte-identical, including `CAMPAIGN_FINAL_AUDIT.md`. The three deliberate overlaps are `App.tsx`, `AdventureMap.tsx` and `PuzzleBoard.tsx`. A scratch copy confirmed that the exact original Phase 2 patch still reverses after removing only the new Puzzle Board callback edits from that copy. The actual index and HEAD stayed unchanged. No staging, commit or push occurred.

## Verification

The deterministic two-tab regression passed on the fresh production build. Each scenario uses isolated Chromium storage or runs in a fresh document after handoff.

| Scenario | Observed result |
|---|---|
| A · Original failure | After Tab A finished, Tab B opened the Expedition Map and displayed 1,550 XP, one Core and Chapter 4. Its write counter stayed at zero. The completed site and quest survived. |
| B · Concurrent save signals | Tab A and Tab B received simultaneous lifecycle save signals. One writer retained the reward, previous relics, chart and alignment. |
| C · Reload the waiting tab | It reloaded into the read-only preview with Chapter 4 and the durable reward. It made zero writes. |
| D · Reward idempotence | Simultaneous tab startup and completion attempts produced one owner and one recorded reward transition. The waiting tab could not launch the mission. After it acquired the save, its Reservoir replay produced no second reward or toast. |
| E · Chapter and legitimate edits across handoffs | Owner closure and reload transferred the writer lock. Chapter 4 survived both tabs and reloads. A new movement save from the current owner also survived Map navigation, lifecycle flushes and the next handoff. |
| F · v1–v4 fixtures | Each hydrated in the playable tab and preview with Chapter 2 recovery, previous XP and relics, an explicitly null active quest and the existing chart and alignment. Writes remained version 4. |
| Persistence rejection and unsupported locking | Injected quota failure kept the 800 XP snapshot and produced zero awards. Retry wrote the reward once. Disabling Web Locks in the fixture kept the Map readable and the seed untouched. |

| Command | Result |
|---|---|
| `node test-phase1.mjs`, `node test-phase2.mjs`, `node test-phase3.mjs`, `node test-phase2-stabilization.mjs`, `node test-silent-meridian.mjs`, `node test-campaign-continuity.mjs` | All exited 0. Confirmed v1–v4 compatibility, Aqueduct branch/checkpoint recovery, Chapter 2 fallback, 64 survey alignments and chapter-neutral exactly-once discovery, Reservoir progression and rewards, and 8 Primordial Sanctuary solutions in 16,384 allowed rotations. The expected corrupted JSON fixture and existing Rapier deprecation emitted warnings. |
| `./node_modules/.bin/tsc -p tsconfig.app.json --noEmit --incremental false`, equivalent command for `tsconfig.node.json`, `npm run lint`, `git diff --check`, `git diff --cached --check` | Exited 0 on the final source and tests. |
| `npm run build` | Exited 0. Produced `index-wHf0DljW.js`. Vite emitted the existing large-chunk advisory. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3016/ timeout 450s node test-multitab-save-integrity-browser.mjs` | Exited 0 against the production bundle. Passed all scenarios above. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3016/ timeout 550s node test-campaign-continuity-browser.mjs` | Exited 0. Both renderers gated early entry, the Aqueduct led to the Reservoir, and the win, reload, replay, 2D chart and Sanctuary solve passed. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3016/ timeout 650s node test-aqueduct-browser.mjs` | Exited 0. Verified both branches, checkpoint and board reloads, post-relic resume, one reward and the Chapter 3 handoff. |
| `env -u TIDELINE_SCREEN_DIR TIDELINE_TEST_URL=http://127.0.0.1:3015/ timeout 850s node test-silent-meridian-browser.mjs` | Suite exited 0 with all six cases passing. Verified optics and exactly-once Journal recording across reloads, traversal, the early gate, emulated touch, Reservoir access for both chart states, and front-camera framing with saved detent recovery. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3016/ timeout 700s node test-responsive-browser.mjs` | Both attempts passed the three 2D spawn/save cases. The first timed out waiting for the Map close button to become stable. The second captured the historical Journal button intercepting a Map tap and timed out. [Historical baseline](PHASE3_FINAL_AUDIT.md#responsive-baseline-classification) |
| `TIDELINE_TEST_URL=http://127.0.0.1:3016/ timeout 720s node test-responsive-browser.mjs` | Final rerun exited 0. Passed all three 2D spawn/save cases and all five viewport sizes for forest HUD navigation and Aqueduct emulated touch and scrolling. |

## Limitations and remaining manual verification

- Play and saving require Web Locks in a secure context such as HTTPS or localhost. The app leaves the saved data viewable if locking is unavailable and gives a message in the preview. Real browser support and behavior still need device checks.
- The lock coordinates tabs using the updated app in the same browser storage partition and origin. Older app code already open from before the update does not participate. Close pre-update tabs when changing over. An external write, clearing browser data, or permanent storage denial can still remove or prevent persistence.
- Browser-managed closure transfers the last durable snapshot. A hard interruption can lose ordinary progress still waiting for its debounce or an attempted write rejected by storage. The Reservoir success UI requires the synchronous write to pass.
- Physical mobile touch, real Safari and Firefox, actual back/forward cache restoration, sleep or process termination on representative devices, and a full fresh Prologue-to-Reservoir run remain pending. The historical Journal/Map interception is tracked separately.

## Result

The original two-tab failure is reproducibly fixed in the updated Chromium build. Opening the second tab's Map and reloading either tab retained the single Reservoir reward and Chapter 4. The earlier build failed the same sequence before the fix.

## Expedition lifecycle addendum

The v5 slot and exclusive lock still belong to SaveSessionGate. Home is a presentation state after acquisition. It has no pending autosave payload. Return to Home from a paused expedition first writes the supported checkpoint. Replacement uses the current session's held flag, writer generation and last expected raw bytes. The existing synchronous writeSnapshot checks the storage contents, validates a fresh envelope and performs one setItem. There is no removeItem window or capacity-clearing retry. A failure leaves the generation unchanged. Success rotates the generation before the App remount so previous writes, resets and release callbacks lose authority even while the same lock is held. The gate cleanup can always release the entire grant.

This is single-slot replacement. Export before confirming. Web Locks serialize cooperating clients only. An external writer can race the read and write. Previously distributed clients can still destroy unmigrated v4 saves. Unsupported, corrupt and failed migration reads stay behind the original recovery gate with original and stored export options as applicable.
