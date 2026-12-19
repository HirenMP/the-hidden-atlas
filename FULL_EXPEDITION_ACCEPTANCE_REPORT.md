# Full expedition acceptance report (overnight Stage 7)

Branch `development/overnight-expedition-polish`. Code under test: commit `60ac330` plus this stage's
acceptance script and documents; no product code changed in this stage. Headless Chromium on a shared
Linux container. 3D runs use **SwiftShader software rendering**, never a GPU.

## Result in one paragraph

Every Node suite, both TypeScript configurations, lint, build and `git diff --check` pass. Every browser
suite passes on the final build. Silent Meridian passed after correcting my own launch configuration (it
needs the dev server). One optional cross-version case is intermittent and predates this work: the atlas
integration suite with a real v4 owner. A fresh campaign driven through the real UI only, with no
fixtures, reached the start of the Chapter 4 field route. Chapters 4–6 and the ending are accepted on the
strength of the seeded and connected suites, not one uninterrupted playthrough.

## 1. Fresh campaign attempt

`scripts/fresh-campaign-attempt.mjs` starts from an empty profile in the 2D renderer and uses only what a
player can do. It clicks Start Expedition, opens each site through the map or the game's own "Move to Next
Section" flow, and opens the dossier and briefing. It turns puzzle tiles one click at a time to a solution
found by the game's own water simulation, then clicks Release the Water. It writes no storage and patches
no routes.

| Step | Reached | Save after the step |
|---|---|---|
| Fresh Home shows Start Expedition | yes | no save (Home never writes) |
| Start Expedition enters the forest | yes | prologue, 0 XP, level 1 |
| Chapter 1 · Sunken Gate restored | yes | 300 XP, level 2, Verdant Sluice Talisman |
| Chapter 2 · Whispering Aqueduct restored | yes | 800 XP, level 3, + Prism of Still Waters |
| Chapter 3 · Silent Reservoir restored | yes | 1,550 XP, level 6, + Core of the Deep Cistern; chapter_4; locations 1–4 unlocked |
| Chapter 4 · Forbidden Threshold briefing → "Follow the southern overflow" | yes | unchanged; the player stands on the Southern Overflow Trail in the Abyssal Wilds |

**Exact point reached:** the start of the Chapter 4 field route, Southern Overflow Trail, 1,550 XP,
Level 6, three relics, no page errors. Screenshot: `docs/screenshots/overnight/fresh-campaign-chapter4-reached.jpg`.

**Why it stops there.** Chapters 4–6 are physical routes: walking to the wardens' plate, surveying two
stations, the Sentinel Bypass, the Observatory, the Gallery stations and the Basin mechanism. The script
does not drive them. The existing suites cover them from seeded checkpoints (section 3), and some use
dev-server route patches to steer the walking body. A single uninterrupted fresh playthrough to the ending
remains **unverified**.

Two script errors on the way were mine, not the game's. "Move to Next Section" already opens the next
dossier, and the Threshold's begin action is "Follow the southern overflow", not "Start Mission". Both
were fixed in the script.

## 2. Static checks and Node suites

All passed on the first attempt.

| Check | Result |
|---|---|
| `npx tsc -p tsconfig.app.json --noEmit` | pass |
| `npx tsc -p tsconfig.node.json --noEmit` | pass |
| `npm run lint` | pass |
| `npm run build` | pass |
| `git diff --check` (whole overnight range) | pass |
| 16 Node suites: atlas-journal, basin-convergence, campaign-continuity, **cartography (new)**, discovery, expedition, explorer, forbidden-threshold, investigation, last-sanctuary, phase1, phase2-stabilization, phase2, phase3, save-compatibility, silent-meridian | 16/16 pass |

`test-investigation-fixtures.mjs` is a fixture module imported by suites, not a suite.

The main pass ran `test-save-compatibility.mjs` without the older source trees, so its real-reader checks
were skipped. A second run with `TIDELINE_V4_ROOT` (`b42ba55`) and `TIDELINE_V5_ROOT` set passed. The real
v4 reader check ran (no SKIP line); the real v5 reader "refuses v6 envelopes without writing".

## 3. Browser suites (sequential, final build)

Preview `http://127.0.0.1:3382/` (rebuilt once before the run and not rebuilt during it); dev
`http://127.0.0.1:3381/` for suites that patch modules. 3D suites ran one at a time.

| Suite | Scenarios | Result | Class |
|---|---|---|---|
| accessibility (new) | 4 | pass | first attempt |
| aqueduct | 6 | pass | first attempt |
| atlas-integration | 2 | pass | first attempt |
| atlas-materials | 1 | pass | first attempt |
| campaign-continuity | 3 | pass | first attempt |
| discovery-3d | 4 | pass | first attempt |
| discovery | 8 | pass | first attempt |
| expedition-3d | 1 | pass | first attempt |
| expedition | 1 | pass | first attempt |
| explorer | 5 | pass | first attempt |
| forbidden-threshold | 4 | pass | first attempt |
| investigation | 11 + 1 skipped | pass | first attempt; the real-v5 case ran separately (below) |
| investigation-entry-points | 4 | pass | first attempt |
| investigation-qualification | 9 | pass | first attempt |
| last-sanctuary | 14 | pass | first attempt (all cases, including the five fixed in Stage 2 and `flat`) |
| multitab-save-integrity | 9 | pass | first attempt |
| overlay-escape (new) | 1 | pass | first attempt |
| reliable-launch | 9 | pass | first attempt |
| renderer-continuity (new) | 1 | pass | first attempt |
| responsive | 13 | pass | first attempt |
| save-handoff-recovery | 8 | pass | first attempt |
| silent-meridian | 6 | pass | **infrastructure, then first proper attempt.** The first run pointed it at the preview; it patches `PlayerController.tsx`, which only the dev server serves, and timed out. With `TIDELINE_TEST_URL` set to the dev server, 6/6 passed. |

### Cross-version cases (real older builds)

The older readers were built from the trees used before: v4 = `b42ba55` (verified identical
`saveManager.ts` and `App.tsx`), v5 = the earlier v5 tree. They were served on ports 3386 and 3383 and
routed to the same origin by the suites.

| Case | Result | Class |
|---|---|---|
| last-sanctuary `crossVersion` (current → real v4 reader → current, four ending phases) | 4/4 pass | first attempt |
| investigation real v5 (v5 owner hands off to v6; v5 refuses the v6 save with notes and never writes) | pass (12/12) | first attempt |
| atlas-integration "failed migration export … with v4 owner" | **intermittent.** It failed 5 of 7 runs on this branch and 1 of 5 on the pre-overnight base `4dbb9e4`. | baseline intermittent; not a product defect |

**Diagnosis of the intermittent case.** It fails at line 88, waiting for an "Export original save"
download after Retry. Instrumented failing runs showed what was happening:

* The v4 tab had navigated to a static page, yet the writer lock `tideline_forest_save_v2:writer` was
  still held. This tab's request was queued behind it.
* This tab correctly showed the waiting state ("Only one tab can play at a time…"), so no export button
  existed.
* The lock was still held 46 s later.
* When the other tab was closed, the lock was released. This tab then recovered by itself to the expected
  recovery screen with both export actions.

The product waits truthfully and recovers. The failure depends on when the old document in the other tab
gives up its lock; the exact Chromium lifecycle mechanism (for example back/forward cache) was not
established. The test was **not** altered. A failure on the base build is also why this is not counted
against the overnight work. The higher rate on this branch over a small sample is noted, not explained.

## 4. Canonical invariants

| Invariant | Where it is asserted (passing this run) |
|---|---|
| living_water ending state | last-sanctuary (Node + browser), save-compatibility, discovery, investigation |
| 2,550 XP and Level 9 at the end | last-sanctuary (Node + browser), save-compatibility, discovery |
| Five relics, in canonical order | last-sanctuary browser (complete ordered relic array) |
| Five Gallery records and the Crossing Record | last-sanctuary, atlas-journal, discovery, investigation |
| Central return sealed and dry | last-sanctuary browser ("sealed return"), phase2 suites, investigation |
| 315° bearing unresolved | silent-meridian browser (all alignments; no endpoint), investigation, discovery |
| Ending and replay; skip; post-game reset | last-sanctuary `ending`, `skipEnding`, `postgameReset` |
| Save v6, key `tideline_forest_save_v2`, exclusive writer | save-compatibility, multitab, save-handoff, renderer-continuity (writer modes `['exclusive']`) |
| Replay never grants progress | discovery-3d: Forest replay not offered outside its temple; Aqueduct replay leaves the save unchanged |

The fresh attempt confirms the Chapter 1–3 rewards from an empty profile (300 / 800 / 1,550 XP; three
relics in order). Nothing in this stage changed rewards, records or save shape.

## 5. Not run or not verified

* An uninterrupted fresh playthrough of Chapters 4–6 and the ending (section 1).
* Any GPU, Safari, Firefox, screen reader or physical device.
* The investigation suite's optional real-v5 case and the v4-owner cases ran in a separate pass with
  those builds, not in the main sequential pass.

## Reproduce

```bash
npm run build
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
TIDELINE_V4_URL=http://127.0.0.1:3386/ node test-last-sanctuary-browser.mjs crossVersion
```

```bash
TIDELINE_V5_URL=http://127.0.0.1:3383/ node test-investigation-browser.mjs
```

```bash
TIDELINE_TEST_URL=http://127.0.0.1:3382/ CAPTURES=/tmp/fresh node scripts/fresh-campaign-attempt.mjs
```

Serve the preview with `npx vite preview --port 3382 --strictPort --host 127.0.0.1` and the dev server
with `npx vite --port 3381 --strictPort --host 127.0.0.1`. Serve the older builds the same way from their
own trees.
