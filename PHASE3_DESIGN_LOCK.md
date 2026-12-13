# Phase 3 design lock — The Silent Meridian

**11 December 2026 · Design only**  
**Reviewed baseline** — `afe0a83` with the accepted Phase 2 stabilization changes. This document resolves the two decisions from the [Phase 3 design review](PHASE3_SILENT_MERIDIAN_DESIGN_REVIEW.md). Dimensions and copy below are the design targets. Traversal, camera framing and ergonomics remain implementation acceptance checks.

## 1. Survey instrument placement

Place the instrument on the **west side of the existing Celestial Observatory deck**, facing east toward the armillary. This places it off the approach from Hollow Peak and off the northbound route to the Crown. The cabinet opens sideways within the instrument, so a player can read the chart while standing on the current deck.

Coordinates use metres. `O` is the existing Observatory group origin in `AncientRuins.tsx` at world `(0, getTerrainHeight3D(0, −244), −244)`. Local +X is east and local +Z is south. The local Y offsets below are relative to `O`, except where identified as relative to the cabinet base.

| Item | Locked dimension or transform |
|---|---|
| Cabinet base center | Observatory-local **`(−4.70, +0.19, +1.00)`**. World **`(−4.70, 16.90659, −243.00)`** on the reviewed baseline. Derive Y from the existing group and the visible deck top at `O.y + 0.19`. |
| Orientation | Front normal **`(+1, 0, 0)`**. Width runs along Z and depth along X. The far side of the cabinet faces the western rim. |
| Maximum envelope | **1.90 m wide × 0.90 m deep × 1.20 m high**, including mirrors, tray, trim and shutter. Local footprint **X `[−5.15, −4.25]`, Z `[+0.05, +1.95]`**. The envelope top is `O.y + 1.39`. |
| Collision | One fixed, axis-aligned box for the cabinet. Same footprint as the envelope. Extend it from the existing deck collision top at local Y `+0.12` to local Y `+1.39` so it meets the collision surface. Local center **`(−4.70, +0.755, +1.00)`**, half-extents **`(0.45, 0.635, 0.95)`**. Reuse the deck collider and walkable route. |
| Optical tray | Tray plane **0.98 m above the cabinet base**, with a **1.20 × 0.84 m** usable inset. The design-review optics diagram fits at a uniform **0.14 m per board unit**, centered on board `(u, v) = (−1, 1.5)`. Map board +u to world −Z and +v to world −X so the solved diagonal points northwest. Use the same orientation in the in-world model and panel. |
| Chart opening | Front opening **0.78 m wide × 0.50 m high**, centered at local Z **+0.60**, with sill **0.30 m above the cabinet base**. Recess the chart plane **0.12 m** behind the east face, at local X **−4.37**. The shutter moves **+0.80 m along Z** into the south pocket. Both positions stay inside the cabinet envelope. The chart is fixed inside the cabinet. |
| Interaction reference | Front-face point local **`(−4.25, +0.12, +1.00)`**, world **`(−4.25, 16.83659, −243.00)`**. Measure from the explorer’s ground position. Illustrative standing point local **`(−3.10, +0.12, +1.00)`**, 1.15 m in front of the cabinet. Normal movement brings the explorer into range. |
| Interaction range | **1.65 m inclusive in X/Z**, measured from the front-face point. Require the explorer to be on the east/front side, **local X ≥ −4.25**, with feet within **±0.55 m** of the existing deck collision top. Apply the same check when showing the prompt and when accepting input. |

### Source and clearance check

The deck already has a visible cylinder whose top radius is **9.4 m** and a Rapier cylinder of **9.6 m** radius. The visible top is **0.19 m** above the group origin and the collision top is **0.12 m** above it. Six column colliders sit at **7.8 m** radius with **0.75 m** radius each. The explorer capsule radius is **0.34 m**. The central torus ring, including its tube, fits inside a **1.55 m** radius about the center. The placed basin's model bounds fit inside that horizontal radius. [Observatory geometry](src/game/world/AncientRuins.tsx) · [Terrain and trail](src/game/engine/WorldCoords.ts) · [Explorer capsule](src/game/player/PlayerController.tsx)

Read-only calculations against the source geometry and terrain function gave:

- **3.89 m** minimum planar clearance from a cabinet corner to the top rim.
- **2.37 m** minimum footprint-to-column clearance at column index 3, measured from the collider boundary. This exceeds the explorer’s **0.68 m** capsule diameter.
- **2.70 m** conservative footprint-to-armillary clearance and **4.25 m** minimum footprint-to-centerline distance across the approach from `(16, −238)` and the route toward `(0, −262)`.
- **16.50–16.62 m** terrain elevations in a **0.05 m** sample grid under the footprint. The existing deck collider top is **16.83659 m**, above the sampled ground.
- The cabinet top is **18.10659 m**. The panorama aims at **18.5–18.8 m** and uses camera keyframe heights of **21.5–22.5 m**. These heights place the cabinet below the authored camera-to-target line. Check the rendered framing on the normal and reduced-motion panorama before acceptance. [Panorama keyframes](src/game/cinematics/cinematicData.ts)

These checks establish the proposed clearances in the source geometry. A run around the placed model, the actual camera corridor and touch prompt access remain acceptance checks.

### Interaction priority

Use **Inspect survey instrument** as the dedicated action and **Survey panorama** as the existing visit action. At close range, an eligible E key or touch interact activates the instrument. Keep **Survey panorama** available as a separate button where the Observatory viewpoint is selected. Outside close range, leave the existing panorama and Crown prompts in place. A blocked station shows **Survey instrument sealed** with the message **Return after the Whispering Aqueduct.** Keep the existing map marker and forest interaction and modal logic. No new terrace, scene, mission route, map marker or viewpoint geometry is needed. [Forest interaction and viewpoint definitions](src/game/world/ForestWorld3D.tsx)

## 2. Final survey chart and Journal copy

**Expedition title** — The Silent Meridian  
**Chart title** — The Silent Meridian Survey Chart  
**Journal section** — Discoveries  
**Location label** — Cloudspire Ridge · Celestial Observatory  
**Discovery ID** — `codex_silent_meridian_chart`

### In-cabinet inscription

> **THE SILENT MERIDIAN**  
> FIXED NORTH · OBSERVATORY DATUM  
> SEASON RING · SKYFALL GAUGE  
> FIXED RING · SURVEY BEARING 315°  
> DESTINATION · UNMARKED

Etch the same three-notch mark beside the two lines. End the seasonal line at a labeled Skyfall Gauge symbol. Draw the fixed-ring line northwest from the Observatory and leave its endpoint empty. The gauge here is a fictional label on the chart and uses the existing Skyfall landmark for context. The outgoing board direction of −X/−Z corresponds to **315° clockwise from fixed north**. Keep that bearing in the revealed chart and recorded discovery.

**Chart image text alternative**

> Two lines carry the same three-notch mark. The seasonal line ends at the Skyfall Gauge. The survey line runs northwest from the Observatory at 315 degrees and has no marked endpoint.

### Journal discovery fields

| Field | Final content |
|---|---|
| Title | The Silent Meridian Survey Chart |
| Location | Cloudspire Ridge · Celestial Observatory |
| Description | The chart shows the same three-notch mark on two lines. The seasonal sight ends at the Skyfall Gauge. The survey line leaves the Observatory at 315° from fixed north, and its endpoint is blank. |
| Historical significance | The fixed north reference distinguishes the survey from the seasonal sight. The northwest bearing may lead to another survey station. Its destination remains unknown. |
| Category and metadata | `discovery` in Discoveries. Use `chapter_3` as catalog metadata only. |
| Record action | **Record survey chart** |
| Confirmation | **Survey chart recorded in the Journal.** |
| Revisit action | **Read survey chart** |

The chart resolves the apparent contradiction by showing that one record uses the seasonal ring and the other uses fixed north. The player can identify the reference and bearing. A destination remains an inference for later story content. The Silent Reservoir remains the lead from the Whispering Aqueduct. [Observatory Codex and Aqueduct memory](src/game/story/storyData.ts) · [Journal rendering](src/components/quest/QuestJournal.tsx)

## 3. Progression and persistence invariants

- **Optional after the Aqueduct.** Offer the station when Chapter 2 is complete and Chapter 3 is available or further along. Checking or replaying the Observatory panorama remains available independently. Preserve already discovered Observatory entries on returning saves.
- **One discovery.** A solved optical path opens the cabinet. It does not write a Journal entry. The deliberate record action unlocks only `codex_silent_meridian_chart`, idempotently. Reopening the chart displays the recorded discovery with no extra XP, relic, mission completion or reward. Keep the original Observatory Codex entry separate.
- **Chapter-neutral interaction.** Both existing Observatory discovery call sites need a neutral unlock path in the implementation. The current `ancient_site_discovered` reducer branch can reset the story pointer to Chapter 1. Approaching, inspecting, opening or recording the chart must leave `currentChapterId`, chapter states, active quest and unlocked locations unchanged. Compare Silent Reservoir eligibility with a control save that skips the expedition. [Story reducer](src/game/story/storyManager.ts)
- **Existing save contract.** Retain the `tideline_forest_save_v2` key and v4 compatibility. The optional `silentMeridian` payload stores two validated integer detents (0–7). The existing saved Codex ID is the single recorded-state flag. Before recording, derive the shutter from the loaded alignment. After recording, keep the chart readable even when detents are absent or invalid. Use the existing save payload and unload flush, with no new world position, chapter pointer or screen field. [Save manager](src/game/save/saveManager.ts) · [App save orchestration](src/App.tsx)

## 4. Implementation acceptance checks

1. Walk from Hollow Peak through the terrace to the Crown and back. Circle the instrument and existing columns, then replay the panorama to check the camera path. Confirm the cabinet and shutter stay within the envelope in both states.
2. Approach at **1.64 m**, **1.65 m**, and **1.66 m** on the front side. Test the rear side and a point vertically separated from the terrace. Verify E, onscreen and touch actions share the same checks and cannot open two overlays together. The panorama remains playable before and after recording.
3. Open the chart via the valid optical path. Check the inscription, endpoint, Journal copy, and text alternative against the locked text. Before recording, confirm Discoveries contains no new chart. Record, try recording again, and verify exactly one chart entry.
4. Use fresh and returning fixtures, including v1–v4 saves, an already discovered Observatory, partial alignment, solved and unrecorded alignment, and immediate reload after recording. Verify unchanged chapter and quest state, identical Silent Reservoir access, correct cabinet state, and intact Aqueduct data.

**This design lock adds specifications only.** Existing source, world geometry and save files were left intact.
