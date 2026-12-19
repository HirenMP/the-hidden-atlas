# The Hidden Atlas · Investigation qualification report

Independent qualification and limited remediation of the Evidence Board · 19 December 2026 · Development only

## 1. Scope and baseline

- **Starting point.** Published commit `f94f496029e101db662c741e7b3578d3dcc21119` on `design/investigation-system`. It was accepted as a development milestone, not as release-ready.
- **Working tree.** At the start it was clean and equal to `origin/design/investigation-system`. `stash@{0}` is present and untouched.
- **Not done.** No branch or stash was deleted. Nothing was merged into `integration/hidden-atlas`, `work` or `main`. Nothing was deployed or force-pushed.
- **No new scope.** No new investigation, line of inquiry, XP, reward, quest, relic or asset was added. `package.json` and the lockfile are unchanged.
- **Comparison builds.** Each was built from `git archive` and served by `vite preview` on 127.0.0.1:
  - `f94f496` (the published milestone);
  - `81cb34d` (the save v5 baseline, with its own tests);
  - `e873e68^` (a real save v4 client).
- **Browser.** Playwright Chromium at `/opt/pw-browsers/chromium`, headless.
  - 2D suites use `--disable-gpu`.
  - 3D suites use SwiftShader (`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`). SwiftShader is a CPU rasteriser, so these runs check wiring and behaviour only. **No GPU or hardware performance is claimed.**

## 2. Defects found and fixed

Each defect was reproduced before it was fixed. The regression tests named here fail on the `f94f496` build and pass on this one (§4.3).

### D1 · Save status did not reflect durable state (f94f496)

- **Symptom.** After a refused notes write, the board said "Not saved". A later ordinary autosave stored the same notes, but the board kept saying "Not saved". Status was set from the last button press, not from storage. INVESTIGATION_IMPLEMENTATION_REPORT.md §4 had listed this as a limitation.
- **Fix (`App.tsx`).**
  - The App now records which notes the slot holds after every confirmed write. This covers notes writes and every gameplay write, since all gameplay writes go through one wrapper.
  - The status is derived by comparing those notes with the notes on screen. "Saved" means storage holds what the board shows.
  - A write refused as a `conflict` (the slot was changed by another writer) marks the stored notes as unknown. The board then never claims "saved" for that tab.
- **Status text (`investigationUi.ts`).** "Not saved. The latest notes are kept in this tab only until a save succeeds: storage refused the write, this tab does not hold the save, or the expedition has no checkpoint yet."
- **Tests.**
  - `test-investigation-qualification-browser.mjs` Q1: refuse, then autosave, then "saved".
  - Q3: a refused edit is carried by the next successful write.
  - Q4: a conflict is never overwritten and never reported as saved.

### D2 · Lost update between edits in one task (f94f496)

- **Symptom.** Two board actions dispatched before React re-rendered, such as two *Set aside* clicks, each computed from the same render-time notes. The second overwrote the first. On f94f496 the save held `open,set_aside` while the screen showed `set_aside,set_aside`.
- **Fix.**
  - `commit` now takes an updater, `(current) => EditResult | InvestigationState`.
  - The App applies it to a ref that is updated synchronously, then writes the result.
  - Every component (`InvestigationWorkbench`, `EvidenceBoard`/`HypothesisRow`, `InquiryPanel`) passes an updater. No component passes a render-time copy.
  - `commitNotice` gives one notice format for every action.
- **Tests.** Q2 covers two *Set aside* clicks in one task, and Reopen + Delete then Set aside + Confirm delete in one task. Screen and save must agree.

### D3 · Stale notes written by a same-task flush (f94f496, found by this pass)

- **Symptom.** An edit followed in the same task by `beforeunload`/`pagehide` flushed the snapshot rendered *before* the edit. That replaced the notes the edit had just stored.
- **Fix.** The App's write wrapper always attaches the latest notes from the synchronous ref, whatever snapshot it is given.
- **Test.** Q5 (Pause → Journal → *Set aside* + `beforeunload` + `pagehide` in one task).

### D4 · Keyboard focus dropped to the document (f94f496, found from the 3D entry point)

- **Symptom.** Several actions removed or disabled the focused control, which sent focus to `<body>`:
  - recording a hypothesis (clearing the field disables *Record*);
  - *Delete* and *Confirm delete*;
  - removing a card or connection;
  - proposing a connection;
  - a verified test.
- **3D forest consequence.** With focus outside the Journal, Escape reached the game's pause handler. That opened *Expedition paused* over the Journal instead of closing it. The new entry-point suite showed this; the 2D Home flow hid it because Home has its own Escape handler.
- **Fix.**
  - `restoreFocus` (`investigationUi.ts`) moves focus to a stable target after render. A control that has just been disabled counts as lost focus.
  - The targets are:
    - the hypothesis field after recording;
    - the Connect heading after propose, remove or cancel;
    - the Comparison-table heading after removing a card;
    - *Confirm delete*, then *Keep*, then *Delete*;
    - the row's *Revise* after editing;
    - the section heading after deletion;
    - the conclusion after a verified test.
  - Swapped button groups now have keys, so React never reuses a removed button as a different action. Before this, *Cancel* became *Set aside* and kept focus.
- **Tests.** Q7 covers every transition. The entry-point suite E1 closes the Journal with Escape after recording.

### Accessibility fixes (f94f496)

- **Generic elements with `aria-label`.** `aria-label` sat on generic `<span>` separators ("and", "confirms") in four places. The separators are now `aria-hidden`, with visually hidden `.hj-sr` text.
- **Toggle names.** The table toggle's accessible name changed with its state ("Place … on" / "Remove … from"). It is now "On table: ‹title›", with `aria-pressed` and visible "+ On table" / "✓ On table". This keeps label-in-name, and the state is not announced twice.
- **Character counts.** Counts were not tied to their fields. They now read "n of max characters" and are linked with `aria-describedby`.
- **Touch targets.**
  - Board view buttons and row actions were 40 px, below the project's 44 px rule (UI_DESIGN_SYSTEM.md §§13–14). They are now 44 px. `.hj-seg__btn` is shared with the Missions filter, which also grows to 44 px.
  - Inline small record links were 23 px. They are now at least 24 px (the WCAG 2.5.8 inline exception).
  - The mobile assertion in `test-investigation-browser.mjs` is **stricter**: 44 px instead of 40 px, and it now covers every board button, select and text field.

### Test fallout from save v6 (f94f496)

`test-expedition-3d-browser.mjs` was not run in the previous pass. It still expected the v5 fixture to be byte-identical after load. The assertion now requires exactly the v5→v6 migration (§4.2).

## 3. Pre-existing browser failures (confirmed against the baseline)

Every failure below also happens on `81cb34d` with that commit's own test files. Fixes were made only where the cause was confirmed. No assertion was removed or loosened.

| Suite | Cause | Classification | Change |
|---|---|---|---|
| `test-silent-meridian-browser.mjs` (dev) | Saved `quests.states` gained `quest_basin_convergence: 'locked'`, so the plot-integrity `deepEqual` failed. `createSavePayload` omitted the *locked* Threshold and Sanctuary quests, which are rebuilt from campaign progress on load. The Chapter 6 change (`e873e68`) added the final quest, also rebuilt on load (`reconcileSanctuaryQuest`), but not to that omission. | **Product defect**, introduced in e873e68 | `App.tsx` also omits a *locked* final quest. Non-locked states are still written. No reader needs the locked key: it only checks for `'completed'`. |
| same | The next step waited for a "Skip Cinematic" button. cd9832b renamed it "Skip [Esc]". | Stale test selector | Selector updated in two places, with a comment. |
| `test-responsive-browser.mjs` (preview) | cd9832b renamed the settings sheet "Settings" with a plain "Close" (was "Graphics & World Settings" / "Close Settings"). Next, `.puzzle-feedback` was asserted, but 29f5eda moved the hint into a field note (`.puzzle-live .mech-note--hint`). | Stale test selectors | Names and selector updated. The dialog name is now matched **exactly**. |
| `test-last-sanctuary-browser.mjs crossVersion` (needs a served v4 build) | The shared `continueOwner` helper waits for Home, an ending or a recovery alert. The waiting tab shows a `role="status"` notice, so the helper timed out. It has been `role="status"` since b42ba55. | Test defect | `setup(..., { waiting: true })` skips that wait for the waiting tab. The test then calls `continueOwner` after the old owner closes. |

## 4. Verification

### 4.1 Static and Node (final tree)

| Check | Result |
|---|---|
| `npx tsc -p tsconfig.app.json --noEmit --incremental false` | pass |
| `npx tsc -p tsconfig.node.json --noEmit --incremental false` | pass |
| `npm run lint` (oxlint) | pass, no findings |
| `npm run build` | pass. The existing chunk-size warning remains. |
| `git diff --check` | pass |
| 14 Node suites (atlas-journal, basin-convergence, campaign-continuity, expedition, explorer, forbidden-threshold, investigation, last-sanctuary, phase1, phase2-stabilization, phase2, phase3, save-compatibility, silent-meridian) | all exit 0. The "Could not decode the save" lines come from the suites' own damaged-save cases. |
| `test-save-compatibility.mjs` with `TIDELINE_V4_ROOT` (`e873e68^`) and `TIDELINE_V5_ROOT` (`81cb34d`) | pass. The real v5 reader refuses v6 envelopes without writing. |

`test-save-compatibility.mjs` has a new group, "refused, conflicting, overlapping and stale notes writes". It checks:

- quota and interrupted notes writes leave the bytes untouched, and the next write succeeds;
- a notes write keeps the latest gameplay snapshot;
- a slot changed underneath is refused as `conflict` for notes and gameplay writes alike;
- after New Expedition, the replaced writer can no longer write notes, and the new slot starts with none;
- a released writer cannot write.

### 4.2 Browser

| Suite (server) | Result |
|---|---|
| `test-investigation-qualification-browser.mjs` (new, preview) | **9/9 pass** on the final build (Q1–Q9, §4.3). Forced-colour captures are in `qa-artifacts/investigation/`. |
| `test-investigation-browser.mjs` (preview, with `TIDELINE_V5_URL` = real `81cb34d` build) | **12/12 pass** on the final build. This includes the real v5 owner handing off to v6, then refusing the v6 save with notes and never writing. |
| `test-investigation-entry-points-browser.mjs` (new, dev, SwiftShader 3D) | **4/4 pass, twice**: 3D forest, Sunken Water Gate, Whispering Aqueduct, Last Sanctuary interior (`mode-3d` asserted). Before the D4 fix, the forest case failed: Escape after recording opened Pause instead of closing the Journal. |
| `test-silent-meridian-browser.mjs` (dev, SwiftShader) | **6/6 pass**: live placement, traversal, early gate and reduced motion, touch, Reservoir launch, framing |
| `test-responsive-browser.mjs` (preview, SwiftShader) | **pass**: 3 2D placements, forest HUD at 5 sizes, Aqueduct touch puzzle at 5 sizes |
| `test-last-sanctuary-browser.mjs crossVersion` (preview + real v4 build on 3386) | **4/4 pass**: the v4 owner hands off to v6; the v4 reader refuses the `epilogue_pending`, `credits_pending` and `seen` ending saves byte-identically, then the current build resumes each |
| `test-expedition-3d-browser.mjs` (dev, SwiftShader) | **pass** after one fix. It still asserted the v5 fixture was byte-identical after load, but f94f496 made loading migrate it to v6. The assertion now expects exactly `{...fixture, version: 6}`: the migration may change nothing else. |
| `test-atlas-integration-browser.mjs` (preview, with v4 build) | pass |
| `test-expedition-browser.mjs` (preview) | pass |
| `test-save-handoff-recovery-browser.mjs` (preview) | pass (8 checks) |
| `test-reliable-launch-browser.mjs` (preview; includes SwiftShader 3D) | pass (9 checks) |
| `test-campaign-continuity-browser.mjs` (preview) | pass (3 checks) |
| `test-last-sanctuary-browser.mjs postgameReset lifecyclePuzzle storage crossVersion ending skipEnding flat direct early` (preview + dev + v4 build) | pass (12 checks) |
| `test-multitab-save-integrity-browser.mjs` (preview) | **Intermittent.** On the final build, 2 of 3 runs passed all 9 checks. The other timed out in scenario D, waiting for the replay's "Pathway Awakening Complete!" card after the lock hand-off; A–C had passed. The f94f496 build passed its one run. The changed code (notes payload, status, focus) is not on that path, and the failure did not recur. The cause is unexplained. |

### 4.3 The regression tests catch the published defects

I ran the qualification suite against the `f94f496` build (port 3385) with each scenario isolated:

| Scenario | f94f496 | this build |
|---|---|---|
| Q1 status follows storage (D1) | **fail** | pass |
| Q2 overlapping same-task edits (D2) | **fail** | pass |
| Q3 refused edit carried by next write | pass | pass |
| Q4 conflict never overwritten or "saved" | pass | pass |
| Q5 same-task edit + pagehide flush (D3) | **fail** | pass |
| Q6 reload; New Expedition clears notes | pass | pass |
| Q7 focus after replaced controls (D4) | not comparable: stops at the renamed toggle selector. A separate probe on f94f496 found focus on `<body>` after *Delete* and *Confirm delete*, and after *Record* | pass |
| Q8 concealment and semantics | **fail** (unlinked counters) | pass |
| Q9 forced colours | fail (renamed toggle selector only) | pass |

Q3, Q4 and Q6 passing on f94f496 is the expected result. Those behaviours were already correct and are now guarded.

## 5. Priority-by-priority findings

1. **Save v6, immediate writes and autosave.**
   - **Migration.** A v5 load is rewritten once as v6 under the lock. The Node and browser checks pass, including real v4 and v5 clients.
   - **Write paths.** Notes writes amend only the `investigation` field on the bytes this writer last stored. Gameplay writes now carry the latest notes too (D3).
   - **Status.** Status text is derived from confirmed storage (D1).
   - **Behaviours exercised:** overlapping edits (D2), failed writes and recovery, conflict, stale writers after replacement, New Expedition reset, and reload.
   - **Ownership loss.** Losing the lock in a live tab (a trusted `pagehide` into the back/forward cache) was not reproduced in the browser. It is covered at session level: a released or replaced writer returns false and writes nothing.
2. **Entry points.** Each was opened in the real game under SwiftShader 3D, and each edit was confirmed in storage:
   - the 3D forest (J);
   - the Sunken Water Gate temple (reached by walking to the ruin and pressing *Descend*, then J);
   - the Whispering Aqueduct restored from its checkpoint (J);
   - the Last Sanctuary interior in `mode-3d` (*Journal [J]*).

   Temple and Sanctuary checkpoints were unchanged by the notes writes. Both temples need their entry cinematic skipped before J is accepted, which is existing behaviour.
3. **Existing failures.** Root-caused and fixed (§3).
4. **Accessibility.** Focus, names, concealment, targets and forced colours were fixed or verified in Chromium (§2, Q7–Q9).
   - **Concealment.** Checked across the journal markup and attributes in all three views. A locked record's id, description and significance never appear.
   - **One title overlap.** The title "The Last Sanctuary" appears, but only as the place name in an *unlocked* record's location ("The Last Sanctuary · Record Gallery"). It is not the locked record.
   - **Unverified:** screen readers (NVDA, JAWS, VoiceOver, TalkBack), real Windows High Contrast (only Chromium's `forced-colors` emulation was used), physical touch devices, Safari and Firefox.
5. **Version handoff.**
   - v4 → v6: real `e873e68^` build.
   - v5 → v6: real `81cb34d` build.
   - Old clients refuse v6 without writing: Node with real readers, and browser for v4 endings and v5 notes.
   - Campaign and ending states covered: partial Chapter 5, completed campaign with all three ending phases, Silent Meridian chart, Aqueduct mid-checkpoint and Sanctuary console checkpoint.
6. **Full suite.** §4. No GPU hardware qualification is claimed.

## 6. Remaining failures, risks and unverified areas

- **Not run this pass:**
  - `test-explorer-browser.mjs`: every preset timed out at 1–7 FPS under SwiftShader in the previous pass. It does not touch the changed code.
  - `test-aqueduct-browser.mjs`, `test-forbidden-threshold-browser.mjs`, `test-atlas-materials-browser.mjs`.
- **Intermittent multi-tab failure.** One unexplained timeout in `test-multitab-save-integrity-browser.mjs` scenario D (§4.2). It passed on the two runs that followed.
  - `test-last-sanctuary-browser.mjs` `gallery`, `gallery3d`, `world`, `basin`, `faults`, `galleryTouch`.
- **Escape while focus is outside a Journal.** The game's pause handler still opens *Expedition paused* over an open modal Journal when focus has left the dialog. The board no longer lets focus leave (D4). The handler itself predates this work and was not changed.
- **Ownership loss in a live tab.** Not reproduced in the browser (§5.1).
- **Downgrade.** Once a slot is v6, v4 and v5 builds refuse it. Rolling the deployment back blocks play until v6 returns. No data is lost.
- **Fixtures.** Campaign states are rebuilt from the game's own restore logic, not from a played-through campaign.
- **Hardware and assistive technology.** No GPU timing, screen reader, physical device, Safari or Firefox run.
- **SwiftShader.** 3D results show the wiring and behaviour work. They say nothing about frame rate or appearance on real GPUs.

## 7. Files changed in this pass

- **Source:**
  - `src/App.tsx`: durable status, latest-notes ref, write wrapper, updater commits, final quest omitted while locked;
  - `src/game/investigation/investigationContext.ts`: `InvestigationEdit`, `CommitOutcome`, `commitNotice`;
  - `src/components/journal/EvidenceBoard.tsx`, `InvestigationWorkbench.tsx`, `InquiryPanel.tsx`, `investigationUi.ts` (`restoreFocus`, status text);
  - `journal.css` (44 px targets, 24 px inline links).
- **Tests (new):**
  - `test-investigation-fixtures.mjs`, the shared fixtures;
  - `test-investigation-qualification-browser.mjs`;
  - `test-investigation-entry-points-browser.mjs`.
- **Tests (changed):**
  - `test-investigation-browser.mjs`: the new toggle name, and stricter 44 px targets;
  - `test-save-compatibility.mjs`: the new write group;
  - `test-silent-meridian-browser.mjs`, `test-responsive-browser.mjs`, `test-last-sanctuary-browser.mjs`: §3;
  - `test-expedition-3d-browser.mjs`: the exact v5→v6 migration.
- **Docs:** this report, CONSOLIDATED_IMPLEMENTATION_STATUS.md and UI_DESIGN_SYSTEM.md §15.1.
- **Captures:** `qa-artifacts/investigation/forced-colors-*.png` (new). The existing desktop and mobile board captures were regenerated with the new toggle labels.
