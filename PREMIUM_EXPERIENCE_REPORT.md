# Premium experience report

Branch `design/premium-experience`, from the overnight checkpoint `ae2d0d8`. This is development only:
not merged, not deployed and not release-ready. Companion documents:

* PREMIUM_VISUAL_DIRECTION.md (identity)
* PREMIUM_EXPERIENCE_TRACKER.md (audit, backlog, phase log)
* VISUAL_COMPARISON_REPORT.md (before and after)
* AI_ASSISTANCE_ARCHITECTURE.md (field notes)
* ASSET_ATTRIBUTIONS.md §9 (provenance)

## 1. Summary

The pass rebuilt the field HUD and gave the interface one identity: an illustrated expedition journal,
with ivory paper and ink for the Journal and charcoal and bronze instruments in the field. It added an
offline, rule-based **Field notes** helper to the Journal, and a **Minimal HUD** device preference.

It changes presentation only:
* no save-schema, quest, puzzle, reward or canon change;
* no new dialogue, measurements, dates, translations or real-world placement;
* no AI-generated or external asset.

Three independent read-only review agents covered reviews A–G, and their verified findings were fixed.
On the final build the full regression passed except for two cases that also fail intermittently on the pre-premium build (§5).

## 2. What changed

| Area | Change | Commit |
|---|---|---|
| Audit | 14 findings (A1–A14) from 90 captures at six sizes; prioritized backlog | `163935f` |
| Direction and tokens | PREMIUM_VISUAL_DIRECTION.md; semantic primitives and roles, type, 44 px control height, motion tokens zeroed under reduced motion; high contrast extended to HUD and sheet roles | `2127b5d` |
| Field HUD | Original line icons; one stats location; nearest-site compass from mapped coordinates; Field kit disclosure; plain prompt copy; grouped key hints kept clear of Pause; no emoji in field or temple HUDs | `2b9d01a` |
| Minimal HUD | Device preference (Settings → Field display), never in the save | `2b9d01a` |
| Pause sheet | Charcoal sheet; primary marked by a bar, not a fill | `2b9d01a` |
| Journal | Index catalogue numbers on the title line; evidence rows without stacked metadata | `0557232` |
| Field notes | Offline, deterministic, read-only, spoiler-safe helper; new Node and browser suites | `b08daa1` |
| Provenance and architecture | No AI generation used; architecture and conditions for any future model provider | `35705f7` |
| Home, puzzle copy | Lighter focus rule; completion badge without ornaments | `a5e4c8a` |
| Review fixes | Fixes for reviews A–G, plus iteration 3 and 4 screenshot fixes (§4) | `8481d25` |
| Performance | 105 lines of CSS for retired HUD elements removed; startup re-measured | `6be56b5` |

The accessible names and titles that the suites rely on are unchanged: `Journal [J]`,
`Open Forest Expedition Map [M]`, `Toggle Virtual Touch Controls`, `Switch to 3D Forest`, `Act [E]` and
`Investigate Ruin`. One rename was caught by the reliable-launch suite and reverted to "Investigate ruin".

## 3. Screenshot iterations (Phase 14)

| Iteration | Sizes | Found and fixed |
|---|---|---|
| 1 | 1280×720, 390×844 | The duplicate stats card, radar and emoji removed. Hints overlapped Pause |
| 2 | 1280×720, 390×844 | Key pairs split across lines; index catalogue misaligned; evidence metadata stacked |
| 3 | all six sizes | At 601–1100 px the compass stretched into a full-width strip with the distance stranded mid-strip |
| 4 | 1280×720, 390×844 (Field kit, Minimal HUD) | In Minimal HUD the prompt slid under Pause; on phones the kit lost its words |

## 4. Independent reviews (Phase 13)

Three general-purpose agents ran read-only against `ae2d0d8..HEAD`. The results below are summarised from
their reports; nothing is added.

| Review | High | Medium | Fixed in `8481d25` / `6be56b5` | Left open |
|---|---|---|---|---|
| A Creative, B UX | 0 | 3 | Field notes lost its history on inspection; instrument labels on phones and desktop; Minimal HUD copy and the hidden prompt key; Pause focus weight; weather and mute state copy; "Graphics" vs "Settings" | Primitive tokens used directly in a few component rules; ▲/▼ glyphs on the details toggle; three paper families (Journal ledger, sheet ivory, older paper) |
| C Accessibility, D Frontend | 0 | 4 | Kit label specificity; muted HUD text contrast over pale scenery (HUD opacity raised to 0.86); focus loss after asking; history wiped by citations; needle spinning the long way; forced-colours toggle state; an older high-contrast prompt bug; dead CSS | Bracketed keys in accessible names (a test contract; `aria-keyshortcuts` is also set); hard-coded ids with one instance each |
| E Systems, F Performance, G AI safety | 0 | 0 | Test gaps (active mission, verified state); keyword misroutes | `body:has()` rules (three, same subject); Field notes not lazy-loaded (about 15 KB of source) |

Review E confirmed the following:
* no save, quest, story, catalogue, discovery or investigation logic changed;
* `SAVE_KEY` and `SAVE_VERSION 6` are unchanged;
* `minimalHud` loads as `false` from every malformed or older stored value it tried.

Review G ran an adversarial probe of 927,360 questions and broke no guarantee.

## 5. Verification

**Static checks.** Both TypeScript configurations, lint, the production build and
`git diff --check ae2d0d8..HEAD` pass.

**Node suites.** All 17 pass (the overnight 16 plus `test-field-assistant.mjs`).

**Browser suites.** These ran sequentially on the final build. Silent Meridian runs against the dev server
because it patches modules. The v4 and v5 baseline previews served the cross-version cases.

| Result | Suites |
|---|---|
| Pass, first run (21) | accessibility, aqueduct, atlas-materials, campaign-continuity, discovery, discovery-3d, expedition, expedition-3d, explorer, **field-notes (new)**, forbidden-threshold, investigation, investigation-entry-points, investigation-qualification, multitab-save-integrity, overlay-escape, reliable-launch, renderer-continuity, responsive, save-handoff-recovery, silent-meridian (dev server) |
| Failed in the full run (2) | atlas-integration and last-sanctuary. Both fail in cases the overnight report already listed as intermittent |

Each of the two failing cases was rerun five times on this build and five times on the pre-premium build
`ae2d0d8`, which was exported to the scratchpad and served the same way:

| Case | This build | `ae2d0d8` | Failure point (identical on both) |
|---|---|---|---|
| atlas-integration, "failed migration export … with v4 owner" | 4 of 5 failed | 3 of 5 failed | line 88: the "Export original save" download after "Retry loading save" while a real v4 tab is open (the writer-lock hand-off diagnosed in FULL_EXPEDITION_ACCEPTANCE_REPORT.md) |
| last-sanctuary `world` (Sanctuary interior 2D↔3D switch) | 2 of 5 failed | 1 of 5 failed | the position-or-snapshot check after switching: the 3D body settles up to 0.27 units against a 0.25 limit, or the snapshot differs |

Both failures are pre-existing intermittents, not regressions from this pass. The rate differences are
within five-run noise. This pass changed neither the save layer nor the Sanctuary interior. Every other
Last Sanctuary case passed, including the real-v4 cross-version cases.

**Startup.** Median of 5 cold loads on the local preview:

| Condition | Home visible | Scripts | Heap |
|---|---|---|---|
| Overnight baseline, unthrottled | 823 ms | 0.62 MB | 5.3 MB |
| Final, unthrottled | 820 ms | 0.63 MB | 4.9 MB |
| Final, 10 Mbps / 40 ms | 857 ms (baseline 861 ms) | 0.63 MB | 5.1 MB |

**Invariants.** The suites above check each of these:
* save v6 and key `tideline_forest_save_v2`, with an exclusive writer;
* 58 catalogue numbers and the discovery IDs;
* 2,550 XP, Level 9, five relics, five Gallery records and the Crossing Record;
* living_water, the sealed central return and the unresolved 315° bearing.

None changed.

## 6. Not done, and why

* **Phase 10, 3D polish: not attempted.** The brief allowed only low-risk polish without collision or
  mission-coordinate changes. Material or lighting work cannot be judged on SwiftShader, and real GPU
  qualification is hardware-dependent and stays open. Changing scenes without being able to judge them
  would trade verified behaviour for unverified looks.
* **Atlas basin sheet:** still the legacy schematic. A redraw needs an owner design decision.
* **AI generation:** none used. The hosted generators available in the session need accounts and paid
  credits, and would have meant uploading project material (ASSET_ATTRIBUTIONS.md §9).
* **Model-backed assistant:** not built. AI_ASSISTANCE_ARCHITECTURE.md §5 sets the conditions.
* **Open from before:**
  * GPU hardware, Safari/Firefox, screen readers and physical devices;
  * the production explorer asset, which is still asset-dependent;
  * 3D asset weight;
  * an uninterrupted fresh playthrough;
  * the intermittent cases already recorded overnight.

## 7. Recommended next steps

1. **Owner review on a real device and GPU:** the HUD at phone size, Minimal HUD and Field notes copy.
2. ~~Unify the Journal paper with the sheet tokens~~ — done after the program: all paper surfaces use `--atlas-sheet-*` (review A4).
3. **Decide the basin sheet redraw**, then quiet the Atlas close control with it.
4. **Optional:** lazy-load Field notes; replace the ▲/▼ details glyphs with a drawn chevron.
