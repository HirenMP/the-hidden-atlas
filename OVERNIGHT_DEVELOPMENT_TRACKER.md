# Overnight development tracker

Branch `development/overnight-expedition-polish`. Resume from this file after any interruption.

## Starting checkpoint

- Discovery checkpoint `4dbb9e49f91aa3dad13f82e555e1d7c6d0a0e15d`, on `design/discovery-experience` (origin verified).
- `integration/hidden-atlas` fast-forwarded `fc67162 → 4dbb9e4` with `--ff-only`. The remote was verified at `4dbb9e4`.
- Overnight branch created at `4dbb9e4`.
- Preserved:
  - every branch: `main`, `work`, `master`, `claude/stoic-keller-1z712y`, and the `design/*` branches;
  - `stash@{0}` (design/atlas-navigation Phase 2).

## Authority

PROJECT_MASTER_PLAN.md (read in full) governs. Constraints that matter tonight:

- No package installs or upgrades without approval (§15.4). No dev-only tool will be added unless it is unavoidable.
- Preserve world coordinates (§11.4).
- High-contrast option required (§10.1).
- Save changes need a migration plan (§12).
- Evidence discipline (§17.3).

Other inputs:

- CREATIVE_DEVELOPMENT_HANDOVER §D lists the outstanding engineering: high contrast (D4), map reconciliation for locations 4–6 and the 2D↔3D mapping `3D = (2D − 1200) × 0.14` (D8), atlas navigation semantics (D9), replay coverage (D10).
- LIVE_3D_FOUNDATION_REPORT records `basin` and `gallery3d` passing on an earlier commit. The bisect builds `c3047b8`, `81cb34d` and `f94f496` all failed `basin` too, so bisection did not localize it. The causes were found by diagnosis instead (see the Stage 2 report).

## Stage status

| Stage | Status | Checkpoint |
|---|---|---|
| 0 Preserve and synchronize | done | `4dbb9e4` |
| 1 Authority and tracker | done | — |
| 2 Campaign stabilization | done | `27f62eb` |
| 3 Canonical cartography | done | `cc461e0` |
| 4 Renderer continuity | done | `aa2eae6` |
| 5 Accessibility and usability | done | `1be5aac` |
| 6 Performance | done | `60ac330` |
| 7 Full expedition acceptance | done | `babb2b5` |
| 8 Final review and handoff | done | this commit; see OVERNIGHT_DEVELOPMENT_REPORT.md |

## Confirmed defects (carried in)

1. Five `test-last-sanctuary-browser.mjs` cases fail (basin, gallery, gallery3d, world, faults). They reproduce on `fc67162`.
2. The intermittent multi-tab replay-banner timeout (scenario D, after handoff).
3. The forest Journal "Replay relic memory" button closes the Journal and plays nothing.

## Test commands

- Node suites: run `node <file>` for each of test-phase1, test-phase2, test-phase2-stabilization, test-phase3, test-save-compatibility, test-investigation, test-atlas-journal, test-basin-convergence, test-campaign-continuity, test-expedition, test-explorer, test-forbidden-threshold, test-last-sanctuary, test-silent-meridian and test-discovery.
  - For save compatibility with the real readers, also set `TIDELINE_V4_ROOT` and `TIDELINE_V5_ROOT` to the scratch source trees.
- Static checks:
  - `npx tsc -p tsconfig.app.json --noEmit`
  - `npx tsc -p tsconfig.node.json --noEmit`
  - `npx oxlint`
  - `npm run build`
  - `git diff --check`
- Servers:
  - dev: `npx vite --port 3381 --strictPort --host 127.0.0.1`
  - preview: `npx vite preview --port 3382 --strictPort --host 127.0.0.1`

  Start each with a background limit longer than the tests it serves. Do not rebuild `dist` while a preview suite runs.
- Browser environment:
  - `TIDELINE_TEST_URL=http://127.0.0.1:3382/` and `TIDELINE_DEV_URL=http://127.0.0.1:3381/`.
  - Silent Meridian needs `TIDELINE_TEST_URL` set to the dev URL.
  - The investigation suite's real-v5 case needs `TIDELINE_V5_URL`.

## Completed work

### Stage 2: campaign stabilization (see CAMPAIGN_STABILIZATION_REPORT.md)

- `basin`: test read storage before play's first debounced write. Fixed in the suite; product correct; Node regression added.
- `gallery`, `faults`: stale expectation. Recovery on a waiting tab that never left Home lands on Home (established by the Forbidden Threshold suite). The suite now continues first.
- `world`, `gallery3d`: product race. The 3D E press was ignored between the prompt render and a passive-effect ref refresh. Interact now reads the synchronously set station ref.
- Scenario D: 4 of 4 passes with diagnostics. Not reproduced, so no fix is claimed. The diagnostics were deleted.
- Relic memory replay:
  - The forest no longer offers a replay it can't play; an honest note is shown instead.
  - Temple replays record nothing, fire no story event, and show no recovery card.
- Escape: the in-play Atlas now steps back on Escape. `test-overlay-escape-browser.mjs` added.
- Full Last Sanctuary suite on the rebuilt preview:
  - Nine cases passed in order.
  - `flat` failed once with a blocked 2D walk, then passed 2 of 2 alone. Classified **intermittent**.
  - The four cases after it were run individually (recorded under Stage 7).

### Stage 3: canonical cartography (see CANONICAL_CARTOGRAPHY_REPORT.md)

- Canonical: `worldRegions.ts` (six regions) and `WorldCoords.ts` (conversion).
- Fixed:
  - The 2D world named regions from the legacy 4-quadrant/3200-unit sheet. The Aqueduct read as the Verdant Woods in 2D.
  - Hand-written `0.14` scale constants.
  - The floating Close map button covered the last content of the browse screens (320–1280 px).
- New `test-cartography.mjs` (Node): round-trips, six regions, and mission regions against played positions.
- Open (design): the Basin survey sheet is still the legacy 2 × 2 schematic (four regions).
- Last Sanctuary tail cases on the rebuilt preview, run individually, all first-attempt: `direct`, `early`, `world` and `faults` PASS.

### Stage 4: renderer continuity (see RENDERER_CONTINUITY_REPORT.md)

- New `test-renderer-continuity-browser.mjs`: forest 2D → 3D → 2D keeps position, progress and records. One renderer and one exclusive writer; no carried input. PASS.
- Parity gaps recorded (no data loss): 2D doesn't draw waypoints or record region discovery; viewpoints exist only in 3D.

### Stage 5: accessibility (see ACCESSIBILITY_AND_USABILITY_REPORT.md)

- Persistent high contrast: a device preference via the existing accessibility store and design tokens. The save is untouched.
- Coarse-pointer 44 px targets for three 20 px HUD toggles. The minimap ⤢ gets a name.
- New `test-accessibility-browser.mjs`: high contrast, keyboard order and focus, 44 px targets at 390 px, forced colours. PASS.
- No screen reader tested.

### Stage 6: performance (see PERFORMANCE_OPTIMIZATION_REPORT.md)

- Confirmed bottleneck: the entry chunk held the whole 3D engine (4.64 MB). The 3D scenes, the Sanctuary 3D room and the engine are now lazy. The entry is 0.58 MB.
- Home visible at 10 Mbps emulation: 1,857 → 861 ms. At 1.6 Mbps: 8,498 → 1,518 ms. Heap after launch: 13.5 → 5.3 MB. Unthrottled: unchanged.
- Cost moved to the first 3D entry: canvas mounts about 1.5–2 s later, behind a visible status. Scene readiness is within noise.
- Confirmed but not fixed: 3D entry fetches 56.8 MB of models and textures at "low" quality. Compressing them needs an asset tool, which needs install approval.
- SwiftShader only. No GPU or FPS figures.

### Stage 7: acceptance (see FULL_EXPEDITION_ACCEPTANCE_REPORT.md)

- Static checks and 16 Node suites pass. All 22 browser suites pass on the final build. Silent Meridian needed the dev URL (my configuration error).
- Cross-version: Last Sanctuary v4 4/4, investigation real v5 pass. The atlas v4-owner case is intermittent on the base too: the old tab keeps the writer lock after navigating away, and the product waits and recovers.
- A fresh campaign through the real UI reached the start of the Chapter 4 field route (1,550 XP, Level 6, three relics). Chapters 4–6 rely on seeded suites.

## Blocked work

- Real GPU qualification (no hardware GPU; SwiftShader only).
- Production explorer asset (no cleared rig).
- Screen readers, Safari, Firefox and physical devices.

## Remaining risks

- Intermittent: multi-tab scenario D (1 failure in 7 recorded runs) and Last Sanctuary `flat` (1 blocked walk in 3 runs). Root causes not established.
