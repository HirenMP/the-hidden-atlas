# TIDELINE Phase 2 stabilization

**Status — TESTED**  
**Baseline:** GitHub main at `afe0a83`  
**Scope:** Existing mission behavior, local-save compatibility, 2D spawn and touch layout.

## Summary

Phase 2 stabilizes the existing game against three traversal blockers, local Aqueduct save and hint defects, the 2D campsite spawn, and narrow-screen controls. The work starts from the audited `afe0a83` revision. Validation uses disposable saves, with no dependency or lockfile changes.

## Changes

| File | Reason |
|---|---|
| `PROJECT_MASTER_PLAN.md` | Stores the supplied master plan verbatim as the repository reference. |
| `src/App.tsx` | Resumes a save inside the Aqueduct after relic recovery so the player can still leave the mission through its normal route. |
| `src/game/player/PlayerController.tsx` | Allows an underground scene to supply its own safety bounds. Chapter 1 uses its existing defaults. |
| `src/game/temple/WhisperingAqueductTemple3D.tsx` | Uses Aqueduct bounds, initializes the body with the scene colliders, corrects the entrance ramp and sanctum threshold, uses the existing bark texture and graphics preset, manages optional hint state, restores the master board and wires touch movement. |
| `src/game/temple/aqueductTypes.ts` | Repairs malformed mechanisms and inconsistent checkpoints, accepts optional master-board rotations, and keeps calibration answers in explicit hints and inscriptions. |
| `src/components/puzzle/PuzzleBoard.tsx` | Opt-in initialization and change notifications for tile rotations. Existing callers keep their current local-board behavior. |
| `src/components/world/TopDownForestWorld.tsx` | Moves 2D spawns outside the tent only when their collider overlaps it, centers the camera on the corrected position and publishes live 2D position to the existing save path. |
| `src/components/world/ForestWorld.css` | Wraps the HUD action strip on narrow layouts and keeps dialogs scrollable. |
| `src/components/puzzle/Puzzle.css` | Adjusts spacing for narrow puzzle boards and controls. |
| `src/game/temple/SunkenTemple.css` | Wraps temple actions, makes the board scrollable and lays out touch movement and interaction prompts. |
| `src/game/temple/SunkenWaterGateTemple3D.tsx`, `src/game/temple/TempleTouchControls.tsx` | Adds a shared touch movement pad for both temple scenes using the controller's existing virtual input path. |
| `test-phase2-stabilization.mjs`, `test-aqueduct-browser.mjs`, `test-responsive-browser.mjs` | Adds isolated save/hint fixtures, a Chapter 2 browser journey and viewport, touch and 2D spawn coverage. |
| `PHASE2_STABILIZATION_REPORT.md` | Records changes, validation, limitations and the next design milestone. |

## Reproductions and regression coverage

| Problem | Reproduction and expected behavior | Correction and coverage |
|---|---|---|
| Entrance and chambers use Chapter 1’s bounds | Enter the Aqueduct from Shadow Thicket. The body should appear at the top landing. On the baseline, the scene started at the hall recovery position because the controller treated z > 22 as out of bounds. The same guard covers the outer wing and sanctum coordinates. | Aqueduct bounds follow its existing floor footprint. Wait for loaded geometry before introducing the explorer body. Browser route traverses the entrance, both wings and the sanctum. |
| Ramp geometry obstructs travel | Walk forward from the entrance landing. With corrected bounds, an earlier attempt stopped near z = 26.4. The ramp surface should join the landing and hall. | Set the ramp to descend toward the south, with the top face joining both surfaces and the far edge inside the landing seam. The route verifies the climb down. |
| Open gate is blocked by a floor step | After restoring the master controller, walk south through the newly opened gate. The normal walking route stopped at z ≈ −28.7 where the sanctum floor rises 0.3 m. | Add a local sloped threshold at the original gate. A focused browser check walked through, claimed the relic and verified post-relic resume, Journal, reward and return. |
| Save hydration and puzzle retention | Load an entered save with invalid valve fields and a completed checkpoint behind a closed gate. Before the change, invalid input could become NaN and the checkpoint stayed inside the sealed sanctum. Closing or reloading midway through the master board discarded rotations. Reloading after claiming the relic skipped the mission exit. | Sanitize field types and gates, restore a safe checkpoint, retain an optional map of valid board rotations and honor the saved Aqueduct screen. The unit test covers legacy and malformed data. Browser cases cover branch and board reload, re-entry, and post-relic resume. |
| Fresh and affected returning 2D spawn | Start in 2D at the original camp center. The explorer should move immediately. The player’s radius overlaps the tent, and collision rejects every incremental movement. | Move only an overlapping spawn just north of the tent and retain the full tent collider. Follow from the corrected point and sync walking position. Browser checks assert placement, movement and save update for fresh, overlapping and valid returning positions. |
| Aqueduct hints disclose the answers and update the parent during render | At tier 0, inspect branch labels, objectives or feedback. Press Q. The baseline shows exact calibration and logs a React warning about updating `App` while rendering the temple. | Use the saved tier as the single hint state, advance it from user events and clear it as the objective advances. Leave the solutions in the authored tablets and explicit final hints. Unit and browser checks exercise progressive text, reload and completion. |
| Viewport clips HUD and temple controls | Open the 3D HUD on narrow devices. Map and return actions previously extended beyond the viewport. The temple board could extend past the usable height, and touch users lacked movement inputs inside the temples. | Reflow the existing buttons, maintain 44 CSS px touch targets on key actions, and let puzzle content scroll. Expose touch movement via existing virtual keys. The responsive suite checks measured bounds, dialog access and puzzle interaction. |

## Save compatibility

The storage key is still `tideline_forest_save_v2` and current version is still 4. No migration is required to load valid older saves. New Aqueduct board rotation data is optional and scoped to that mission. Older in-progress saves without it start the board at its authored rotations and keep their branch progress, checkpoint and other fields. The legacy read checks use synthetic v1–v4 fixtures and assert that reading does not overwrite the stored value. New-save and reload checks run in isolated test browser storage. Undo history remains local to a board session. Legacy generic routing boards and Chapter 1 were outside the new Aqueduct rotation persistence path.

## Validation

| Exact command or procedure | Result |
|---|---|
| `npm run build` | Pass. Vite still reports the existing large-bundle warning. |
| `./node_modules/.bin/tsc -b --force` | Pass. |
| `npm run lint` | Pass. |
| `node test-phase1.mjs` | Pass. Includes camera, 2D collision and deterministic obstacle checks. |
| `node test-phase2.mjs` | Pass. Includes one-time reward, quest progression and expected corrupt-JSON recovery warning. |
| `node test-phase3.mjs` | Pass. Includes world coordinate round-trip, physics and terrain. Rapier printed its existing initialization deprecation warning. |
| `node test-phase2-stabilization.mjs` | Pass. v1–v4 reads, partial branch, master board save, malformed fields and hints. |
| `npm run preview -- --host 127.0.0.1 --port 3012 --strictPort` | Served the production build locally for isolated tests. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3012/ timeout 400s node test-responsive-browser.mjs` | Pass. 3 isolated 2D spawn cases and the viewport matrix below. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3012/ timeout 480s node test-aqueduct-browser.mjs` | Pass. Verified the full required Chapter 2 route from Shadow Thicket to Chapter 3 availability. |
| `git diff --check` | Pass. |

### Browser matrix

Chromium with software WebGL and touch emulation. The forest checks assert viewport bounds and tap-open and tap-close map, Journal and settings. The Aqueduct check starts from a synthetic console checkpoint, presses the virtual move control, taps the console prompt, and uses scroll, hint and tile rotation at each size.

| Viewport | Forest actions | Aqueduct board |
|---|---|---|
| 360 × 640 | Pass | Pass |
| 390 × 844 | Pass | Pass |
| 768 × 1024 | Pass | Pass |
| 1024 × 768 | Pass | Pass |
| 1440 × 900 | Pass | Pass |


## Chapter 2 acceptance

The browser journey starts with an isolated Chapter 1 completion fixture and enters Chapter 2 from the normal Shadow Thicket mission dossier. It walks from the entrance landing to the hall, checks the locked console, reads the hall and branch inscriptions, restores west and east, and solves the master board. It checks branch state and hints after saving, reloading and re-entering, and verifies that a partial board retains its rotation on reload. It then crosses the sanctum threshold, collects the Sigil, checks the Journal and Codex entry, reloads with the relic already collected, and uses the surface return. The save shows a single 500 XP grant, one relic entry, Chapter 2 completed and Chapter 3 available.

This test covers the west-first path and the Surface action. It does not cover a full Chapter 1 playthrough, east-first traversal, every optional inscription, or a return up the entire staircase. The browser checks were automated. Manual playtesting, physical phone/tablet checks, hardware performance profiling, Safari and Firefox remain unverified. The Vite bundle-size and Rapier deprecation warnings remain.

## Phase 3 proposal — The Silent Meridian

**Status — PROPOSED.** A short optional expedition at the existing Celestial Observatory on Cloudspire Ridge. The Aqualith records show the same survey mark pointing to two different places. Players examine the armillary and its field notes to learn which line the surveyors actually used.

The player follows a Journal lead to the Observatory, reads two nearby marks, and uses the existing interact action to rotate two optical mirrors in discrete steps. A visible beam and receiver symbols show which segments are aligned. The clue teaches that the incoming and outgoing angles match around the mirror's normal. The correct path illuminates a recessed chart, marking an earlier survey station and adding a new piece of evidence to the Journal. The reveal changes the scene lighting and opens a short recess at the existing terrace.

Reuse current traversal, camera, viewpoint interaction, map landmark, Journal and discovery persistence. Add one local interaction state, a deterministic two-mirror solver, minimal mesh and light effects, and one Codex entry. Store mirror positions and completion under a small expedition-specific save record after a compatibility test. The current Observatory discovery remains usable. The survey is fictional and the optics explanation is factual.

Scope is one landmark, two mirrors, one reveal and one evidence entry. A rough estimate is **5–9 developer days** including design, integration and QA. Main risks are beam readability on low graphics settings, touch aiming, color-only feedback, and replay or reload reapplying the discovery. Use labeled receiver states, a keyboard/touch rotation step, and one-time evidence tests. The proposal is ready for creator review.
