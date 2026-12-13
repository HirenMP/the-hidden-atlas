# Forbidden Threshold implementation report

**Chapter 4 · Beyond the Forbidden Forest / Uncharted Tributaries**  
**Baseline** · `fe7b7cb1c0176e2fef0fb907205496e2136cd7cf` and the existing pending work.

## Player route

1. Restore the Silent Reservoir. Its existing board, prerequisite and 750 XP/Core reward remain in place. The successful result signals that the southern channel is answering. The Journal records **The Southern Overflow**. Returning Reservoir-completed saves recover this lead by reading their campaign evidence.
2. Follow the waymarked southern route in the Forgotten Ruins or use the location 4 expedition briefing. The 3D route uses the extant basin and Threshold arch. The 2D route extends the reachable forest trail to a signed connector and a separate walkable top-down map of the Abyssal Wilds. Use **Read the Threshold plate** to begin Chapter 4.
3. Record the **Root Feed** at Eternal Grove and the **Emergency Spill** at Blackwater Basin, in either order. The Grove station describes the isolation gate. The Blackwater interaction is on the causeway, beside the marks in the shifted spillway. The quest checklist and field-map markers update after each record.
4. Approach the **Monolith of Echoes**. It opens the **Sentinel Bypass** panel when both records are present. The panel uses the original **Primordial Sanctuary** board and key `primordial-sanctuary`, including its fixed west-facing receiver and the same rotation, undo, reset, hint and flow validation behavior.
5. The Monolith returns a signal after a durable win. The Journal records **The Warden's Transit Order** and names the Forgotten Catacombs. Visit the Catacombs approach, return through the southern trail to the Forgotten Ruins, or replay the pressure test from the restored console or Journal. Chapter 5 appears available after the win. The Chapter 5 archive mission and Sanctuary interior remain future work.

Both renderers call the same route gate and station actions. Their world controllers provide close-range prompts through mouse, keyboard **E**, and the touch **Act** input. Shared native dialogs own focus and input, and their body scrolls independently of the game viewport. The 3D scene uses authored landmarks and Rapier. The 2D route uses the existing movement loop, player sprite and collision resolver with a local coordinate projection. The overworld save grid keeps its established scale and meaning.

## Checkpoints, persistence and rewards

- The optional version-1 `threshold` payload is stored in the existing v4 save envelope. It contains a named route checkpoint, entry state, the two evidence flags, movable tile rotations and durable completion. The existing reader still accepts versions 1–4. A confirmed old Reservoir win opens the expedition without an extra Core or reward. An old location-4 unlock or an undurable generic board win does not establish Chapter 4 completion.
- Entry, evidence recording and opening the Monolith board persist the checkpoint through the existing owner. An interrupted board resumes from the Monolith with its valid rotations. The restricted tile IDs, fixed inlet and finished state are validated. An inconsistent claim of late completion is reported as an invalid save by the existing read-only recovery flow, leaving the original bytes in storage.
- A solved board commits the completed quest and site, two evidence records, saved solution, transit order, one **Tributary Warden's Seal**, **400 XP**, Chapter 4 completion and Chapter 5 availability in one owned write. The clean route reaches **1,950 XP, level 7**. A failed write keeps the solution pending and permits retry. Repeated callbacks are fenced in the active session, and replay consults the already committed result. XP, relics, inscription and the unlock event are issued once on a successful first win.
- Neither the save key nor the save-session ownership protocol changed. Waiting tabs use the existing read-only preview and single-read lock handoff. The Silent Meridian logic, its optional status and 315° destination remain unchanged.

## Files changed

| Files | Scope |
|---|---|
| `src/App.tsx`, `src/data/locations.ts`, `src/components/MissionBriefing.tsx` | Bind location 4 and the Reservoir result to the expedition trail. Share board and station interactions across modes and expose the Chapter 5 lead. |
| `src/game/threshold/thresholdProgress.ts`, `src/game/story/campaignProgress.ts`, `src/game/story/storyTypes.ts`, `src/game/story/storyData.ts`, `src/game/quests/questData.ts`, `src/game/save/saveManager.ts` | Expedition gates, evidence, quest and Journal content, save validation and one-time completion. |
| `src/game/threshold/thresholdWorld.ts`, `src/game/threshold/thresholdMap2D.ts`, `src/game/threshold/ThresholdMarkers.tsx`, `src/game/world/ForestWorld3D.tsx`, `src/components/world/TopDownForestWorld.tsx` | Shared station anchors and checkpoints, 3D trail markers and causeway access, 2D connector and local terrain. |
| `src/components/world/WorldHUD.tsx`, `src/components/world/InteractiveWorldMap.tsx`, `src/components/world/ThresholdPanel.tsx`, `src/components/world/ThresholdRouteMap.tsx`, `src/components/world/Threshold.css`, `src/components/quest/QuestJournal.tsx`, `src/components/puzzle/PuzzleBoard.tsx` | Station prompts, map objectives, field notes, responsive board and completion, and replay. |
| `test-forbidden-threshold.mjs`, `test-forbidden-threshold-browser.mjs`, `test-phase2.mjs`, `test-campaign-continuity.mjs`, `test-campaign-continuity-browser.mjs` | Expedition, authored solver count, updated campaign entry assertions and storage regressions. |

## Verification

The final production preview serves `index-nkWY961j.js` on port 3042. Vite on port 3041 is used by the 3D traversal harness, which observes the live Rapier body and aligns the camera. Walking uses the real keyboard handlers, physics, colliders and proximity checks. The harness pauses drawing during sustained movement to limit SwiftShader contention and restores it at stations. Earlier regression runs used the same server before the last changes to local 2D stones and the completion text.

| Command | Observed result |
|---|---|
| `node test-phase1.mjs`, `node test-phase2.mjs`, `node test-phase3.mjs`, `node test-phase2-stabilization.mjs`, `node test-silent-meridian.mjs`, `node test-campaign-continuity.mjs`, `node test-forbidden-threshold.mjs` | **7 passed, 0 failed.** The new suite passed six groups, including the final collision layout in both directions. The existing production solver confirmed **8 wins in 16,384** permitted rotations. The board and solver source match the baseline. |
| `./node_modules/.bin/tsc -p tsconfig.app.json --noEmit --incremental false`, `./node_modules/.bin/tsc -p tsconfig.node.json --noEmit --incremental false`, `npm run lint`, `git --no-optional-locks diff --check` | **4 passed, 0 failed.** |
| `npm run build -- --outDir /tmp/tideline-ft-production` | **Passed.** Vite reported the existing large-chunk advisory. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3042/ timeout 400s node test-save-handoff-recovery-browser.mjs` | **8 passed, 0 failed.** Includes the original read-loss reproduction, byte preservation, retry, refresh, invalid data and a closed handoff. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3042/ timeout 400s node test-multitab-save-integrity-browser.mjs` | **9 passed, 0 failed.** Includes exclusive startup, stale-autosave fencing, exactly-once Reservoir reward, rejected writes and v1–v4. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3042/ timeout 650s node test-campaign-continuity-browser.mjs` | **3 passed, 0 failed.** Both modes retain the Reservoir gate. The updated 2D route confirms guarded Chapter 4 entry, reward and reload, and the optional chart. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3042/ timeout 650s node test-reliable-launch-browser.mjs` | **9 passed, 0 failed.** Includes 350 × 440 touch, graphics recovery, an Aqueduct checkpoint and real Chromium context loss. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3042/ timeout 650s node test-responsive-browser.mjs` | **13 passed, 0 failed.** Verified 2D spawns, forest HUD and Aqueduct touch controls and scrolling across five viewports. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3042/ timeout 650s node test-aqueduct-browser.mjs` | **6 passed, 0 failed.** Verified the landing and descent, both branches, hints, partial board and relic resume, Journal, one award and the Chapter 3 handoff. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3042/ TIDELINE_DEV_URL=http://127.0.0.1:3041/ timeout 560s node test-forbidden-threshold-browser.mjs fresh` | **Passed.** No initial save. Won the first three boards through normal UI, followed the Reservoir lead, walked and recorded the two stations, resumed a partially rotated board after reload, verified one transaction and replay, continued to the Catacombs and confirmed one Journal inscription. |
| Same command, with `connector` in place of `fresh` | **Passed.** Walked from the Reservoir to the newly reachable 2D connector, entered the local map and returned to the Forgotten Ruins with unchanged early progress. |
| Same command, with `faults` in place of `fresh` | **Passed.** At 350 × 440, raw touch reached the prompt, dialog action and board. The board stayed inside the viewport with internal scrolling. An injected reward write failure left Chapter 5 and the reward pending. Retry committed the whole snapshot, the waiting tab saw it, and its failed handoff read left the save bytes intact until a successful retry. |
| `TIDELINE_DEV_URL=http://127.0.0.1:3041/ timeout 560s node test-forbidden-threshold-browser.mjs world` | **Passed.** Resumed a v1 Reservoir-completed save, followed the live 3D trail, recorded both stations, crossed the Blackwater causeway, solved the sentinel at the Monolith, and verified Chapter 5 and the reward after 3D → 2D → 3D transitions and reload. |
| `env -u TIDELINE_SCREEN_DIR TIDELINE_TEST_URL=http://127.0.0.1:3041/ timeout 420s node test-silent-meridian-browser.mjs reservoir early` | **2 passed, 0 failed.** The Reservoir launches with and without a chart. The pre-Aqueduct gate remains enforced and the reduced-motion panorama remains accessible. An earlier full-browser invocation was stopped during overlapping software-WebGL tests. The full Node Meridian solver and persistence suite passed. |

The final successful selections logged **54 Chromium checks or scenario groups**, including all four new expedition cases. The campaign milestone is verified through the Chapter 5 unlock in both renderers. Chapter 5 content and physical-device acceptance are separate work.

Initial walking runs exposed genuine local collision problems at the 2D arch and at props near the Grove and Monolith. The wider passage and adjusted props are covered by bidirectional checks using the actual collision resolver. A 3D test route also hit a pre-existing Hollow Labyrinth wall while attempting a straight line. The physical test follows the opening around it. Slow software drawing affected early concurrent browser attempts, so traversal now keeps the game physics active while restoring the rendered view at each station. The gameplay gates and board assertions were retained.

## Preservation and verification limits

- The original `work` checkout contained 53 pending paths, including the campaign design added after the prior 52-path inventory. All remain present. SHA-256 comparison verified 41 byte-identical paths and 12 intentional expedition or regression-test overlaps. The campaign design, roadmap, previous reports, Sanctuary board, water solver, save-session lock and the Meridian expedition source were preserved. HEAD and the index remain at the original state. Nothing was staged, committed or pushed.
- Physical-device touch, iOS Safari, Android browser behavior, Firefox, hardware GPU performance and assistive-technology acceptance are pending. The measured browser results are Chromium software WebGL and emulated touch. The local map and named scene checkpoints are intended to preserve expedition progress across renderer changes. They do not save every interim footstep inside the new region.
- The save reader accepts old versions 1–4. An older writer from before this expedition lacks the additional `threshold` fields. Mixed-version play and rollback through that older writer are outside the verified compatibility boundary.
