# Gameplay Interface, Physical Puzzles & Exploration HUD — Implementation Report (Phase 4)

Branch: `design/creative-complete` (uncommitted working tree on top of `7193d11`). Nothing committed, pushed, deployed or merged.

## 1. Classification
| Area | Status | Notes |
|---|---|---|
| PuzzleBoard / PuzzleTile / PuzzleControls | REFINE | Re-skinned, logic untouched. Mounted in App (main + Sentinel dialog), SanctuaryPanel, SunkenWaterGateTemple3D, WhisperingAqueductTemple3D — all inherit |
| Mechanism primitives | EXTEND | New `src/components/mechanism/` for later non-water families (none implemented) |
| WorldHUD | REFINE | New `hud-atlas.css`; no layout/behaviour change |
| QuestTracker | REFINE | Skin + a11y fix (no nested button) |
| GameHeader | REUSE | Not changed this phase (already atlas symbol based) |
| InteractiveWorldMap (3D only) | REFINE | Chrome re-skinned, honest schematic note, labelled zoom buttons |
| Temple overlays | REUSE | Share PuzzleBoard; wrappers untouched |
| In-puzzle Pause | MISSING | No pause control exists; Back is the app-level control. Not added (would touch app flow) |
| 2D map | BLOCKED | `M` in the 2D world opens the Adventure Map screen; `InteractiveWorldMap` is mounted only in 3D |
| Locations 4–6 map data | BLOCKED | Needs Codex canonical data (§5) |

## 2. Changes
New: `puzzle/puzzleFlow.ts`, `mechanism/Mechanism.tsx`, `mechanism/mechanism.css`, `world/hud-atlas.css`.
Modified: `PuzzleTile.tsx`, `PuzzleBoard.tsx`, `PuzzleControls.tsx`, `Puzzle.css`, `WorldHUD.tsx` (one CSS import), `QuestTracker.tsx`, `InteractiveWorldMap.tsx/.css`, `UI_DESIGN_SYSTEM.md` §16.
Not touched: `App.tsx`, puzzle logic/levels, saves, storage keys, world coordinates, spawns, collisions, triggers, rewards.

Integration-sensitive: (a) `PuzzleBoard` still calls `handleRotate/Undo/Restart/ReleaseWater`, `onComplete`, `onRotationsChange` identically; (b) `PuzzleTile` gained optional props `flow`, `showDeadEnds`; (c) arrow-key focus movement added on the board (no new global shortcuts); (d) QuestTracker header lost `role=button` (toggle button + title button replace it); (e) map copy changed ("Centre on explorer", "Close [M]", header eyebrow); emoji removed from tracker labels.

## 3. Assets
No new binary assets. All visuals are procedural SVG/CSS (original). `explorer_base.glb` not retrieved; the Forgotten Valley illustration not used.

## 4. Validation
Real gameplay (2D app, real level data, Playwright; SwiftShader for 3D): `tsc -b`, `npm run lint`, `npm run build` pass. Puzzle: rotate, undo, restart, hint, failed release (message + dead-end cap), arrow-key focus, Enter rotate, 3px focus, real solution found by brute force and completed to the real completion card, touch tap rotates, no overflow at 390/320, controls ≥48px, reduced-motion transition off, no page errors. HUD (3D): M and J open and Escape closes both, HUD Journal and Map buttons open, HUD focus outline 3px, no stray open dialogs, no page errors.
Not verified: temple overlays inside the 3D world (shared component only, no separate capture); real touch devices; real GPUs. No performance figures are claimed — SwiftShader is software rendering.
Screenshots: `qa-artifacts/gameplay-ui/` (`before-*` / `after-*`, desktop and phone, 2D HUD, 3D HUD, 3D map, puzzle states, 320px).

## 5. Codex integration requirements
1. Canonical map coordinates, region bounds and unlock state for Locations 4–6 (plus a statement of whether the 2D schematic is intended to match the 3D world). The chart plots only what exists.
2. Stable catalogue identifiers (already recorded in Phase 3).
3. If an in-puzzle pause/hint-cost UI is wanted, define it in app flow; the presentation layer only exposes Undo/Hint/Restart/Release.
4. If the 2D world should host the in-world map, wire `InteractiveWorldMap` there (App/TopDown change, left to Codex).
5. When non-water puzzle families are added, supply their own tile renderer and reuse `MechanismPanel/Key/FieldNote/Actions`.

## 6. Housekeeping
`stash@{0}` (redundant with `34f3a14`) is preserved. Dev server stopped.
