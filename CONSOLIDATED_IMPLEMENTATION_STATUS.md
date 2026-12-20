# The Hidden Atlas · Implementation status

Forest Basin integration and character foundation · Development only

PROJECT_MASTER_PLAN.md governs scope. Phase numbers below belong to that plan. The creative team’s seven presentation phases are a separate sequence. The working implementation includes Chapter 6 and save version 6 (version 5 plus optional investigation notes), which were absent from the creative handover.

| Plan area | Current status | Evidence and remaining work |
|---|---|---|
| Phase 0 · §§1–2, 15–16 | Aligned locally | Project identity, decision log, design system and creative handover brought together with campaign reports. Historical TIDELINE references, storage keys and IDs remain for compatibility. No publication approval. |
| Phase 1 · §§11–12, 17 | Partial | Repository and cross-version reviews, Node regressions and Chromium checks. Browser diversity, real devices, sustained performance, licensing and uninterrupted campaign qualification remain open. |
| Phase 2 · §§2–4 | Partial | Forest Basin canon and ending implemented. Fiction distinguished from geographic reference. The optional 315° bearing is unresolved. World bible, cultural review and source verification for expansion remain future work. |
| Phase 3 · §§5–8 | Integrated | Adventure Home, global sheet, regional survey, location dossiers, briefings, HUD, field map, physical puzzles, Explorer Profile, Settings, Journal, Evidence, discovery and cinematic presentation. Home follows save acquisition and mandatory ending recovery. Single-slot replacement and shared gameplay pause are implemented. See EXPEDITION_LIFECYCLE_REPORT.md for qualification limits. |
| §3.2 · Navigation | Tested in part | Home, Atlas, survey, briefing and back navigation in Chromium. Locations 4–6 remain listed without invented cartographic pins. Region and continent sheets do not create missions. The 2D HUD names regions from the canonical six-region registry through the shared 2D↔3D conversion (`test-cartography.mjs`); the basin survey sheet is still the legacy four-quadrant schematic (see CANONICAL_CARTOGRAPHY_REPORT.md). Escape steps back through atlas levels. |
| §4.4 · Investigation | Implemented, tested in part | Interactive Evidence board. Workbench compares up to six recorded records, proposes connections and records hypotheses. Five lines of inquiry are grounded in Chapters 4–6 and the Observatory, with the 315° bearing verifiable only as unresolved. The case file keeps canon, verified and player tiers apart. Notes persist in validated save v6, and the save status reflects confirmed storage. 58 catalogue numbers unchanged; only recorded records feed every view. Qualified in Node and Chromium: 2D desktop and 390 px touch, plus the 3D forest, both temples and the Sanctuary interior under SwiftShader. Screen-reader, real high-contrast, Safari/Firefox and physical-touch checks are open. See INVESTIGATION_QUALIFICATION_REPORT.md. |
| §§5.2, 8.8 · Discovery presentation | Implemented, tested in part | Five presentation classes over the 58 catalogued records, seven major discoveries, non-modal notice when a record enters the Journal, and a five-step inspection page (Observation → Inspection → Interpretation → Journal record → Further investigation) in the Journal. Every statement is verbatim canon in labelled reasoning tiers. Locked records stay concealed. No save, reward or campaign change. Escape precedence and two relic-memory defects fixed. Chromium 2D desktop and 390 px touch, and the 3D forest, both temples and Sanctuary interior under SwiftShader. See DISCOVERY_IMPLEMENTATION_REPORT.md. |
| §§6–7 · Mechanics and progression | Tested in part | Physical controls with keyboard and touch. Shared puzzle and reward logic, three-outlet simultaneous validation, sealed return and ending replay. Further puzzle families, expanded discovery detail and richer post-release room feedback remain open. |
| Phase 4 · §§10–12 | Integrated with limits | Exclusive v6 writer, v1–5 migration, conflict recovery and separate export of failed migration input. Forest material, atmosphere, terrain and temple updates integrated. Original procedural proxy supports partial live 3D tests. Production explorer asset and full route verification remain blocked. No real GPU timings. |
| §10 · Access and performance | Partial | Native dialog focus, keyboard, small touch viewport, reduced motion and WebGL fallback checks. A persistent high-contrast preference (device setting, not in the save) and 44 px coarse-pointer HUD targets are implemented and tested (ACCESSIBILITY_AND_USABILITY_REPORT.md). The 3D engine loads on demand; the launch bundle fell from 4.64 MB to 0.58 MB (PERFORMANCE_OPTIMIZATION_REPORT.md). Physical touch, screen reader, Safari/Firefox, power lifecycle, GPU budgets and 3D asset weight (about 57 MB per 3D entry) outstanding. |
| §12 · Durability | Tested with residual exposure | Confirmed v5 protection against GitHub v4. The real v5 and v4 readers refuse v6 without writing (Node, real source trees). Previously distributed writers can destroy still-v4 progress. Recovery copies are memory-only. Backup, downgrade, abrupt termination and mixed-version rollout exercises remain. |
| Phase 5 · First expedition | Playable in tested segments | Chapters 1–6 covered in 2D segments, fixtures and reloads. End state living_water, level 9, 2,550 XP, five preserved relics and five Gallery records. Seeded Gallery 3D route and interior switching tested with proxy. A fresh profile driven through the real UI reached the start of the Chapter 4 field route (1,550 XP, Level 6, three relics; FULL_EXPEDITION_ACCEPTANCE_REPORT.md). Full uninterrupted journey, final character and exhaustive switch matrix unverified. |
| Phase 6 · §§3, 13–14 | Not started here | No new continent campaign. Reusable production tooling, research, discovery content schema, provenance and editorial gates remain. |
| Phase 7 · §9 | Deferred | No co-op prototype or multiplayer progress semantics. Exclusive tabs protect a single-player save. |
| Phase 8 · §§17–18 | Blocked | Rights clearance, complete compatibility and accessibility matrix, GPU performance, backup/rollback plan and owner authorization required. No public deployment, asset redistribution or commercial approval. |

See CODEX_CREATIVE_INTEGRATION_REPORT.md for exact Git inputs, validation, failures and historical recommendations. Earlier review reports describe their own snapshots.

## Character and live 3D foundation

- **Implemented** — Development mannequin, bounded shared loads, skin and animation checks, equipment scale guard, resource cleanup and rolling telemetry corrections. No save schema changes.
- **Passed** — Eleven existing Node suites, synthetic character and telemetry regressions, TypeScript, lint and build. Seeded Chromium Aqueduct, Gallery traversal and switches through solved Basin, flat Basin, ending recovery and multi-tab ownership passed on completed runs. All five presets exercised across six seeded regions with reduced drawing. See the live report for earlier failed attempts.
- **Partial** — Renderer transitions and graphics fallback. Threshold, Sanctuary, survey and launch checks encountered timeouts. See LIVE_3D_FOUNDATION_REPORT.md for individual attempts and retries.
- **Blocked** — Production explorer selection and redistribution. See CHARACTER_ASSET_QUALIFICATION_REPORT.md. Other art clearance remains unresolved.
- **Unverified** — Radeon 740M performance, production rig animation and sustained resource use. Follow HARDWARE_QUALIFICATION_GUIDE.md before making hardware claims.

## Expedition lifecycle checkpoint

Implemented owner-first Adventure Home, single-slot guarded replacement, shared gameplay pause, retained boards and resume navigation. The v5 key and recovery gate remain unchanged. Local Node, TypeScript, lint, build, desktop and touch Chromium checks passed, including a full-drawing SwiftShader Aqueduct pause probe. Multi-tab replay passed on retry. See EXPEDITION_LIFECYCLE_REPORT.md for evidence, limitations and captures. Full hardware, accessibility, continuous campaign and production asset qualification remain open.

## Investigation checkpoint

- **Implemented.**
  - The Evidence tab is now Workbench, Lines of inquiry and Case file, with session-only comparison pins.
  - Player connections and hypotheses can be edited and are kept apart from canon.
  - Five verbatim-grounded deductions.
  - Three new text-stated canon links.
  - Save v6 adds the optional `investigation` field, written immediately by an amend-only session write.
  - No XP, relic, quest, story or ending effect.
- **Passed.**
  - Fourteen Node suites, including the new `test-investigation.mjs` and the v6 sections of `test-save-compatibility.mjs` against the real v4 and v5 readers.
  - TypeScript (app and node), lint and build.
  - `test-investigation-browser.mjs` (12 scenarios, including a real v5 build sharing the origin), plus the existing Journal and save browser suites listed in the report.
- **Open.**
  - Screen reader, forced colours in a real high-contrast mode, Safari and Firefox, physical touch.

See INVESTIGATION_IMPLEMENTATION_REPORT.md.

## Investigation qualification

Development milestone; not release-ready. See INVESTIGATION_QUALIFICATION_REPORT.md.

- **Fixed in the board.**
  - D1: save status now follows confirmed storage, not the last click.
  - D2: two edits in one task no longer lose one.
  - D3: a same-task pagehide flush no longer writes stale notes.
  - D4: focus no longer drops to the document. In the 3D forest that had let Escape open Pause over the Journal.
  - Accessibility: separators no longer carry `aria-label` on generic elements; the table toggle keeps a constant name; character counts are linked to their fields; targets are 44 px.
- **Fixed in pre-existing failures** (confirmed on `81cb34d`).
  - A locked final quest was written into saves, which broke Silent Meridian's plot-integrity check. This was a product defect introduced in `e873e68`.
  - Stale selectors after the creative redesign in the Silent Meridian and responsive suites.
  - The Last Sanctuary cross-version helper did not recognise a waiting tab.
  - The Aqueduct 3D test still expected v5 bytes after load. The migration to v6 now has to be exact.
- **Passed.**
  - TypeScript (app and node), lint, build and `git diff --check`.
  - 14 Node suites, including real v4 and v5 readers.
  - New qualification (9 scenarios) and 3D entry-point (4) suites; Investigation (12, with a real v5 build).
  - Silent Meridian (6), responsive, and Last Sanctuary cross-version with a real v4 build.
  - The save and Journal browser suites listed in the report.
  - SwiftShader only: no GPU claim.
- **Open.**
  - Screen readers, real high contrast, Safari/Firefox and physical devices.
  - Live-tab ownership loss (covered in Node only).
  - The game's Escape handler while focus is outside a modal (fixed on `design/discovery-experience`; see below).
  - One intermittent multi-tab timeout: it passed on two later runs, and the cause is unexplained.
  - The explorer preset suite and the remaining 3D Sanctuary cases were not run.

## Discovery experience

Development milestone on `design/discovery-experience`; not release-ready. See DISCOVERY_EXPERIENCE_DESIGN.md and DISCOVERY_IMPLEMENTATION_REPORT.md.

- **Implemented.**
  - A derived discovery model (`src/game/discovery/discovery.ts`): five classes, seven majors and reasoning tiers. Every statement is an exact substring of canon.
  - A non-modal discovery notice for records entered during play. Routine notices clear after 8 s of game time; major ones stay until the player chooses.
  - A record inspection page in the Journal, with an Inspect action on every card and a Latest entries list on the Index.
  - Inspect from a notice suspends play like Pause. J or Escape returns to play.
  - Save stays v6 with no new field. Inspection grants nothing.
- **Fixed.**
  - Escape with focus outside an open modal dialog no longer opens Pause over it.
  - The Prism's relic-memory cinematic showed the Talisman's memory card.
  - The Prism's memory was missing from its Journal record.
- **Passed.**
  - TypeScript (app and node), lint, build and `git diff --check`.
  - 14 Node suites plus `test-discovery.mjs`; save compatibility against the real v4 and v5 readers.
  - The new discovery browser suites: 2D 8/8 and 3D 4/4 (SwiftShader).
  - Investigation 12/12 with a real v5 build; qualification 9/9; entry points 4/4.
  - Multi-tab 9/9, save handoff 8/8, Silent Meridian 6/6, responsive 13/13, expedition, and atlas integration.
- **Open.**
  - Screen readers, real high contrast, Safari/Firefox and physical devices.
  - GPU hardware (SwiftShader only).
  - The intermittent multi-tab replay timeout, downgrade restrictions and hardware qualification remain as documented.
  - Five Last Sanctuary browser cases (basin, gallery, gallery3d, world, faults) failed identically on the base commit `fc67162`. Fixed on `development/overnight-expedition-polish`; see below.

## Overnight expedition polish

Development branch `development/overnight-expedition-polish`, from `4dbb9e4`. Not merged; not release-ready. See OVERNIGHT_DEVELOPMENT_REPORT.md.

- **Fixed.**
  - The five failing Last Sanctuary cases. Two were test defects: a first-write race and stale expectations after recovery. A product race between the E key and the station state in the Sanctuary interior is fixed with a synchronous ref.
  - Relic-memory replay can no longer grant progress or reopen a relic dialog. Outside its temple, the Forest Journal explains where the memory replays instead of offering it.
  - Escape now steps back through the atlas levels and never pauses over an open dialog.
  - The 2D HUD named regions from a legacy four-quadrant table. It now uses the canonical six.
- **Implemented.**
  - A persistent high-contrast preference and 44 px coarse-pointer targets.
  - Lazily loaded 3D scenes, with a visible loading status.
  - New suites: cartography (Node), overlay Escape, renderer continuity and accessibility (browser).
  - New scripts: startup and 3D-entry measurement, UI capture, and a fresh-campaign attempt.
- **Passed.** TypeScript, lint, build, 16 Node suites and all 22 browser suites on the final build. Cross-version v4 and v5 cases also pass, apart from one intermittent v4-owner case that predates this work (FULL_EXPEDITION_ACCEPTANCE_REPORT.md §3).
- **Open.**
  - GPU hardware, Safari/Firefox, screen readers and physical devices.
  - The legacy basin survey sheet.
  - 3D asset weight.
  - An uninterrupted fresh playthrough of Chapters 4–6.
  - The intermittent cases: multi-tab D, Last Sanctuary `flat`, and the atlas v4 owner.

## Premium experience pass

Development branch `design/premium-experience`, from `ae2d0d8`. Not merged; not release-ready. See
PREMIUM_EXPERIENCE_REPORT.md.

- **Implemented.**
  - The expedition-journal identity and a semantic token layer.
  - A rebuilt field HUD: line icons, one stats location, a nearest-site compass from mapped coordinates,
    and a Field kit. Key hints stay clear of Pause.
  - A Minimal HUD device preference.
  - Pause sheet, Journal index and evidence rows, and Home focus restyled.
  - An offline, rule-based **Field notes** tab in the Journal: deterministic, read-only, spoiler-safe and
    labelled "rules, not AI" (AI_ASSISTANCE_ARCHITECTURE.md).
- **Unchanged.** Save v6 and its key, catalogue numbers, discovery IDs, quests, puzzles, rewards and canon.
  No AI-generated or external assets (ASSET_ATTRIBUTIONS.md §9).
- **Reviewed.** Three independent read-only agents covered reviews A–G. They found no high-severity issue,
  and the verified medium ones are fixed.
- **Passed.** TypeScript, lint, build, all 17 Node suites (including the new field-assistant suite) and 21 of 23 browser suites, including the new field-notes suite, on the final build.
  - The other two are the pre-existing intermittents: atlas v4 owner, and Last Sanctuary `world`.
  - In five reruns they failed 4 and 2 times on this build, against 3 and 1 times on `ae2d0d8`, at identical points.
- **Open.**
  - 3D polish was not attempted; it needs a GPU to judge.
  - The basin sheet redraw.
  - Journal paper-token unification.
  - Everything listed open under the overnight pass.
