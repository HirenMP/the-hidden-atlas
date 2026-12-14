# Chapter 6 · Basin Convergence

Milestone 2 · 13 December 2026 · HirenMP/tideline

## Starting point

The checkout at `/workspace/tideline-work` was on `work`. The local HEAD and GitHub's `refs/heads/work` both pointed to `b42ba55e2b4713570eba4c212299b71bb5c05d15`. The index was empty of changes. The initial working tree contained the expected local Gallery milestone.

- Modified files were `src/App.tsx`, `src/components/world/SanctuaryPanel.tsx`, `src/data/locations.ts`, `src/game/sanctuary/{SanctuaryInterior.tsx,sanctuaryLayout.ts,sanctuaryProgress.ts}`, `src/game/story/{campaignProgress.ts,storyData.ts}`, `test-last-sanctuary.mjs` and `test-last-sanctuary-browser.mjs`.
- Untracked files were `src/game/sanctuary/convergence.ts` and `CONVERGENCE_GALLERY_IMPLEMENTATION_REPORT.md`. Both remain local. The Gallery implementation was present through the One waterline checkpoint.

I consulted the Codex handoff, project master plan, complete game roadmap, campaign design (especially sections 5 and 6), Convergence Gallery and Last Sanctuary reports. I checked the actual station and room code, board and tile components, controls and styles, `puzzleTypes.ts`, `puzzleLogic.ts`, Sanctuary progress, campaign reconciliation, `saveManager.ts`, App's save and lifecycle paths and the Sanctuary regression fixtures. The existing solver traverses mutually facing ports from the source. Its reachability result is specific to the selected destination.

## Playable path and implementation

After Chapter 5, enter the Gallery, record the three outlets and sealed return, and save **One waterline** at the north basin controls. Choose **Open Basin Convergence** at those controls. The objective points back to the board while the checkpoint is open. The application checks the Counterseal, chapter access, room, panel, checkpoint and all five Gallery records. The existing 2D and 3D station handlers enter the same dialog. Collision geometry is unchanged.

The 5×5 board has seven movable conduits, fourteen fixed empty cells, a fixed source and three fixed receivers. The source is at (2,0). Root beds, Spillway and Lower channel occupy (0,2), (2,4) and (4,3). Coordinates are zero-based. The scramble starts one clockwise turn past the design witness. The board uses existing rotation, undo and restart controls, keyboard-accessible buttons and three successive optional hints. Letters on the receivers correspond to the named status indicators. The accessible tile descriptions include position and port directions. No solution is displayed.

The evaluator checks all cells against the authored shape and fixed rotations. For each evaluation it passes one tile array and source to three calls of the unchanged `simulateWater()`, varying only the destination. The all-outlet result is `reached.every(Boolean)`. Feedback derives from the current tiles after each change. The lit network is the solver's complete breadth-first traversal, independent of receiver selection. There is no history of previously reached receivers. Release evaluates a fresh copy of the layout. Only an all-three result can attempt a solved write. Single-destination levels keep their existing simulation path.

## Save contract

- The existing v4 envelope and key remain unchanged. The optional `sanctuary.basin` contains exactly the seven movable rotation values under `rotations` and a boolean `solved`. It is independent of the Service Feed board. Only a recorded basin checkpoint permits restoration.
- Each edit, undo and restart goes through the existing owned Sanctuary write before changing the displayed board or undo history. A rejected edit keeps the previous layout. A fully connected draft remains unsolved until release. On release the save path rebuilds the canonical board from the candidate rotations and checks the three destinations again before atomically saving the solution. A failed write leaves the configuration available for retry.
- Loading discards malformed draft rotations. A claimed win without valid evidence or a simultaneous solution blocks loading and leaves the original bytes in place. Reopening a solved basin shows a confirmation. The Journal preserves the original inspections. The central return stays sealed.
- The Final Chapter remains in progress. The clean fixture retains 2,550 XP, level 9, its existing inventory and completed sites. The milestone adds no reward, quest completion, ending flag or new story revelation. No changes were made to the Silent Meridian.

## Solver evidence

`test-basin-convergence.mjs` checks the dimensions, fixed cells, source, receivers, tile kinds and starting rotations. It enumerates four turns of each movable tile with the real rotation helper. For every frozen layout, it compares each runtime result with three direct calls to the production simulator using independently specified receiver coordinates. This is an independent enumeration and comparison against the same authoritative engine. Equivalent rotations count separately.

| Supplied outlets | Layouts |
| --- | ---: |
| 0 | 13,598 |
| 1 | 2,650 |
| 2 | 134 |
| 3 | 2 |
| Total | 16,384 |

The start reaches zero outlets. The 2,784 partial layouts and two solutions match the design. Tests also alternate complementary partial layouts, corrupt fixed and empty cells, change dimensions, remove cells and submit invalid rotations. No production solver rule changed.

## Milestone 2 files

| File | Change |
| --- | --- |
| `src/game/sanctuary/basin.ts` | New geometry, hints, evaluation, save validation and access rules |
| `src/game/sanctuary/convergence.ts` | Checkpoint objective |
| `src/game/sanctuary/sanctuaryProgress.ts` | Optional puzzle state and solved objective |
| `src/game/story/campaignProgress.ts` | Reject unsupported solved claims before loading |
| `src/App.tsx` | Board access, owned edit and completion writes |
| `src/components/world/SanctuaryPanel.tsx` | Basin dialog, station state and return to Gallery |
| `src/components/puzzle/PuzzleBoard.tsx` | Live status, guarded moves, hints and release |
| `src/components/puzzle/PuzzleTile.tsx` | Receiver marks, accessible port labels and solved lock |
| `src/components/puzzle/Puzzle.css` | Responsive outlet indicators |
| `test-basin-convergence.mjs` | New exhaustive solver and corruption tests |
| `test-last-sanctuary.mjs` | Save versions 1–4, proof and retreat tests |
| `test-last-sanctuary-browser.mjs` | Board, route, small-screen and failure coverage |
| `BASIN_CONVERGENCE_IMPLEMENTATION_REPORT.md` | This report |

## Verification commands and results

From the checkout, using Node 24.22.3, npm 11.19.1 and Chromium 156.0.8078.79. The production preview on port 3052 was already running. For reproduction it can be started with `npm run preview -- --host 0.0.0.0 --port 3052 --strictPort` after building. Run the development server in a separate terminal.

```bash
cd /workspace/tideline-work
export npm_config_cache=/workspace/scratch/tideline-npm
export TIDELINE_DEV_URL=http://127.0.0.1:3051/
export TIDELINE_TEST_URL=http://127.0.0.1:3052/
npm run dev -- --host 0.0.0.0 --port 3051 --strictPort
```

In the test shell with those exports, the following commands were used across development and final verification.

```bash
set -e
for f in test-*.mjs; do
  case "$f" in *-browser.mjs) continue ;; esac
  node "$f" >"/tmp/basin-$f.log" 2>&1
done
npm run lint
npx tsc -p tsconfig.app.json --noEmit --incremental false
npx tsc -p tsconfig.node.json --noEmit --incremental false
npm run build
git diff --check
node test-last-sanctuary-browser.mjs early direct faults flat galleryTouch gallery
node test-last-sanctuary-browser.mjs flat galleryTouch gallery
node test-multitab-save-integrity-browser.mjs
node test-save-handoff-recovery-browser.mjs
node test-last-sanctuary-browser.mjs gallery
node test-last-sanctuary-browser.mjs basin
```

- All nine Node suites exited successfully. These were Basin Convergence, campaign continuity, Forbidden Threshold, Last Sanctuary, phase 1, phase 2 stabilization, phase 2, phase 3 and Silent Meridian. Sentinel Bypass retained 8 solutions in 16,384 rotations and Service Feed retained 32 in 65,536.
- Lint, both TypeScript checks, production build and whitespace checks passed. Vite still warns about a chunk over 500 kB.
- The first combined Chromium command passed early, direct and faults. It stopped on a refused connection to port 3051 before the flat route. Restarting Vite and confirming the game title restored the development server. The next invocation passed flat, galleryTouch and gallery. The existing checks cover Chapter 4 through the Chapter 5 handoff, gated entry, failed writes, touch movement, inspection reloads, Journal persistence and retreat.
- The expanded gallery case passed separately on the development server. It walks the entire 2D Gallery, checks all five unique Journal entries, retries a rejected checkpoint, recovers ownership, retreats and re-enters. It opens the actual board, closes and restores a partial layout, solves it, checks the player snapshot and walks back to check the Lower channel. Development navigation uses the existing coordinate instrumentation. The production board test uses a synthetic Chapter 5 win and Gallery transitions without movement instrumentation.
- Nine multi-tab integrity groups and eight handoff recovery groups passed. These include competing writers, failed reads, invalid saves, retry after rejected writes and surviving a closed owner tab. Regression groups ran during development. The extended Gallery route and final production board run cover the last UI changes.
- The production Basin case passed at 350 × 440 with keyboard, mouse and emulated touch. It checked all three hint steps, horizontal fit, a rejected edit, live changes, undo and restart. Separate releases supplying only the spillway and then only the other two outlets both failed. Reload restored the two-outlet draft. Reaching all three still left the draft unsolved. An injected completion write failure kept the exact rotations and the waiting tab saw no win. Retry committed the solution. An injected failed read on handoff preserved the saved bytes. Retry reopened the solved controls with no new play action.

## Limitations and scope

The licensed explorer model is absent. Neither the restricted asset nor a substitute was retrieved. 3D and renderer switching were not runtime-tested. The shared board and both render paths compiled. With an authorized model, the extended `node test-last-sanctuary-browser.mjs gallery3d` case includes a switch round trip with a partial board. Physical touch devices, other browsers and GPU behavior remain unverified. Undo history and hint position are local to the open board. The layout and validated solved state persist.

Milestone 3 was not started. No epilogue, ending, credits, postgame or replay work was added. All work remains local and unstaged. No commits, merges, pushes or history changes occurred.
