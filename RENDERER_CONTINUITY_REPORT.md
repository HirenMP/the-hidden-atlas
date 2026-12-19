# Renderer Continuity Report (Overnight Stage 4)

All browser evidence is software-rendered (SwiftShader). No result here qualifies real GPU hardware.

## What a 2D ↔ 3D switch must preserve, and where it lives

| State | Owner | Continuity |
| --- | --- | --- |
| Position | App `playerState` (2D grid), mirrored by the active renderer. Interiors use the live position (`SanctuaryInterior` `liveRef`). | Converted with `to3DCoords`/`to2DCoords`. The 3D spawn is clamped to the terrain. |
| XP, level, relics, stamina | App `playerState` | Renderer-independent |
| Quests, story, codex, chronicle | App state | Renderer-independent |
| Investigation notes, pins, hypotheses | App `investigation` | Renderer-independent |
| Custom waypoints, explored fog cells | App `worldExpansion` | Renderer-independent. Only the 3D map and minimap draw waypoints (see Parity). |
| Checkpoints and puzzle rotations | Per-site progress (`threshold`, `sanctuary`, temples) | Renderer-independent; interior switches keep the station |
| Save writer | Single exclusive Web Lock | Unchanged by switching |

## Safe-transition checks

| Check | Coverage |
| --- | --- |
| No carried input | Keys are cleared on changes of renderer and lock (`SanctuaryInterior` resets `keys` on `mode` and `locked`; `PlayerController` clears them on `controlsLocked`; `Room2D` also clears them on window blur). **New test:** a key held through a forest 2D → 3D switch does not move the 3D player. |
| No duplicate triggers or rewards | Rewards are guarded by completion state (`completeSanctuary`, temple completion IDs), not by renderer events. `switchTwice` (Last Sanctuary suite) asserts version, records and the single exclusive owner across two round trips mid-puzzle. |
| No duplicate scenes or loops | **New test:** exactly one world canvas after each switch (the 2D canvas is removed when 3D mounts, and the reverse). The single-canvas assertion is the observable check; the frame loops are not instrumented separately. |
| Ownership | **New test** and `switchTwice`: one exclusive writer before and after. |
| WebGL failure | `test-reliable-launch-browser.mjs` covers unsupported WebGL2, a null context, renderer initialization failure, and a real context loss falling back to 2D with the save intact. |

## New test: `test-renderer-continuity-browser.mjs`

Forest 2D → 3D → 2D, on the preview:

- Progress and records stay byte-identical: XP, level, relics, quests, sites, unlocked locations, chapters, codex,
  waypoints and investigation.
- Position is kept within the clamp tolerance.
- No held input is carried into 3D.
- One renderer and one exclusive writer after each switch.
- No page errors.

Result: **PASS** on the first attempt.

## Parity audit (2D vs 3D): differences, not defects introduced here

- **Custom waypoints:** set and drawn on the 3D map and minimap. The 2D world does not draw them. They are kept and
  reappear in 3D.
- **Region discovery:** 3D records `discoveredRegions`. 2D names the region (now the canonical one, Stage 3) but
  does not record discovery.
- **Panoramic viewpoints and their cinematics** exist only in 3D. 2D has no equivalent, so nothing is recorded there.
- **Interiors** (Threshold, Last Sanctuary) have full 2D and 3D parity, covered by the Sanctuary and Threshold suites.

None of these loses data. They are presentation gaps, recorded for a follow-up assignment.
