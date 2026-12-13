# Campaign Continuity and the Chapter 3 Handoff

**Baseline** · `fe7b7cb1c0176e2fef0fb907205496e2136cd7cf` on local branch `work`  
**Implementation** · Working tree, 11 December 2026

The Silent Reservoir now requires Whispering Aqueduct completion. Restoring the Reservoir awards 750 XP and one Core of the Deep Cistern, completes Chapter 3, and advances the story pointer to Chapter 4. The first win writes the reward and progression together before the normal autosave delay. The existing Primordial Sanctuary board now has a solver-confirmed route. [Milestone audit](NEXT_MILESTONE_AUDIT.md)

## Root causes and entry-point review

The Adventure Map used a saved unlock list. The forest dossiers could launch a board through a separate callback without consulting that list, and the generic next-section action could create an unlock. The generic win handler completed quests and granted rewards, but it had no Reservoir story event or recovery path. Optional viewpoints dispatched the Chapter 1 Sunken Gate discovery event, which could move the story pointer backward. [Application flow](src/App.tsx) · [Story reducer](src/game/story/storyManager.ts)

| Entry point or transition | Enforcement |
|---|---|
| 3D and 2D forest dossiers, via keyboard, visible action or touch | The dossier uses the shared campaign check and keeps inspection available. The App launch handler checks the location again before accepting a quest or changing screens. Surveying the Reservoir viewpoint remains optional and separate from entry. |
| Adventure Map, location preview and mission briefing | The map unlocks are derived from completion. Selection and briefing launch use the same prerequisite as the world. The App redirects a blocked mission view to the map and checks eligibility again when a board reports a win. |
| Generic puzzle's next-section button | Navigates to the next location only if current progression allows access. Completing the generic Aqueduct board through the map or 2D fallback uses existing legacy story reconciliation to establish the Chapter 2 handoff. |
| Restored saves and direct startup | Puzzles are session screens and startup returns to the world. A stored selected quest, a saved location unlock, or an unsupported `activeScreen: "puzzle"` alone cannot open a Reservoir board. The accepted Chapter 2 post-relic Aqueduct resume path remains available. |
| Chapter 2's subterranean return | The existing Aqueduct return event completes Chapter 2. The same prerequisite check then opens the Reservoir. Completed legacy saves with story, quest, site, relic or sanitized Aqueduct completion evidence retain access. |

## Progression, rewards and saves

- A first eligible Reservoir entry records `reservoir_entered` and marks Chapter 3 in progress. `reservoir_restored` marks Chapter 3 completed and Chapter 4 available, advances an earlier pointer to `chapter_4` and retains a later valid pointer. Replaying a completed Reservoir or reopening a completed earlier chapter cannot move that pointer backward.
- The existing quest and live world dossier already agree on **750 XP and one Core of the Deep Cistern**. A single localStorage payload contains the quest state, one completed-site marker, XP, relic, chapter pointer and next location eligibility. A session guard handles a repeated callback before React commits. Save hydration and completion also check reward evidence. Replaying a completed board grants no additional reward.
- The storage key and v4 write format are unchanged. Versions 1–4 continue to load. On startup, prior Reservoir quest, site, relic or story evidence restores completed quest state and can recover the handoff once the prerequisite is met. An older out-of-order save retains earned XP, relics and completed quest evidence while campaign entry stays gated. Aggregate legacy XP does not identify which reward contributed to it, so reconciliation never adds XP or a missing relic when durable completion evidence already exists.
- Missing or invalid pointers in post-Aqueduct saves recover to Chapter 2 until the Reservoir is complete. Durable Chapter 3 completion can recover a missing pointer to Chapter 4. Recognized pointers retain their existing pre-handoff behavior, and an unstarted Prologue stays at Prologue. Explicit null quest selection is preserved. Legacy site IDs in the focus field resolve to quest IDs.
- Optional viewpoints use the existing chapter-neutral Codex path, and the reducer protects older optional discovery calls. The Silent Meridian cabinet, 315° chart, panorama, save alignment and exactly-once recording remain intact. The 2D Journal now receives live story data and can show that same recorded chart.
- The story advances to the existing Chapter 4 entry, **Beyond the Forbidden Forest**, with its existing **Uncharted Tributaries** subtitle. **The Primordial Sanctuary** remains the existing next map board. Its solve does not create a new Chapter 4 storyline, relic or story event.

## Puzzle solver evidence

The authored route enters the final tile at zero-based `(4, 4)` from `(4, 3)`. The fixed destination's previous rotation `3` opened south, beyond the board. An in-memory `node --input-type=module` comparison using the unchanged solver found **0 of 16,384** configurations with the south inlet and **8 of 16,384** with rotation `0`, which opens west. The totals count equivalent straight-tile orientations. One accepted rotation assignment was `ps01=2, ps11=0, ps21=0, ps22=1, ps23=2, ps33=0, ps43=0`. The new regression enumerates only rotatable tiles and asserts the destination stays fixed and west-facing. [Puzzle layout](src/game/puzzleLevels.ts#L120) · [Solver regression](test-campaign-continuity.mjs)

## Files changed in this milestone

| File | Change |
|---|---|
| [src/App.tsx](src/App.tsx) | Shared mission gate, initial campaign recovery, guarded navigation and board completion, immediate coherent save, and canonical quest focus. Preserves the existing Aqueduct resume hunk. |
| [src/components/AdventureMap.tsx](src/components/AdventureMap.tsx) | Lets App validate a map selection and enter the corresponding location together. |
| [src/components/world/MissionDossierDrawer.tsx](src/components/world/MissionDossierDrawer.tsx) | Uses a shared locked action label with the mission-specific prerequisite text. |
| [src/components/world/TopDownForestWorld.tsx](src/components/world/TopDownForestWorld.tsx) | Receives the shared campaign gate and live Journal story. Preserves the existing collision, spawn and position-save edits. |
| [src/game/world/ForestWorld3D.tsx](src/game/world/ForestWorld3D.tsx) | Applies the shared dossier check and records optional viewpoint Codex discoveries through the neutral unlock path. |
| [src/game/story/campaignProgress.ts](src/game/story/campaignProgress.ts) | Defines the gate, completion transition and backward-compatible Reservoir evidence recovery. |
| [src/game/story/storyManager.ts](src/game/story/storyManager.ts) | Adds gated Reservoir story events, preserves later progress on earlier content replay and accepts older completion identifiers. |
| [src/game/story/storyPersistence.ts](src/game/story/storyPersistence.ts) | Repairs invalid or missing pointers after durable Chapter 3 completion while retaining earlier recovery. |
| [src/game/story/storyTypes.ts](src/game/story/storyTypes.ts) | Declares the Reservoir entry and restoration events. |
| [src/game/puzzleLevels.ts](src/game/puzzleLevels.ts) | Corrects the fixed Primordial Sanctuary destination inlet. |
| [test-campaign-continuity.mjs](test-campaign-continuity.mjs) | Adds save, gate, story, idempotence and exhaustive board checks. |
| [test-campaign-continuity-browser.mjs](test-campaign-continuity-browser.mjs) | Exercises actual dossier and briefing paths, reload, same-task win persistence, replay, 2D chart and Sanctuary board. |
| [CAMPAIGN_CONTINUITY_IMPLEMENTATION_REPORT.md](CAMPAIGN_CONTINUITY_IMPLEMENTATION_REPORT.md) | Records implementation and verification. |

## Verification

| Command | Observed result |
|---|---|
| Before implementation, `node test-phase2-stabilization.mjs`, `node test-silent-meridian.mjs` and `TIDELINE_TEST_URL=http://127.0.0.1:3012/ timeout 420s node test-aqueduct-browser.mjs` against the retained Phase 2/3 production bundle | Passed, including post-relic reload, single Aqueduct reward and Chapter 3 availability. |
| `node test-phase1.mjs`, `node test-phase2.mjs`, `node test-phase3.mjs`, `node test-phase2-stabilization.mjs`, `node test-silent-meridian.mjs`, `node test-campaign-continuity.mjs` | Passed. The expected malformed-JSON fixture warning and existing Rapier initialization deprecation appeared. |
| `./node_modules/.bin/tsc -p tsconfig.app.json --noEmit --incremental false` and the equivalent command for `tsconfig.node.json`, `npm run lint`, and `git diff --check` | Passed. |
| `npm run build` | Passed. Vite reported its existing large-chunk advisory. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3013/ timeout 480s node test-aqueduct-browser.mjs` against Vite dev | Passed, exit 0. Entered through the surface dossier, restored both branches and Master Control, and verified post-relic reload, one reward, surface return and Chapter 3 availability. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3013/ timeout 720s node test-silent-meridian-browser.mjs` against Vite dev | All six cases passed, exit 0. Verified the optics expedition, physical simulation of terrace traversal, early gate, emulated touch, Reservoir access with and without the chart, and both front camera positions. The expedition test verified partial, solved and recorded reloads and unchanged plot and rewards. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3012/ timeout 420s node test-campaign-continuity-browser.mjs` against the fresh production build | Passed, exit 0. Verified early denial and reload in both renderers, locked map locations, the generic Aqueduct-to-Reservoir transition, eligible dossier and briefing access, same-task win persistence and repeated clicks, a later replay, one chart in the 2D Journal and a successful Sanctuary solve. Earlier harness attempts used the legacy coordinates and the wrong ARIA role for the Discoveries tab. The final run used the live world position and the tab role. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3012/ timeout 420s node test-responsive-browser.mjs` against the fresh production build | Passed, exit 0. Verified all three 2D spawn/save cases and forest HUD and Aqueduct touch and scrolling at all five viewport sizes. The known interception did not occur in this run. |

## Known limitations and pending manual checks

Mid-board rotations on the generic Reservoir board remain session-local. Reload before a win returns the player to the world, where an eligible expedition can be reopened. Successful completion and reward recovery use the durable save. A browser that denies localStorage cannot guarantee persistence across reload. The existing autosave can retry during the session.

The browser tests use seeded saves and Chromium SwiftShader. A continuous fresh-game walkthrough from the Prologue through the Reservoir, physical-device touch, Safari and Firefox, and current hardware performance measurements remain pending. The historical intermittent Journal-button/Map-tap interception remains tracked separately. The authored Chapter 4 expedition and a dedicated Reservoir interior are outside the scope of this milestone. [Phase 3 audit](PHASE3_FINAL_AUDIT.md) · [Milestone audit](NEXT_MILESTONE_AUDIT.md)

## Preservation

The 16 Phase 2 paths were snapshotted before implementation. The Phase 2 hunks still apply in reverse with a dry run against the final working tree. Fourteen paths retain identical bytes. The two overlapping integration files, `src/App.tsx` and `src/components/world/TopDownForestWorld.tsx`, retain their Phase 2 changes alongside the new campaign integration. `NEXT_MILESTONE_AUDIT.md` remains byte-identical. No files were staged. HEAD stayed at the requested checkpoint and no push was performed.
