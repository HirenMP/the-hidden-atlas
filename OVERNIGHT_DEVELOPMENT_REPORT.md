# Overnight development report — The Hidden Atlas

Branch `development/overnight-expedition-polish`. Development work only: not merged, not deployed, not
release-ready.

## 1. Executive summary

* Five Last Sanctuary browser failures were diagnosed and fixed. Two were test defects; one was a real
  input race in the Sanctuary interior.
* Relic-memory replay can no longer grant progress.
* Escape now behaves consistently across the atlas and its dialogs.
* The 2D HUD names regions from the canonical six-region registry.
* Renderer continuity across a 2D → 3D → 2D round trip is verified.
* A persistent high-contrast preference and 44 px touch targets were added.
* The launch bundle shrank from 4.64 MB to 0.58 MB by loading the 3D engine only when a 3D scene opens.
* On the final build, every static check, all 16 Node suites and all 22 browser suites pass.
* A fresh campaign driven only through the real UI reached the start of the Chapter 4 field route.
* Still open: GPU qualification, the production explorer asset, real browsers and devices, 3D asset
  weight, and an uninterrupted fresh playthrough to the ending.

## 2. Starting and ending SHAs

* **Start:** `4dbb9e49f91aa3dad13f82e555e1d7c6d0a0e15d` (discovery checkpoint). Stage 0 fast-forwarded
  `integration/hidden-atlas` from `fc67162` to `4dbb9e4` and verified it on the remote.
* **Stage checkpoints:** `27f62eb` (2), `cc461e0` (3), `aa2eae6` (4), `1be5aac` (5), `60ac330` (6),
  `babb2b5` (7).
* **End:** the commit that adds this report, whose parent is `babb2b5`. Its full SHA, and that it
  descends from `4dbb9e4`, were checked with `git ls-remote` after the push and are given in the handoff
  message.

## 3. Completed stages

| Stage | Outcome | Report |
|---|---|---|
| 0 Preserve and synchronize | Discovery published; integration fast-forwarded; overnight branch created; every branch and `stash@{0}` preserved | tracker |
| 1 Authority and tracker | Master plan, handover and reports read; constraints recorded | OVERNIGHT_DEVELOPMENT_TRACKER.md |
| 2 Campaign stabilization | Five failures root-caused and fixed; relic replay; Escape audit | CAMPAIGN_STABILIZATION_REPORT.md |
| 3 Canonical cartography | Registry audit, coordinate round-trip tests, six-region naming in 2D, map captures at 320/390/768/1280 | CANONICAL_CARTOGRAPHY_REPORT.md |
| 4 Renderer continuity | 2D ↔ 3D round trip keeps position, progress, records and waypoints; one renderer and one writer | RENDERER_CONTINUITY_REPORT.md |
| 5 Accessibility | High contrast, keyboard order and focus, 44 px touch, forced colours, reduced motion | ACCESSIBILITY_AND_USABILITY_REPORT.md |
| 6 Performance | Baseline measured; one bottleneck fixed and measured; one documented | PERFORMANCE_OPTIMIZATION_REPORT.md |
| 7 Acceptance | Full classified run; cross-version cases; fresh-campaign attempt | FULL_EXPEDITION_ACCEPTANCE_REPORT.md |
| 8 Handoff | Diagnostics checked (none left); status and design-system documents updated; this report | — |

## 4. Partially completed stages

* **Stage 2, multi-tab scenario D:** it passed 4 of 4 times with diagnostics. The intermittent failure was
  not reproduced, so no fix is claimed.
* **Stage 3, map:** the basin survey sheet is still the legacy 2 × 2 four-quadrant schematic. Redrawing it
  is a design task (handover §D8). Locations 4–6 still have no invented pins.
* **Stage 6, assets:** a 3D entry fetches about 57 MB of models and textures. Compressing them needs an
  asset tool, which is a package install and needs approval.
* **Stage 7, fresh campaign:** the fresh playthrough stopped at the start of Chapter 4. Chapters 4–6 rest
  on seeded suites.

## 5. Defects reproduced

1. The Last Sanctuary `basin` case failed because `final_chapter` read `available` where `in_progress`
   was expected. The test read the stored save before the first write had landed.
2. The `gallery` and `faults` cases expected a recovering waiting tab to resume play. It correctly lands
   on Adventure Home and needs Continue, as the Forbidden Threshold suite already established.
3. The `gallery3d` and `world` cases: pressing E straight after reaching a station read stale React state,
   because the station was set by a passive effect. This was a real product race.
4. The Forest Journal's "Replay relic memory" closed the Journal and played nothing. Replays inside the
   temples could reopen the relic dialog, and in the Aqueduct the replay changed the save
   (`viewedCinematics`).
5. Escape on the in-play atlas screen did nothing.
6. The 2D HUD named regions from a legacy four-quadrant table that disagreed with the canonical six.
7. On a 320 px screen, the floating Pause control covered atlas content.
8. On coarse pointers, three HUD toggles were 20 px. The minimap expand button had no accessible name.
9. Every launch downloaded the whole 3D engine.

## 6. Defects fixed

All nine above, in order:

1. A `firstWrite` wait in the test.
2. A `continueOwner` step in the test.
3. `SanctuaryInterior` reads a synchronous `stationRef`.
4. A `canReplayMemory` predicate. Outside its temple the Journal shows an explanatory note; temple replays
   skip mark-viewed and the relic dialog.
5. `useEscapeBack` in `AdventureMap`.
6. `getRegionAt3D` through `to3DCoords`.
7. Bottom padding under the floating Pause control.
8. Coarse-pointer 44 px targets and an accessible name.
9. Lazy scenes, a lazy Sanctuary 3D room and a standalone `SceneBoundary`.

Each fix has a passing test (sections 8 and 9).

## 7. Features implemented

* A persistent **high-contrast** preference: Settings → Accessibility, a device setting that is not in the
  save. It sets `:root[data-contrast='high']` token overrides and a 3 px focus ring.
* A **"Preparing the 3D scene…"** status while a 3D scene loads.
* New regression suites: `test-cartography.mjs` (Node), `test-overlay-escape-browser.mjs`,
  `test-renderer-continuity-browser.mjs` and `test-accessibility-browser.mjs`.
* New tools:
  * `scripts/capture-ui.mjs` — UI screenshots at chosen sizes;
  * `scripts/measure-startup.mjs` and `scripts/measure-3d-entry.mjs` — optional network emulation;
  * `scripts/fresh-campaign-attempt.mjs`.

## 8. Test results (final build)

* **Static:** `tsc` (app and node), lint, build and `git diff --check` — pass.
* **Node:** 16/16 suites pass. Save compatibility also passes against the real v4 (`b42ba55`) and v5
  readers.
* **Browser:** 22/22 suites pass, all on the first attempt except Silent Meridian. Its first run hit my own
  configuration error (preview instead of dev server); it then passed 6/6.
* **Cross-version:** Last Sanctuary against the real v4 build 4/4; investigation against the real v5 build
  pass. The atlas v4-owner case is **intermittent**: 5 of 7 runs failed on this branch and 1 of 5 on the
  base `4dbb9e4`. Diagnosis: the old tab keeps the writer lock after navigating away. The product waits
  truthfully and recovers once that tab closes. The test was not altered.
* Full classification: FULL_EXPEDITION_ACCEPTANCE_REPORT.md.

## 9. Before-and-after measurements

Local headless Chromium. 3D figures use SwiftShader and are not GPU figures. No frame rate is claimed.

| Measure | Before (`1be5aac`) | After |
|---|---|---|
| Entry chunk (raw / gzip) | 4.64 MB / 1.57 MB | 0.58 MB / 0.17 MB |
| Script bytes decoded at launch | 4.64 MB | 0.62 MB |
| JS heap after launch | 13.5 MB | 5.3 MB |
| Home visible, unthrottled (7 runs) | 828 ms | 823 ms (unchanged; bimodal in both) |
| Home visible, 10 Mbps emulation | 1,857 ms | 861 ms |
| Home visible, 1.6 Mbps / 150 ms emulation | 8,498 ms | 1,518 ms |
| First 3D entry, canvas mounted (unthrottled) | 130 ms | 2,232 ms (engine now fetched here) |
| First 3D entry, scene ready (10 Mbps) | 45.2 s | 45.9 s (dominated by about 57 MB of assets) |

## 10. Screenshots

In `docs/screenshots/overnight/`:

* `atlas-320-before-close-map-fix.jpg` — Pause covering atlas content at 320 px, before the fix;
* `atlas-1280.jpg`;
* `play-high-contrast-first-attempt.jpg` — the rejected opaque-bar attempt, kept as evidence;
* `fresh-campaign-chapter4-reached.jpg` — the exact point the fresh campaign reached.

Further captures were made during the work with `scripts/capture-ui.mjs`; they were not committed.

## 11. Remaining failures

There are no deterministic failures. Intermittent cases, none with an established root cause and none
reproduced as a product defect:

* multi-tab scenario D (1 failure in 7 recorded runs; 4/4 this stage);
* Last Sanctuary `flat` (1 blocked walk in 3 runs; passed in the final run);
* the atlas v4-owner case (section 8).

## 12. Unverified areas

* Any GPU; frame rate; real devices; Safari and Firefox.
* Screen readers: no claim is made.
* An uninterrupted fresh playthrough of Chapters 4–6 and the ending.
* The production explorer asset, which still needs cleared assets.
* Memory across long 3D sessions.
* Physical touch: touch was emulated only.

## 13. Save compatibility implications

None. The save stays version 6 under key `tideline_forest_save_v2`, with no new or renamed field. The
high-contrast preference lives in the existing accessibility-preferences blob (`tideline_audio_prefs_v1`,
new optional `highContrast` boolean, defaulting to false). Older clients ignore it. Replay changes write
less to the save, never more. Real v4 and v5 readers still refuse v6 without writing.

## 14. Asset and licensing status

No asset was added, removed, re-encoded or retrieved. `src/assets/environments/forgotten-valley.png`
remains blocked and unused. Compressing the 3D assets (section 9) would re-encode licensed third-party
files: it needs an attribution review and tool approval first. No paid service, sign-up or external
credential was used.

## 15. Recommended next assignment

1. Approve a build-time asset pass (glTF-Transform meshopt plus KTX2, and "low"-quality texture variants).
   Re-measure with `scripts/measure-3d-entry.mjs`.
2. Redraw the basin survey sheet from the canonical six-region registry, without inventing positions for
   locations 4–6.
3. Run the remaining qualification on real hardware and browsers: a GPU, Safari, Firefox, a screen reader
   and a physical touch device.
4. Extend `scripts/fresh-campaign-attempt.mjs` through Chapters 4–6 with physical routes, using the
   walking helpers in the Forbidden Threshold and Last Sanctuary suites.
5. Investigate the intermittent v4-owner lock hand-off when a tab navigates away.

## 16. Exact reproduction commands

```bash
git checkout development/overnight-expedition-polish
```

```bash
npm ci
```

```bash
npx tsc -p tsconfig.app.json --noEmit && npx tsc -p tsconfig.node.json --noEmit && npm run lint && npm run build
```

```bash
for f in test-*.mjs; do case "$f" in *-browser*|*fixtures*) continue;; esac; node "$f" || echo "FAIL $f"; done
```

```bash
npx vite --port 3381 --strictPort --host 127.0.0.1
```

```bash
npx vite preview --port 3382 --strictPort --host 127.0.0.1
```

```bash
export TIDELINE_TEST_URL=http://127.0.0.1:3382/ TIDELINE_DEV_URL=http://127.0.0.1:3381/
```

```bash
for t in test-*browser*.mjs; do node "$t" || echo "FAIL $t"; done
```

```bash
TIDELINE_TEST_URL=http://127.0.0.1:3381/ node test-silent-meridian-browser.mjs
```

```bash
node scripts/measure-startup.mjs 7
```

```bash
THROTTLE_KBPS=10000 node scripts/measure-3d-entry.mjs 3
```

```bash
node scripts/fresh-campaign-attempt.mjs
```

Run the browser suites one at a time, and never rebuild `dist` while a preview suite is running. For the
cross-version cases, build the older trees separately. Serve them on their own ports and set
`TIDELINE_V4_URL` / `TIDELINE_V5_URL`; for the Node real-reader checks, set `TIDELINE_V4_ROOT` /
`TIDELINE_V5_ROOT` to their source trees.
