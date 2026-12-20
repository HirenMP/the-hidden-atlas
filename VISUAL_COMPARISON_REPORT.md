# Visual comparison report: premium pass

Branch `design/premium-experience`, against the overnight checkpoint `ae2d0d8`. All images come from
headless Chromium (2D renderer, SwiftShader) on the local preview build, captured with
`scripts/capture-ui.mjs`, a late-campaign fixture (the `completed` save in
`test-investigation-fixtures.mjs`) and a fresh profile. They show layout and styling. They are not
colour-calibrated and say nothing about GPU rendering.

The committed set is `qa-artifacts/premium-experience/`, with `before-*` from `ae2d0d8` and `after-*` from
the final build. All iterations at six sizes (1920×1080, 1280×720, 1024×768, 768×1024, 390×844 and
320×568) were reviewed in the session and are not committed.

## 1. Field HUD

| | Before | After |
|---|---|---|
| Desktop 1280×720 | `before-late-play-1280x720.jpg` | `after-late-play-1280x720.jpg` |
| Phone 390×844 | `before-late-play-390x844.jpg` | `after-late-play-390x844.jpg` |

**Before:**
* Rank, XP and Aquifers appeared twice: in the left panel and again in a centre card.
* The region title was neon green, with a cyan compass arrow, a rotating "sonar" radar and "ENERGY
  SIGNATURE RESONATING" copy.
* Emoji served as icons.
* At 390 px, eight buttons filled the top third and the key hints wrapped under Pause.

**After:**
* One charcoal instrument panel: the region in engraved caps, vitality and stamina as thin rules, and the
  record line in the expandable details.
* A compass line naming the nearest recorded site and its distance, with a bearing needle from mapped
  coordinates only.
* One row of instrument buttons, each with words and key, plus a Field kit for weather, sound and key hints.
* Key hints grouped so a key never wraps away from its meaning, and kept above Pause.
* Prompt copy in plain words ("Within reach", "Investigate ruin [E]").

## 2. Field kit and Minimal HUD (new states)

| State | Image |
|---|---|
| Field kit open, desktop | `after-hud-kit-1280x720.jpg` |
| Field kit open, phone | `after-hud-kit-390x844.jpg` |
| Minimal HUD, desktop | `after-hud-minimal-1280x720.jpg` |
| Minimal HUD, phone | `after-hud-minimal-390x844.jpg` |

Iteration 4 found that, in Minimal HUD, the prompt slid under Pause at both sizes, and that the kit lost
its words on phones. Both were fixed before these captures were taken.

## 3. Pause sheet

`before-pause-1280x720.jpg` → `after-pause-1280x720.jpg`.
* Before, Resume was a bright amber block.
* After, the sheet is charcoal with a bronze top rule. The primary action is marked by a left bar, not a
  fill. Focus is a 2 px bronze rule, which high contrast raises to 3 px.

## 4. Journal

| | Before | After |
|---|---|---|
| Index, desktop | `before-late-journal-1280x720.jpg` | `after-late-journal-1280x720.jpg` |
| Evidence workbench, phone | `before-late-evidence-390x844.jpg` | `after-late-evidence-390x844.jpg` |
| Field notes (new), desktop | — | `after-fieldnotes-1280x720.jpg` |
| Field notes (new), phone | — | `after-fieldnotes-390x844.jpg` |

**Index:** catalogue numbers now sit on their title line instead of floating above it.

**Evidence:** the catalogue and kind line spans the row, so it no longer wraps into three cramped mono
lines beside "On table". Rows are about 13 px taller, so one fewer record fits on a phone screen.

**Field notes:** a notebook page labelled "Offline field notes · rules, not AI".

## 5. Home

`before-home-1280x720.jpg` → `after-home-1280x720.jpg`. The working flows are unchanged. The focused
entry shows a fine bronze rule and its left mark instead of a heavy amber box.

## 6. Unchanged by design

* The Atlas basin sheet is still the legacy four-quadrant schematic. Redrawing it needs a design decision
  (CANONICAL_CARTOGRAPHY_REPORT.md).
* Scenes, 3D materials and lighting are untouched (PREMIUM_EXPERIENCE_REPORT.md §6).
* Dossier, briefing and Settings layouts changed only where noted. Settings gained the "Field display"
  group.
