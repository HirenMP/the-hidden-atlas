# Chapter 5 — The Last Sanctuary

## Playable route

The expedition begins with the persisted Sentinel Bypass win at the end of Forbidden Threshold. The southern trail and the Chapter 5 map card lead to the same Catacombs entrance. A visit to the bronze doors before recovering the rolls gives the missing objective and leaves the player free to leave. Location IDs, XP, old panoramas and the Silent Meridian chart cannot substitute for the chapter prerequisites.

1. **Forgotten Catacombs.** Approach the existing exterior at (24, 242) from (24, 238). Accept the transit order at the entrance to start *The Sealed Core*. Walk the Archive Annex, follow amber marks, and read the cylinder rack. Empty water vessels and a tally of 44 connect the machinery to Seli’s departure rolls.
2. **Last Sanctuary.** Return outside, follow the marked trail and use the Warden’s Seal at the approach (−34, 256) to the existing doors at (−34, 264). The record gallery asks for the seal on each of three arrival strips. The departure list stays available for reference. A wrong or incomplete match leaves the objective open.
3. **Sealed Core.** Seli’s signed return and Nera’s order establish that every listed group reached the high crossing. The wardens deliberately isolated the damaged return and kept a dry route out. Follow the raised walkway and solve the service console. The bronze barrier and its collision volume clear only on a saved win. The cracked central return remains capped.
4. **Handoff.** Walk through the opening to the Convergence Gallery entrance. The three safe outlets are Root beds, Spillway and Lower channel. The player can review Nera’s instruction, retreat, visit the optional flood-mark tablet after the closing order, or replay the board. The Final Chapter is available and selected. Its actual inspection loop, puzzle, ending and credits belong to the next milestone.

Seli and Nera appear through the records specified in the campaign design. Their quoted lines come from that design. The dawn and dusk headings, ward names, seals and counts are authored details for the comparison. Nothing establishes where the groups traveled beyond the crossing. The optional 315° Silent Meridian lead stays unresolved.

## Rules and solver evidence

- The return strips require Wave for 21 people from River Ward, Root for 14 from Root Ward and Steps for 9 from Terrace Ward. The same validator checks the UI selection and the progression callback.
- The 5 × 5 Sealed Core Service Feed uses the existing water simulation. The source at (4, 0) points north and the destination at (0, 4) accepts from the south. Both use rotation 3. Fifteen other cells are fixed empty. Each of the eight movable cells starts one clockwise turn past the design witness.
- One valid rotation assignment is `sc30=1 sc31=1 sc32=3 sc22=0 sc12=1 sc13=1 sc14=3 sc21=0`. The last corner is an isolated spur. The default board and a broken middle bend both fail. Exhaustive enumeration using the production solver found **32 winning assignments out of 65,536**, including equivalent rotations. The previous Primordial Sanctuary board retains **8 out of 16,384**. Neither the shared solver nor the existing boards were edited.
- The Journal records *Crossing Allocations*, *Seli’s Crossing Return*, *The Last Closing Order* and, optionally, *Reading the Flood Marks*. The last is local history with no additional XP. Authored IDs deduplicate discoveries and events.

## Shared behavior and persistence

Both modes share station coordinates, objectives, room geometry, gate state, records, panels and rewards. The 2D camera and collision resolver draw the explorer on the local floor plan. The 3D scene uses the existing WebGL boundary, Rapier, player controller and third-person camera. Both use stone footsteps, discovery chimes and a successful water-release cue. Movement stops during dialogs. WASD / arrows move, E interacts and J opens the Journal. Buttons support mouse and touch, with a toggle for directional touch controls. A manual renderer switch uses the most recent reported position.

The v4 envelope keeps the existing key and accepts v1–v4 inputs. A versioned optional `sanctuary` section holds evidence, room, checkpoint and permitted rotations. Surface checkpoints reuse the southern route. Interior reloads use entry, rack, gallery, console or opened gate, rather than an arbitrary physical transform. Gallery selections are provisional until correct. Unfinished board turns use the existing debounced autosave and lifecycle flush. A hard crash before a pending autosave may lose recent rotations. Evidence and completion use immediate owner writes.

The first successful release validates the prerequisite, room, console, evidence and solved board. A single owned snapshot includes the opened gate, quest, site, Journal order, story events, new inventory, XP, updated level and Final Chapter unlock. The app updates its lifecycle snapshot before publishing the result. The clean route moves from **1,950 to 2,550 XP**, reaching **level 9** and adding one **Sanctuary Counterseal**. Reward math adds 600 to the actual prior XP. A rejected write leaves the board retryable with the unlock withheld. The in-memory guard, durable completion marker and separate replay path prevent a second grant. Hydration restores objectives and the later pointer without granting rewards.

A malformed completion claim with missing prerequisite evidence, invalid puzzle proof or missing Counterseal goes through existing save recovery. An unavailable read does not authorize a new game. The save session still requires working Web Locks and storage in a secure context. Its guarantees apply to cooperating tabs of this build sharing the same origin and storage partition. Older writers may discard new fields. Preserve a backup before downgrading.

## Change inventory

The starting checkout on `work` at `fe7b7cb1c0176e2fef0fb907205496e2136cd7cf` had **68** pending paths using `git --no-optional-locks status --porcelain=v1 -uall`. The previous report’s 53 described an earlier starting point. The following 19 existing paths received scoped edits.

| Existing paths | Purpose |
| --- | --- |
| `src/App.tsx` | Wire entry, rooms, panels, objectives, exits, owned writes and replay. |
| `src/components/quest/QuestJournal.tsx`, `src/game/quests/questData.ts`, `src/data/locations.ts` | Quest objectives, results and map cards. |
| `src/game/story/storyData.ts`, `src/game/story/storyTypes.ts`, `src/game/story/campaignProgress.ts`, `src/game/save/saveManager.ts` | Journal text, events, gated progression, validation and hydration. |
| `src/components/world/ThresholdPanel.tsx`, `src/components/world/ThresholdRouteMap.tsx`, `src/components/world/TopDownForestWorld.tsx`, `src/game/world/ForestWorld3D.tsx` | Exterior prompts, map, navigation and shared dialog. |
| `src/game/threshold/ThresholdMarkers.tsx`, `src/game/threshold/thresholdMap2D.ts`, `src/game/threshold/thresholdProgress.ts`, `src/game/threshold/thresholdWorld.ts` | Next marker, approach clearance and two named return points. |
| `src/game/temple/TempleTouchControls.tsx` | Allow directional controls without Jump inside the new rooms. Existing temples retain Jump. |
| `test-forbidden-threshold.mjs`, `test-phase2.mjs` | Extend route collision checks and account for the fifth registered quest. |

New paths are `src/game/sanctuary/sanctuaryProgress.ts` for records, board and sanitation, `src/game/sanctuary/sanctuaryLayout.ts` for floor plans and stations, `src/game/sanctuary/SanctuaryInterior.tsx` and `src/game/sanctuary/Sanctuary.css` for the playable rooms, `src/components/world/SanctuaryPanel.tsx` for interactions, `test-last-sanctuary.mjs`, `test-last-sanctuary-browser.mjs` and this report.

## Verification

Ran from `/workspace/tideline` with Node v24.22.3 and Chromium 156.0.8078.79 on Debian. Tests used isolated browser contexts. Outputs, screenshots, logs and the before-edit preservation snapshot live outside the checkout in `/tmp`.

### Node, static checks and production

| Command | Result |
| --- | --- |
| `node test-phase1.mjs` | Passed integration tests. |
| `node test-phase2.mjs` | Passed, including the five-quest registry. |
| `node test-phase3.mjs` | Passed engine tests. |
| `node test-phase2-stabilization.mjs` | Passed v1–v4, Aqueduct recovery, hints and rotations. |
| `node test-silent-meridian.mjs` | Passed all 64 alignments, range, discovery neutrality, v1–v4 recovery, valid pointers and Prologue. |
| `node test-campaign-continuity.mjs` | Passed legacy access, one-time reward, optional discovery, Chapter 4 handoff and prior solver count. |
| `node test-forbidden-threshold.mjs` | Passed all six groups, including the southern route both ways and offset approaches to the archive. |
| `node test-last-sanctuary.mjs` | Passed all six groups, including enumeration, wrong seals, closed/open geometry, tablet timing and v1–v4 validation. |
| `npx tsc -p tsconfig.app.json --noEmit --incremental false` and `npx tsc -p tsconfig.node.json --noEmit --incremental false` | Both passed. |
| `npm run lint` and `git --no-optional-locks diff --check` | Both passed. |
| `npm run build -- --outDir /tmp/tideline-s5-build` | Passed. Vite warns that the external output directory is retained and the main bundle exceeds 500 kB. |

### Browser setup and evidence

Servers used the project scripts. The test commands below use these exported values.

```sh
npm run dev -- --host 0.0.0.0 --port 3051 --strictPort
npm run preview -- --host 0.0.0.0 --port 3052 --strictPort --outDir /tmp/tideline-s5-build
export TIDELINE_DEV_URL=http://127.0.0.1:3051/ TIDELINE_TEST_URL=http://127.0.0.1:3052/
```

The full Chapter 5 walks use Vite with test-only instrumentation to observe positions. In 3D the harness steers the camera, sends movement keys to the real controller and suppresses drawing during walking segments to limit software rasterizer load. It restores rendering at stops. Collisions, interactions, matching, puzzle rotation, validation and saves run through the game. Production preview covers direct entry, locks, touch and save failures. The runs verify functionality. They do not measure continuous frame rate on hardware.

| Command | Observed outcome |
| --- | --- |
| `timeout 420s node test-save-handoff-recovery-browser.mjs` | 8 passed. Includes the original 1,550 XP handoff, transient and repeated failures, retry, refresh, invalid bytes, absent slot and closing a pending tab. |
| `timeout 420s node test-multitab-save-integrity-browser.mjs` | 9 passed. Includes competing tabs, stale writes, lifecycle saves, replay, v1–v4, storage rejection and unsupported locks. |
| `timeout 420s node test-campaign-continuity-browser.mjs` | 3 passed. Includes 3D and 2D early Reservoir gates and 2D completion, reload, optional chart and guarded handoff. |
| `timeout 420s node test-forbidden-threshold-browser.mjs fresh connector faults` | 3 passed. A genuinely fresh 2D save progressed from the first puzzle through Chapter 4 to the archive. The connector, retreat, touch UI and write/handoff recovery passed. |
| `timeout 350s node test-last-sanctuary-browser.mjs early direct faults` | 3 passed. Early doors block entry and Escape returns control. The map and briefing reach the archive with Final still locked. At 350 × 440, raw taps with controls enabled reach the console, board and tile. The dialog fits the viewport and its content scrolls internally. A failed win write keeps 1,950 XP and Final locked. Retry competes with a disabled entry attempt in the waiting tab, which has no playable board. That tab sees 2,550 XP, preserves the completed bytes through a failed ownership read and reloads the gate on retry. |
| `timeout 550s node test-last-sanctuary-browser.mjs flat` | Passed. Starts at an uncompleted Chapter 4 sentinel fixture and solves it through the UI. Walks both rooms, rejects incorrect seals and board, reloads at rack and partial board, releases twice, crosses the open gate, reloads and replays. The optional tablet is inaccessible before the win and persists once afterward. The Journal shows a single closing order. |
| `timeout 550s node test-last-sanctuary-browser.mjs world` | Passed. A returning v1 fixture walks both rooms and the exterior trail, switches 3D → 2D → 3D twice, resumes a partial board, solves through controls, crosses the gate, reloads the final approach and returns outside. |
| `timeout 420s node test-reliable-launch-browser.mjs` | 9 passed, including disabled WebGL, context creation, renderer error, context loss, dossier visibility, Journal, Map and restored input. |
| `timeout 650s node test-last-sanctuary-browser.mjs early direct faults`, `timeout 650s node test-last-sanctuary-browser.mjs flat`, `timeout 650s node test-last-sanctuary-browser.mjs world` | **All five Chapter 5 scenarios passed again after the final visual changes.** The 2D route included the optional tablet. The 3D route passed without it. Earlier production checks also passed with `timeout 420s node test-last-sanctuary-browser.mjs direct faults`. |
| `timeout 420s node test-responsive-browser.mjs` | 13 passed. Fresh and returning spawns, HUD, touch navigation and Aqueduct scrolling across 360 × 640 through 1440 × 900. |
| `env -u TIDELINE_SCREEN_DIR TIDELINE_TEST_URL=http://127.0.0.1:3051/ timeout 480s node test-silent-meridian-browser.mjs reservoir early` | Both selected cases passed. Reservoir access with or without the chart, pre-Aqueduct lock and panorama. Other Meridian browser selections were outside this run. |
| `timeout 420s node test-aqueduct-browser.mjs` | 6 passed. Entrance, stairs, distribution hall, branches, saved hints, board, relic, post-relic resume, single award, Journal and Chapter 3. |
| `timeout 620s node test-forbidden-threshold-browser.mjs world` followed by `timeout 650s node test-forbidden-threshold-browser.mjs world` | First run timed out at line 341 after the confirmed win and 2D switch. It waited 45 seconds for the Monolith prompt on switching back to 3D while two other software-rendered tests were active. The isolated retry passed the route, both records, win, both switches and reload. The locator deadline stayed at 45 seconds. The shell limit did not trigger in either run. Contention is plausible. The cause of that timing variation is unproven. |

The final successful selections cover **59 Chromium checks or scenario groups**, counting each once across retries. They include all five Chapter 5 scenarios. The eight Node suites, TypeScript, lint, production build and whitespace checks passed. The browser checks ran in stages. Save and earlier campaign tests ran during development, and all Chapter 5 scenarios ran again on the final changes.

## Findings and limitations

- The initial 2D walk caught a stone blocking an off-center Catacombs approach. Moving the two stones back along the entrance and adding offset collision tests cleared it. Both full walks now reach the same doors and records.
- A short primary action initially failed the minimum-size raw touch check. The panel now gives it a 44 px minimum height. The touch harness also needed to target a movable tile instead of fixed empty stone. The prior Phase 2 quest-count assertion was updated for the new fifth quest. The board rules and existing solutions stayed intact.
- The initial tablet condition followed the matched return. The final condition follows the saved closing order, as specified. The tests check the earlier lock and the post-win discovery. The design and roadmap needed no edits.
- Production screenshots taken with an inline Playwright harness (`node --input-type=module`, reusing the Chapter 5 console fixture and setup) exposed a cut-off return sign. After label and material adjustments, both signs and the action were visible at 350 × 440 in 2D with directional controls and at 865 × 610 in 3D. The final preview bundle was `index-B80RP62s.js` at 4,465.89 kB minified and 1,528.00 kB gzip.
- **Pending manual validation** includes physical phone and tablet touch, long sessions, hardware GPU performance, mobile browser suspension, Safari/WebKit, Firefox, Android browser behavior, screen-reader use and production audio balance. Emulated touch and Chromium SwiftShader do not establish those results.

## Preservation and conclusion

SHA-256 comparison with the before-edit snapshot confirmed all 68 pending paths remain present. **49 were byte-identical and 19 received the edits listed above.** The eight new paths bring the inventory to 76. The design, roadmap, prior reports, lock implementation, existing board data and Meridian implementation remain intact. HEAD and the index checksum match the snapshot. Nothing was staged, committed or pushed.

**Chapter 5 is playable from entry through the durable Final Chapter handoff in both tested renderers.** The next milestone is the playable Convergence Gallery and the ending.
