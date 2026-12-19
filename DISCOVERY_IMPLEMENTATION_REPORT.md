# The Hidden Atlas · Discovery implementation report

Branch `design/discovery-experience`, from `integration/hidden-atlas` at `fc67162`. It is a local checkpoint and has not been pushed. The design is in DISCOVERY_EXPERIENCE_DESIGN.md and the visual rules in UI_DESIGN_SYSTEM.md §15.2. This is a development milestone, not a release qualification.

## 1. What changed

| File | Change |
|---|---|
| `src/game/discovery/discovery.ts` (new) | Derived model: five classes, seven majors, reasoning tiers, inspection details, notice helpers, latest entries, explicit relic↔memory matching. It does no storage access. |
| `src/components/journal/DiscoveryInspector.tsx` (new) | Five-step inspection page inside the Journal. |
| `src/components/DiscoveryNotice.tsx`, `.css` (new) | Non-modal notice for records entered during play, plus a polite status announcement. |
| `src/components/quest/QuestJournal.tsx` | `inspectRecordId` prop; inspection routing with focus return; Latest entries list on the Index. |
| `src/components/journal/RecordCard.tsx` | An Inspect action on every record card. |
| `src/components/journal/journalData.ts` | Relic memory found by explicit match (fixes the missing Prism memory). |
| `src/game/cinematics/CinematicOverlay.tsx` | The memory card shown is the one for the playing cinematic (fixes the Talisman card in the Prism cinematic). |
| `src/components/useGameDialog.ts` | `topModalDialog()` helper. |
| `src/App.tsx` | Escape precedence fix, notice mount, and one App-level inspection Journal that suspends play. |
| `src/components/journal/journal.css` | `.dx-*` styles. |
| `test-discovery.mjs`, `test-discovery-browser.mjs`, `test-discovery-3d-browser.mjs` (new) | Node, 2D and 3D coverage. |
| `qa-artifacts/discovery/*.png` | Seven captures (§5). |

No change to:

- the save version (v6) or its fields;
- campaign solutions, rewards, story, geography or the catalogue numbers;
- evidence kinds on the board;
- assets.

## 2. Defects found and fixed

1. **Escape opened Pause over a modal Journal.** This was listed as open in INVESTIGATION_QUALIFICATION_REPORT.md. When focus sat on the page body, App's handler saw no dialog ancestor and paused.
   - Fix: also defer to `topModalDialog()`.
   - Verified: the 2D "escape" scenario and all four 3D scenarios close the Journal with focus on the body and assert that no Pause dialog appears.
2. **The wrong relic memory in the Prism cinematic.** `CinematicOverlay` always rendered `RELIC_MEMORIES[0]`, the Talisman's memory.
   - Verified: the 3D aqueduct scenario replays the Prism's memory from its inspection. The card reads "Prism of Still Waters · The Rivers Beneath" and contains no Talisman text.
3. **The Prism's memory was missing from the Journal.** Memories were matched by exact title, and the Prism's codex title is "Aqualith Current Sigil (Prism of Still Waters)".
   - Verified in Node and in the 2D "completed" and 3D "forest" scenarios.
4. **Found during this work and designed out before commit.** My first notice design called Pause and then opened the Pause-menu Journal from one click. Chromium grouped the two modal dialogs under one close request, so a single Escape closed both natively. The `menu` state stayed set, which left the game frozen with no UI. The notice now opens a single App-level Journal and does not involve Pause. The "major" scenario covers this path.

## 3. Verification

All results are from this container: Chromium (`/usr/bin/chromium`) through `playwright-core`, the preview build on port 3382 and the Vite dev server on 3381. 3D used SwiftShader, a software rasterizer, so the results say nothing about GPU performance or appearance on real hardware.

### Static and Node

| Check | Result |
|---|---|
| `tsc -p tsconfig.app.json --noEmit`, `tsc -p tsconfig.node.json --noEmit` | pass |
| `oxlint` | pass, no findings |
| `npm run build` | pass (the >500 kB chunk warning predates this branch) |
| `git diff --check` | pass |
| 14 existing Node suites | all pass |
| `test-save-compatibility.mjs` with `TIDELINE_V4_ROOT` / `TIDELINE_V5_ROOT` (real older readers) | pass, no skips |
| `test-discovery.mjs` (new) | pass |

`test-discovery.mjs` checks:

- 58 unique catalogue numbers;
- 117 statements and every inspection item are exact substrings of their record;
- numbers appear only where the record has them;
- the class counts (field 29, inscription 12, science 9, account 6, artefact 2) and exactly 7 majors;
- tiers stay apart, and the 315° bearing is never canon;
- nothing is revealed for a fresh expedition;
- notice ordering and latest entries;
- relic↔memory mapping;
- sentence splitting is verbatim.

### Browser, new suites

**`test-discovery-browser.mjs`** (preview, 2D): **8/8 pass**.

| Scenario | What it shows |
|---|---|
| fresh | One default record; five-step inspection; focus returns to Inspect; nothing written. |
| completed | Every one of the fixture's 30 recorded entries inspected with no write. Afterwards: 2,550 XP, level 9, five relics, five Gallery records, the Crossing Record and the ending replay intact; the 315° bearing unresolved. |
| catalogue | All 58 catalogue entries inspect with five steps and no write. |
| concealment | Partial expedition: 37 locked records stay out of the Journal markup, labels, comparisons and search. |
| board | Pins from an inspection reach the Workbench session table. Lines of inquiry open without verifying or writing anything. |
| escape | With focus on the body, Escape closes the Journal without pausing. With nothing open, Escape still pauses. |
| routine | Real play (crossing return) at 390 px touch with reduced motion. The notice waits for the modal panel to close and has no animation. Every inspection button is ≥ 44 px. It auto-dismisses, is never re-raised after reload, and the page has no horizontal overflow. |
| major | Real play (Silent Reservoir). The notice persists until chosen. Inspect opens one suspended Journal; J returns to play. The reward stays at 1,550 XP and one Core, with a single codex entry. |

**`test-discovery-3d-browser.mjs`** (dev server, SwiftShader): **4/4 pass**.

| Scenario | Result |
|---|---|
| forest | 3D forest, J → Relics → Inspect the Prism shows The Rivers Beneath. Escape from the body closes without Pause. Save progression unchanged. |
| gate | Fresh expedition → Sunken Water Gate temple, J → Index → latest entry opens its inspection. Escape closes without Pause. |
| aqueduct | Whispering Aqueduct from its checkpoint: Inspect the Prism → Replay relic memory shows the Prism's card. Checkpoint and progression unchanged. |
| sanctuary | Last Sanctuary interior in 3D mode: Journal [J] → Inspect the allocations shows the roster. Escape closes without Pause; checkpoint kept. |

### Browser, existing suites rerun on the final build

| Suite | Result |
|---|---|
| `test-investigation-browser.mjs` with `TIDELINE_V5_URL` (real `81cb34d` build) | **12/12 pass** |
| `test-investigation-qualification-browser.mjs` | 9/9 pass |
| `test-investigation-entry-points-browser.mjs` (dev, 3D) | 4/4 pass |
| `test-multitab-save-integrity-browser.mjs` | 9/9 pass, on two separate runs this session |
| `test-save-handoff-recovery-browser.mjs` | 8/8 pass |
| `test-expedition-browser.mjs` | pass |
| `test-responsive-browser.mjs` | 13/13 pass |
| `test-atlas-integration-browser.mjs` | 2/2 pass |
| `test-silent-meridian-browser.mjs` (dev server, SwiftShader) | 6/6 pass |
| `test-last-sanctuary-browser.mjs`, run case by case | 9 pass (postgameReset, lifecyclePuzzle, storage, ending, skipEnding, galleryTouch, flat, direct, early). 5 fail identically on the base commit; see §4. `crossVersion` was not run (needs a served v4 build). |

## 4. Known failures not caused by this branch

Five `test-last-sanctuary-browser.mjs` cases fail. Each also fails against a build of the base commit `fc67162`, with the same assertion or the same wait. That build was made from `git archive` in a scratch directory and served with its own preview and dev servers.

| Case | Failure (identical on branch and base) |
|---|---|
| `basin` | `story.chapters.final_chapter` is `'available'`; the test expects `'in_progress'` |
| `gallery` (2D) | times out waiting for the *Read basin controls* button |
| `gallery3d` | times out waiting for the *Convergence Gallery Entrance* dialog |
| `world` | times out waiting for the *Sealed Core Console* dialog |
| `faults` | times out waiting for the *Inspect the Convergence Gallery entrance* button |

The discovery work writes no story or Sanctuary state, and these failures are unchanged by it. They share a pattern: the Final Chapter is `available` rather than `in_progress` in the Gallery fixtures, and every case that needs the Gallery to be open stops at its entrance. A chapter-pointer or fixture change before `fc67162` is the likely common cause, but this was not investigated here.

The investigation qualification noted "the remaining 3D Sanctuary cases were not run", so this is the first recorded run of several of these cases on this line of work. Treat them as open defects, not test noise.

A run with the preview or dev server stopped produces empty failures. Two servers hit the container's background time limit during this session; every result above comes from a rerun against live servers.

## 5. Captures

`qa-artifacts/discovery/`, at deviceScaleFactor 2:

- `discovery-desktop-survey-chart.png` — major record, the survey chart with the unresolved bearing.
- `discovery-desktop-crossing-record.png` — historical account, the observed tier and the account lens.
- `discovery-desktop-relic.png` — artefact, the feature lens at its last item.
- `discovery-desktop-major-notice.png` — the major notice over the restored Reservoir board.
- `discovery-desktop-major-inspection.png` — the Southern Overflow inspection from the notice.
- `discovery-mobile-routine-notice.png` — 390 px routine notice in the Sanctuary.
- `discovery-mobile-inspection.png` — 390 px inscription inspection.

## 6. Distinguishing evidence

- **Fixture-based.** The completed, catalogue, concealment, board, escape, forest, aqueduct and sanctuary scenarios start from saves derived by the game's own restore logic (`settle`). The aqueduct fixture adds the Prism's record and memory without completing the temple.
- **Real play.** The routine (crossing return) and major (Reservoir) notices come from real puzzle input. The gate scenario walks from a fresh expedition into the temple.
- **Software-rendered 3D.** Every 3D result used SwiftShader.
- **Not done.**
  - Hardware qualification.
  - Screen readers.
  - Real Windows high-contrast mode.
  - Safari, Firefox and physical touch devices.
  - A continuous uninterrupted campaign.

## 7. Limitations (carried and new)

- **Intermittent multi-tab replay timeout.** Documented earlier and still unexplained. It passed on both runs this session, which does not show it is gone.
- **Downgrade restrictions** are unchanged. Old v4 writers can still destroy still-v4 progress; the v5 reader refuses v6 without writing.
- **Hardware qualification** is unverified (see HARDWARE_QUALIFICATION_GUIDE.md).
- **Notices announce only entries added in the current session.** A record unlocked in another tab or before a reload is not announced. It still appears first in Latest entries.
- **The notice polls** every 300 ms while a record is queued, to wait for modals and cinematics to close. It stops when the queue is empty.
- **Inspection order follows the record's own sentences.** Records with a single sentence get a one-item lens. Nothing is padded.
- **Replay relic memory** is passed through each screen's existing Journal replay handler, which was not changed. The Aqueduct screen plays any memory. The Sunken Water Gate plays only the Talisman's. The forest ignores relic memories, so the button there closes the Journal without playing anything. Wiring the forest is a product decision left open.

## 8. Follow-up

1. Investigate the five pre-existing Last Sanctuary failures (§4), starting with the Final Chapter state in the Gallery fixtures.
2. Screen-reader passes (NVDA, VoiceOver) on the notice announcement and the inspection steps.
3. Forced-colours check in real Windows high-contrast mode.
4. Safari, Firefox and physical-touch checks of the notice placement against the HUD at narrow widths.
5. Decide whether the forest Journal should replay relic memories, and if not, hide the Replay button there (product decision; not changed here).
