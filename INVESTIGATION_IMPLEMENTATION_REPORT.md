# The Hidden Atlas · Investigation implementation report

Advanced Investigation and Interactive Evidence Board · 19 December 2026 · Development only

## 1. Baseline and branch

- Fetched `origin/integration/hidden-atlas`. It resolved to `81cb34df4dbc7898f65184ba2b840df8575df11e`, the expected checkpoint ("safe expedition lifecycle and unified pause architecture").
- Created `design/investigation-system` directly from that commit.
- The previous working tree (`design/creative-complete`) was clean, and `stash@{0}` is still present. No branch or stash was deleted. Nothing was pushed, merged or deployed.
- `package.json` and `package-lock.json` are unchanged. No dependency was added.
- **Read before changing code:**
  - PROJECT_MASTER_PLAN.md §4.4, CONSOLIDATED_IMPLEMENTATION_STATUS.md, EXPEDITION_LIFECYCLE_REPORT.md, CREATIVE_DEVELOPMENT_HANDOVER.md, JOURNAL_AND_EVIDENCE_IMPLEMENTATION_REPORT.md, UI_DESIGN_SYSTEM.md, ASSET_ATTRIBUTIONS.md;
  - the save manager, save session and gate, App lifecycle and autosave, Journal, catalogue, journal data, story, sanctuary, threshold, ending and observatory modules.
  - No NARRATIVE_BIBLE.md or WORLD_BIBLE.md exists in this tree. Canon was taken from the codex and story data themselves.
- **Baseline before any change:** all 13 existing Node suites passed on Node 22.

## 2. What was built

The design is in INVESTIGATION_SYSTEM_DESIGN.md. In summary:

| Area | Change |
|---|---|
| Logic: `src/game/investigation/investigation.ts` (new) | The versioned notes model (links, hypotheses, verified deductions) with bounded text, validated endpoints, pure edit operations, deterministic normalisation and a reader that separates damaged (`invalid`) from newer or unknown (`unsupported`) data. Defines five deductions with fixed readings, grounded feedback, verbatim basis quotes and follow-ups. |
| Context: `investigationContext.ts` (new) | `InvestigationContext`. Its default is read-only, so any Journal outside a writer-owned expedition cannot edit. |
| Save: `saveManager.ts`, `saveSession.ts` | `SAVE_VERSION` 5 → 6, with the optional validated `investigation` field. Same key. `SaveSession.writeInvestigation` amends only the notes on the last stored envelope. |
| App: `App.tsx` | Notes state from the loaded save. Autosave payload carries them, commits write immediately, and the board is editable only with a loaded save or a started expedition. One provider wraps every Journal mount. |
| Canon links: `journalData.ts` | Three relationships the records themselves state, each with an exact basis sentence. |
| UI: `EvidenceBoard.tsx` (rewritten), `InvestigationWorkbench.tsx`, `InquiryPanel.tsx`, `investigationUi.ts` (new), `QuestJournal.tsx`, `journal.css` | Workbench, Lines of inquiry and Case file. Table pins and view are held by the Journal for the session. Responsive, forced-colours and keyboard handling. |

**Unchanged:**

- XP, levels, relics (still five at completion), quests and missions;
- story progression, prerequisites, `living_water`, the sealed return and the ending;
- Chronicle and ending replay, relic memories, rendering, physics, geography and assets.

## 3. Verification

All commands ran locally in this container on Node 22.23.5 against `vite build` output served by `vite preview` on 127.0.0.1:3382. The browser was Playwright with the bundled Chromium at `/usr/bin/chromium` (linked to `/opt/pw-browsers/chromium`), headless, using `--disable-gpu`. Every browser run used the 2D renderer except where a suite selects 3D itself.

### 3.1 Static and Node

| Check | Result |
|---|---|
| `npx tsc -p tsconfig.app.json --noEmit --incremental false` | pass |
| `npx tsc -p tsconfig.node.json --noEmit --incremental false` | pass |
| `npm run lint` (oxlint) | pass, no findings |
| `npm run build` | pass |
| `git diff --check` | pass |
| 13 existing Node suites: atlas-journal, basin-convergence, campaign-continuity, expedition, explorer, forbidden-threshold, last-sanctuary, phase1, phase2-stabilization, phase2, phase3, save-compatibility, silent-meridian | all pass |
| `test-investigation.mjs` (new) | pass, 10 groups |
| `test-save-compatibility.mjs` with `TIDELINE_V4_ROOT` and `TIDELINE_V5_ROOT` | pass, including the real v4 and v5 readers |

**`test-investigation.mjs` covers:**

- every basis quote is verbatim text of a required, catalogued record;
- every canon-link basis is verbatim;
- the 315° bearing can only verify as unresolved;
- concealment until records are held;
- all four test outcomes;
- link validation: self link, unknown id, duplicate in either order, note bound, 40-link limit, edit and remove;
- hypothesis bounds, citations and status (no "proven" state), revision and the 24 limit;
- idempotent deductions and byte-identical serialisation regardless of edit order;
- the reader's invalid/unsupported split;
- `investigation.ts` code (comments excluded) never references XP, relics, quests, the ending or storage.

**`test-save-compatibility.mjs` changes:**

- The migration loop now covers v1–v6 × three ending phases (18 cases).
- "Newer" fixtures use `SAVE_VERSION + 1`.
- New v6 section:
  - round trip with no rewrite on load;
  - amend-only writes, comparing every non-notes field;
  - no write after release, and none on an empty slot;
  - 8 unsupported and 12 damaged notes envelopes stay byte-identical;
  - with the env roots set, the real v5 reader refuses v6 (with and without notes) and its `saveGame` writes nothing.

`test-expedition.mjs` was updated so a fresh replacement is expected to be v6 and the "future" envelope is v7.

### 3.2 Browser

`test-investigation-browser.mjs` (new). Fixtures are real campaign states rebuilt by `restoreCampaignProgress`. Results:

| # | Scenario | Result |
|---|---|---|
| 1 | Fresh game. The board is read-only and only starting records are shown. Five inquiries are concealed as a count, and no save is created from the Home Journal. | pass |
| 2 | Partial campaign. A v5 envelope migrates to v6 without notes. Locked titles are absent from the shelf, its search, every `aria-label` and the inquiries. | pass |
| 3 | Keyboard only. Tab and Space place records. The canon pair is recognised and nothing is offered to propose. Escape inside a draft keeps the Journal open and the text, and Enter records a hypothesis that saves at once. | pass |
| 4 | Inquiry. The unsupported reading quotes the record. A missing citation gives "Not yet shown". Verifying shows HA-INS-001/002 quotes and Still open. `player`, `quests` and `story` are deep-equal before and after. | pass |
| 5 | Revise, set aside, reload. Hypothesis, proposal and deduction are restored from v6. | pass |
| 6 | Home → Journal → Continue → Pause (P) → Explorer Journal → Reopen → Resume. The same board throughout; the autosave keeps the notes. | pass |
| 7 | Completed campaign. Five inquiries. The 315° bearing rejects the Skyfall Gauge and verifies only as unresolved, appearing under Unresolved questions. `player`, `quests`, `story`, `sanctuary` (ending `living_water`), `threshold` and `silentMeridian` are unchanged, five relics remain, and Chronicle Replay ending is present. | pass |
| 8 | Mobile, 390×844 touch. Tap to place and test. No horizontal overflow, and targets are at least 40 px. | pass |
| 9 | Two tabs. The waiting tab shows only "Only one tab can play", with no Journal or board. After the owner closes, the next owner sees the first tab's note and the bytes are unchanged. | pass |
| 10 | Storage refusal (`setItem` throws). The change stays in the tab, both the status and the notice say "Not saved", and the stored bytes are unchanged. | pass |
| 11 | `{broken`, damaged notes, newer notes and newer envelope each open the matching recovery message and stay byte-identical. | pass |
| 12 | Real v5 build. See §3.3. | see §3.3 |

Screenshots (2× on mobile) are in `qa-artifacts/investigation/`:

- `desktop-workbench.png`
- `desktop-inquiry-verified.png`
- `desktop-casefile.png`
- `mobile-workbench.png`
- `mobile-inquiry-verified.png`

Viewing them exposed two defects, fixed before the final run:

- comparison-card titles rendered white, because the global heading colour override skipped `h4`;
- the shelf search field was missing the notebook input style.

### 3.3 Existing browser suites

Four existing browser suites assert the *current* save version. They hard-coded 5, and now use `SAVE_VERSION` or expect 6:

- `test-atlas-integration-browser.mjs`
- `test-expedition-browser.mjs`
- `test-explorer-browser.mjs`
- `test-last-sanctuary-browser.mjs` (crossVersion, storage recovery and reset)

Legacy *input* fixtures (v4 and v5 envelopes) are unchanged, because they now exercise v4/v5 → v6 migration.

| Suite (server) | Result |
|---|---|
| `test-investigation-browser.mjs` (preview, with `TIDELINE_V5_URL` = real `81cb34d` preview on 3383 routed onto the same origin) | **12/12 pass, twice** on the final build. Scenario 12: a v5 owner hands off to v6, which migrates. The v5 build then waits, refuses the v6 save with notes ("needs a newer … version"), and after `beforeunload`/`pagehide` the bytes are identical. |
| `test-atlas-integration-browser.mjs` (preview) | pass (fresh Home Evidence is read-only, a fresh save is v6) |
| `test-multitab-save-integrity-browser.mjs` (preview) | pass |
| `test-save-handoff-recovery-browser.mjs` (preview) | pass |
| `test-reliable-launch-browser.mjs` (preview) | pass |
| `test-expedition-browser.mjs` (preview) | First run failed on the hard-coded `version,5` assertion; fixed. Then passed, twice, including on the final build. |
| `test-last-sanctuary-browser.mjs ending skipEnding` (preview) | pass |
| `test-last-sanctuary-browser.mjs flat` (dev 3381 + preview) | pass |
| `test-last-sanctuary-browser.mjs postgameReset storage` (preview) | pass |
| `test-last-sanctuary-browser.mjs flat` (preview only, no dev server) | **fail**: timeout after "Walked surface2d". This case needs the dev server for source tracing; it passed when re-run with one (row above). |
| `test-responsive-browser.mjs` (preview) | **fail**, timeout waiting for the "Graphics & World Settings" dialog after the three 2D placement passes. **The baseline fails identically**: `81cb34d` built and served on 3383 with its own copy of the test. Not caused by this change. |
| `test-silent-meridian-browser.mjs` (dev 3381) | **fail**: `quests` deep-equal sees `quest_basin_convergence: 'locked'` in the saved payload. **The baseline fails identically** (`81cb34d` dev server on 3384, its own test). On preview it times out waiting for the dev-only instrumentation, as LIVE_3D_FOUNDATION_REPORT.md also records. Not caused by this change. |
| `test-explorer-browser.mjs` (preview, 3D) | **fail / stopped**: every preset (low → ultra) timed out at 1–7 FPS under software rendering. I stopped the run after 441 s. It is 3D-only and does not touch the Journal or save code changed here. No baseline comparison was made. Its edited `SAVE_VERSION` wait was therefore **not exercised**. |
| `test-last-sanctuary-browser.mjs` crossVersion, gallery, gallery3d, world, basin, faults, direct, early, lifecyclePuzzle | not run (time; crossVersion also needs a served v4 build) |
| `test-aqueduct-browser.mjs`, `test-campaign-continuity-browser.mjs`, `test-expedition-3d-browser.mjs`, `test-forbidden-threshold-browser.mjs`, `test-atlas-materials-browser.mjs` | not run |

## 4. Limitations

- **Accessibility.** Keyboard and touch flows, live-region text and forced-colours CSS were exercised or reviewed. No screen reader (NVDA, VoiceOver), real Windows High Contrast, Safari, Firefox or physical touch device was used.
- **Entry points.** Only the 2D world, Home and Pause Journals were driven. The 3D forest, the two temples and the Sanctuary interior mount the same `QuestJournal` under the same provider, but they were not opened in a browser for this work.
- **Ownership loss inside an open tab.** This was tested at the session level in Node (a released writer returns false and writes nothing), and in the browser as a hand-off on close. A live tab losing the lock while the Journal is open (for example back/forward-cache eviction) was not reproduced.
- **Unsaved state.** After a failed note write the change stays in the tab. A later successful autosave will carry it, but the board keeps saying "Not saved" until the next note action.
- **Table.** The comparison table and the selected view are not saved by design. They reset when the Journal unmounts or the page reloads.
- **Scope.** Five lines of inquiry. They cover the brief's examples (Crossing Allocations vs Seli's Return, Nera's closing order, the sealed central return, safe outlets) plus the bypass and the 315° bearing. Earlier chapters have no deductions yet.
- **Downgrade.** Once a slot is v6, v5 and v4 builds refuse it. Rolling back the deployment blocks play until the v6 build returns. No notes are lost, but a player on an old build cannot continue.
- **Fixtures.** The browser fixtures are rebuilt campaign states, not a played-through campaign. No uninterrupted six-chapter play was performed for this work.

## 5. Proposed follow-up assignment

**"Investigation qualification and chapter coverage"**

1. Drive the Evidence board from the 3D forest, both temples and the Sanctuary interior, with SwiftShader where WebGL is needed.
2. Screen-reader pass (NVDA + Chromium, VoiceOver + Safari) on the three views. Then Windows High Contrast, Firefox and Safari layout, and one physical phone.
3. Add grounded lines of inquiry for Chapters 1–3, using only existing codex text, each with the same verbatim-quote test.
4. Optionally record the last tested reading per inquiry, as a v6-internal `investigation.version: 2` with its own migration, only if players need it.
5. Run the documented staged-rollout exercise for v5 → v6 with a real backup and restore, mirroring FINAL_SAVE_INTEGRITY_ACCEPTANCE_REPORT.md.
