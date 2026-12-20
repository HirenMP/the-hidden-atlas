# Premium experience tracker

Branch `design/premium-experience`, created from the overnight checkpoint `ae2d0d8`
(`development/overnight-expedition-polish`, pushed and verified). Resume from this file after any
interruption. Development only: no merge, no deployment.

## Ground rules carried in

* Save v6, key `tideline_forest_save_v2`, exclusive writer. No save-schema change. Device preferences go
  in the existing preferences blob.
* Canon is fixed:
  * 58 catalogue references, discovery IDs, and the five Gallery records plus the Crossing Record;
  * living_water, 2,550 XP, Level 9, five relics;
  * the sealed central return and the unresolved 315° bearing.
* Presentation only:
  * no change to puzzle solutions, rewards or progression;
  * no new dialogue, translations, measurements, materials, dates or real-world placement.
* Owner decision D-004 (grounded cinematic realism) still governs scenes. The premium "illustrated
  expedition journal" identity applies to the **interface layer**: ivory paper, ink and instruments, never
  yellow parchment or ornament. See PREMIUM_VISUAL_DIRECTION.md.
* No package installs (master plan §15.4). No paid services, sign-ups or uploads. No asset that is not
  original or licence-verified.
* Accessible names and `title`s that the suites rely on are a contract. Keep them:
  * `Open Explorer Field Journal [J]`, `Open Forest Expedition Map [M]`,
    `Graphics Quality, Brightness & Settings [G]`, `Toggle Virtual Touch Controls`;
  * `Switch to 3D Forest` / `Retry 3D`, `Pause expedition`, the Home item names, and the dialog names.

## Phase 0 audit (before captures)

Captured with `scripts/capture-ui.mjs` at 1920×1080, 1280×720, 1024×768, 768×1024, 390×844 and 320×568.
There are 15 surfaces: ten on a fresh profile and five late-campaign ones (completed fixture). The 90
captures are kept in the session scratchpad, not committed; representative ones are committed with the
comparison report.

| # | Surface | Finding | Severity |
|---|---|---|---|
| A1 | Field HUD (2D and 3D) | Rank, XP and Aquifers appear twice: in the left panel and in a duplicate top-centre card | High |
| A2 | Field HUD | Emoji used as icons (🌲 💧 ⛅ 🌿 🎮 📖 ⌨ 🗺️ ✨); the design system forbids them | High |
| A3 | Field HUD | Region name in neon green, a cyan compass arrow, a sci-fi "sonar" radar, and "ENERGY SIGNATURE RESONATING" copy | High |
| A4 | Field HUD, 390 px | Eight buttons fill the top third of the screen; key hints wrap under the Pause button | High |
| A5 | Field HUD, 1280 px | The floating Pause button covers the Shift/Sprint hint | Medium |
| A6 | Field HUD | Nothing is contextual: every panel shows at all times; no minimal-HUD option | Medium |
| A7 | Pause sheet | Resume is a bright amber block; the design system marks a primary with a bar, not a fill | Medium |
| A8 | Home, 720 px tall | The survey caption is clipped at the bottom edge; the focused row has a heavy yellow box | Low |
| A9 | Journal index | Catalogue numbers sit on a separate line above their titles; large empty gaps; the sidebar reads as a flat list | Medium |
| A10 | Evidence workbench | Record metadata wraps into three cramped mono lines beside the "+ On table" button | Medium |
| A11 | Discovery notice | It overlaps the HUD stat card at the top centre (seen in the overnight fresh run) | Medium |
| A12 | Atlas basin | The sheet is the legacy four-quadrant schematic (known; redraw needs a design decision). The floating "Close map" competes with the sheet | Low |
| A13 | Temples (3D) | Emoji in the temple HUD buttons (📖 Journal, 🌲 Surface) | Medium |
| A14 | Settings | Clear and honest already. Only needs grouping and the new HUD preference | Low |

## Prioritized backlog

| Priority | Item | Phase | Status |
|---|---|---|---|
| P1 | Field HUD rebuild: one stats location, line icons, quiet field-instrument styling, contextual details, no overlap with Pause | 5 | done `2b9d01a`, `8481d25` |
| P1 | Minimal-HUD preference (device setting) | 5 / 16 | done `2b9d01a`; Pause clearance fixed `8481d25` |
| P1 | Semantic token layer (paper, ink, slate, bronze, stone, forest, mineral, amber, earth; type, space, motion) | 2 | done `2127b5d` |
| P1 | Offline expedition assistant (deterministic, spoiler-safe, read-only) | 12 | done `b08daa1`, `8481d25` |
| P2 | Pause sheet: primary by ember bar; consistent sheet styling | 3 / 15 | done `2b9d01a`; focus rule `8481d25` |
| P2 | Journal index and Evidence list layout (catalogue column, metadata line) | 6 | done `0557232` |
| P2 | Discovery notice placement clear of the HUD | 7 | resolved by removing the duplicate centre stats card (`2b9d01a`); discovery suites pass |
| P2 | Temple HUD emoji to line icons | 5 | done `2b9d01a` (emoji removed; temple HUD keeps its words) |
| P3 | Home caption clipping and focus ring weight | 3 | focus ring done `a5e4c8a`; the caption was not clipped on the current build at 1280×720 |
| P3 | Atlas: quieter close control; keyboard pan and zoom parity check | 4 | not changed: the Atlas suites already cover keyboard, pointer and touch; the close control depends on the held sheet redraw |
| P3 | Microinteractions (press, focus, sheet open) honouring reduced motion | 15 | done: press offset on sheet and HUD buttons, field-notes entry reveal, all zeroed under reduced motion |
| P3 | Settings grouping | 16 | done: new "Field display" group; other settings already grouped and working |
| Hold | Basin sheet redraw; production key art; asset compression | — | needs a decision or approval |

## Phase log

| Phase | Status | Commit |
|---|---|---|
| 0 Checkpoint and audit | done | `163935f` |
| 1 Creative direction, 2 Tokens | done | `2127b5d` |
| 3 Home | focus rule; working flows unchanged | `a5e4c8a` |
| 4 Atlas | no change (see backlog) | — |
| 5 Field HUD | done | `2b9d01a` |
| 6 Journal and Evidence presentation | done | `0557232` |
| 7 Discovery presentation | no code change needed; verified by discovery suites | — |
| 8 Puzzle presentation | completion copy only; no logic change | `a5e4c8a` |
| 9 Cinematics and transitions | no change: the overnight lazy-scene fallback already prevents blank screens; no new dialogue | — |
| 10 3D polish | not attempted (see PREMIUM_EXPERIENCE_REPORT.md §6) | — |
| 11 AI asset tooling audit | done: no generation used | `35705f7` |
| 12 Offline assistant | done | `b08daa1`, `35705f7` |
| 13 Independent reviews A–G | done: three read-only review agents; fixes applied | `8481d25` |
| 14 Screenshot iterations | three iterations plus a fourth on HUD states | `8481d25` |
| 15 Microinteractions | done within phases 5, 12 and 13 | — |
| 16 Settings grouping | done | `2b9d01a` |
| 17 Performance guardrails | done: startup unchanged; dead CSS removed | `6be56b5` |
| 18 Full regression | 17/17 Node, 21/23 browser; the 2 are pre-existing intermittents, compared against `ae2d0d8` (report §5) | — |
| 19 Documents and publication | reports, comparison images, status; pushed `design/premium-experience` only | final commit |
