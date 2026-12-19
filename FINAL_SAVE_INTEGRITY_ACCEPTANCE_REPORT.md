# TIDELINE · Final save integrity acceptance audit

14 December 2026 · HirenMP/tideline · work

**READY AFTER LIMITED FIXES** for a source-only commit. Migration works for the supported fixtures and protects a successfully migrated slot against the actual GitHub client. Two pre-migration losses are reproducible. The current recovery screen can lose access to the original after a failed migration, and export is lossy for a narrow class of corrupt strings. No release is approved.

## Scope and baseline

Local HEAD and GitHub `refs/heads/work` both resolved to `b42ba55e2b4713570eba4c212299b71bb5c05d15` using `git rev-parse HEAD` and `git ls-remote origin refs/heads/work`. The candidate is the uncommitted checkout at /workspace/tideline-work. The initial index was empty of changes. The full tracked diff comprised 24 files, 1,366 insertions and 166 deletions. Sixteen more files were untracked. The inventory below excludes this audit.

Reviewed SAVE_INTEGRITY_REMEDIATION_REPORT.md, CHAPTER_6_FINAL_PUBLICATION_REVIEW.md, FOREST_BASIN_CAMPAIGN_COMPLETION_REPORT.md and PROJECT_MASTER_PLAN.md alongside the working diff and new source. Prior pass claims were treated as leads. Local-only copies under /tmp/accept.JU8rAI used the installed dependencies. The candidate came from `git ls-files -co --exclude-standard -z` and the older build from `git archive HEAD`. Both were built from source. Chromium routed old-page requests to that older production preview while keeping the current preview origin, partition, key and lock. Two independent localhost ports alone would not test shared storage.

## Findings and actions

| Severity and scope | Evidence | Acceptance action |
|---|---|---|
| High · deployment, legacy writer | An already running GitHub owner can discard the only copy of Gallery progress before v5 gets its first grant. Even a normal close can flush. | Use the staged rollout and backup precautions below. No change to the current reader can guarantee protection before it runs. |
| High · source recovery | A denied migration releases ownership. An old owner then destroyed ending proof. SaveSessionGate.tsx ExportSave reads the live key on click. The previously validated string is no longer available through the UI. | Retain the failed migration input in memory and offer a clearly distinguished export of that original even if another owner changes the slot. Warn about older tabs. Retry must reread under lock and must never restore stale bytes automatically. Add a real-client regression for this race. |
| Medium · source export | Ordinary UTF-8 exports passed. A malformed UTF-16 string containing a literal lone high surrogate U+D800 remained intact in Chromium storage but downloaded as U+FFFD. Blob string conversion loses that unit. | Preserve exact code units in an explicitly identified lossless fallback for malformed text. Test recovery by comparing code units. Keep ordinary JSON downloads unchanged. |
| Medium · compatibility hardening | App autosave dropped an extra future_station value appended to the five known Gallery records. The ending remained intact. The closed-object checks do not cover every array element. | Reject unknown Gallery record IDs before permitting writeback or preserve them losslessly. Require future writers to bump the envelope for new semantics. This example is outside the documented v4 vocabulary. |
| Medium · campaign UX | Journal archive opens EndingBook without a save callback. Playback there cannot advance a still-pending first presentation. Room restoration feedback remains partial. | Retest pending archive access and post-release cues before deployment. No evidence of a second reward. |
| Low · prior review | Music cue gain follows effects volume. The enumeration suite asserts the combined partial count. | Verify independent audio gain and pin both partial counts in a future regression. |
| Critical · rights, high · qualification | The build includes unresolved artwork and the licensed explorer is missing. | Hold distribution and live 3D sign-off. See publication table. |

### Boundary demonstrated with the GitHub build

1. **Old owner first, solved M2.** Held the real old 300 ms callback, loaded the current page and confirmed its waiting state. Before releasing the callback the v4 slot contained roots, spill, lower, cap, basin and a solved board. The old autosave removed records and board while retaining in_progress. On handoff v5 migrated that diminished state. The UI sent the player back to the entrance at 2,550 XP. This is silent rollback before protection.
2. **Quota failure, M3.** Injected QuotaExceededError only in the new page. The blocked page left the original v4 string identical. The unmodified older client then acquired ownership, wrote v4 without records or ending and retained final_chapter completed. Current Retry rejected the contradictory save and mounted read-only recovery. This is proof loss by the second writer. A completion flag alone cannot reconstruct it.
3. **Old owner after release.** Captured its actual timer and registered pagehide handler. Invoked the handler with a simulated trusted-event argument to exercise release while keeping the document alive. After v5 migration, replayed the captured callback and dispatched beforeunload. Zero old setItem calls and identical v5 text. This is a lifecycle injection, not a native back/forward-cache test. The ordinary tab-close and old-reader paths were tested separately.
4. **Closing Chromium mid-migration.** Two persistent profiles seeded with indented v4 ending data. Paused JavaScript by CDP immediately before or after the native setItem, sent Browser.close, then reopened each profile and read storage before app startup. Before the call, the original v4 string matched exactly. After the call, v5 deep-equaled the source with only version changed. Relaunching the game in each case yielded v5, the same pending ending and 2,550 XP. These are browser shutdowns, not power-loss or disk-corruption tests.

**Mitigation.** Back up the existing origin's raw slot before allowing old clients to play or flush, including before closing a known stale owner. An independent backup is essential if the current UI cannot safely acquire the lock. Retire old entry points and caches, coordinate a single-client upgrade, verify the v5 checkpoint and retain the original separately. Pause migration on storage errors. Avoid rollback to a v4-only build. A future bridge can warn and protect cooperative sessions. Previously distributed code cannot be changed remotely. No recovery screen can recreate evidence already overwritten before observation.

## Validation and ownership

- saveSession.ts reads after the exclusive Web Lock grant. saveManager.ts validates the source and the proposed envelope, then replaces tideline_forest_save_v2 synchronously without clearing it. Migration reserializes parsed JSON, so successful upgrades preserve supported values rather than original whitespace. A failed native write leaves the source string intact. V5 reacquisition skips migration.
- The gameplay writer requires a held session and compares the exact prior string before replacing. Released writers fail. Failed reads, invalid input, unavailable locking and unsupported versions do not authorize a fresh game. Only a confirmed missing key allows initialization. Recovery releases before unmount to disable cleanup writes. A queued owner loads the durable slot again.
- This contract applies to cooperating clients. The compare and write are separate calls. Migration relies on the lock. Standalone saveGame and clearSave helpers are outside session ownership and have no production callers in src. There is no guarantee against external writers, deletion, eviction or a deliberately constructed internally consistent fake save.
- The compatibility suite exercised five envelopes times three presentation phases, repeated grants, partial Gallery, draft board, M2 release, future fields and versions, malformed input, read denial, quota, failed writes, conflict and stale ownership. V1–v3 terminal combinations are synthetic compatibility cases. The executable historical comparison was v4.
- A separate 55-case mutation sweep accepted zero damaged terminal candidates. Cases removed required progress or records, changed ending values, supplied bad Basin rotations, removed prerequisites or relics, added a future field or raised the version. The Basin validator needs all seven rotations, a valid simultaneous solution and the five records. A solved M2 board alone does not grant the ending.
- Limits of that finding matter. Omitted earlier tile rotations ps01, ps11, ps22, ps33 and sc21 can use board defaults if the recomputed earlier puzzles still solve. A fixture retaining the complete final proof, Chapters 2 and 3 complete and the last two relics loaded even with Chapter 1 marked locked and earlier quest lists empty. It retained living_water. This is incomplete historical consistency checking. It did not produce an ending from missing final proof. Review legacy reconciliation before imposing stricter historical checks.
- Read-only export matched malformed JSON containing a wave emoji and a future-version Unicode payload before and after refresh. The original slot stayed intact. The lone-surrogate counterexample above is distinct from an escaped JSON sequence. Export covers readable stored text only, excluding unsaved moves. It cannot bypass denied reads. A fresh 350×440 touch probe with every save write denied reached Retry saving and Leave unsaved, then read-only recovery.

## Campaign evidence

The six chapters have progression and restoration coverage. Full end-to-end playability remains unverified. This was a set of connected regression segments and seeded checkpoints. No uninterrupted new-game-to-credits run or live 3D run was performed.

| Segment | Fresh evidence and limits |
|---|---|
| 1 · Sunken Gate | Phase 1 movement, collisions and puzzle logic plus early campaign access checks. No complete manual Chapter 1 traversal. |
| 2 · Whispering Aqueduct | Node mission, branching, corrupt-field repair and checkpoint coverage. The live temple journey requires the unavailable model. |
| 3 · Silent Reservoir | Dossier, gating, reward, replay and Chapter 4 handoff in Chromium. The 1,550 XP checkpoint survives transfer. |
| 4 · Forbidden Threshold | Physical 2D route, connector, Sentinel Bypass, checkpoint reload, failed reward, retry, replay and Journal. |
| 5 · Last Sanctuary | 2D handoff, early doors and direct access, route, two checkpoints, service feed, replay, Counterseal, Journal and Gallery gate. |
| 6 · Gallery through Basin | 350×440 touch and 2D route, station reloads, retreat, records, checkpoint write retry, hints, disjoint flows, undo, restart, reload, ownership and atomic release. The independent solver suite counted 13,598 / 2,650 / 134 / 2 layouts reaching zero / one / two / three outlets across all 16,384 possibilities. |

The ending assertions compare the complete ordered relic array to the entry fixture, verify living_water, 2,550 XP, level 9, one final site and one each of the five Gallery Journal entries plus the Crossing Record. The inventory comprises Verdant Sluice Talisman, Prism of Still Waters, Core of the Deep Cistern, Tributary Warden's Seal and Sanctuary Counterseal. See the fresh ending and cross-version results below.

The Gallery note and the Crossing Record explicitly keep the central return sealed and dry. Seli's count and Nera's order remain authoritative. The optional Silent Meridian alignment suite covers all 64 alignments. Its survey line still has no marked endpoint at 315° northwest. No global expansion was started.

## Fresh verification log

Node 24.22.3, Chromium 156.0.8078.79 on Debian. Commands ran in the candidate copy unless specified. Local previews used the same installed dependency tree. The first HTTP readiness probe exited 7 while servers were starting. The next probe succeeded before browser tests. No failed assertion was removed or relaxed.

```sh
export TIDELINE_DEV_URL=http://127.0.0.1:3351/
export TIDELINE_TEST_URL=http://127.0.0.1:3352/
export TIDELINE_V4_URL=http://127.0.0.1:3353/
export TIDELINE_V4_ROOT=/tmp/accept.JU8rAI/old
# npm run build ran in both trees. Server commands ran in separate processes.
npm run build
npm run dev -- --host 127.0.0.1 --port 3351 --strictPort
npm run preview -- --host 127.0.0.1 --port 3352 --strictPort
# GitHub tree
npm run preview -- --host 127.0.0.1 --port 3353 --strictPort
# Candidate
node test-basin-convergence.mjs
node test-campaign-continuity.mjs
node test-forbidden-threshold.mjs
node test-last-sanctuary.mjs
node test-phase1.mjs
node test-phase2-stabilization.mjs
node test-phase2.mjs
node test-phase3.mjs
node test-save-compatibility.mjs
node test-silent-meridian.mjs
npm run lint
npx tsc -p tsconfig.app.json --noEmit --incremental false
npx tsc -p tsconfig.node.json --noEmit --incremental false
# Original checkout
git diff --check
git diff --cached --exit-code
```

All ten Node commands exited 0, including the real v4 reader path. Both TypeScript checks, lint, both production builds and both Git checks exited 0. Expected diagnostics included intentionally malformed JSON, initialization deprecation and the Vite large-chunk warning.

### Chromium commands

Mixed-renderer files were streamed as scoped subsets. The continuity selector includes 2D only. The launch and responsive selections omit model-dependent paths. No source file was edited.

```sh
node test-forbidden-threshold-browser.mjs fresh connector faults
node test-last-sanctuary-browser.mjs early direct faults flat
node test-last-sanctuary-browser.mjs galleryTouch gallery basin
node test-multitab-save-integrity-browser.mjs
node test-save-handoff-recovery-browser.mjs
bash -o pipefail -c "sed \"s/\\['3d', '2d'\\]/['2d']/\" test-campaign-continuity-browser.mjs | node --input-type=module"
bash -o pipefail -c "(head -n 82 test-responsive-browser.mjs; tail -n 3 test-responsive-browser.mjs) | node --input-type=module"
bash -o pipefail -c "(head -n 194 test-reliable-launch-browser.mjs; tail -n 3 test-reliable-launch-browser.mjs) | node --input-type=module"
node test-last-sanctuary-browser.mjs ending skipEnding
node test-last-sanctuary-browser.mjs crossVersion storage
set -o pipefail
sed -n '1,142p;209,222p;244,251p;285,287p' test-reliable-launch-browser.mjs | node --input-type=module
```

All 11 Chromium invocations exited 0 on the first test run. The PASS-line counts in command order were 3, 4, 3, 9, 8, 2, 3, 4, 2, 5 and 2. These overlap in the launch subsets. No assertion failures or suite retries. Retry operations inside the tests were intentional.

- Nine ownership and eight handoff cases covered simultaneous startup, lifecycle flushes, stale observers, one reward, rejected writes, absent Web Locks, failed and repeated reads, inaccessible storage through refresh, unsupported input, missing key, rejected lock and closure after grant.
- The ending cases passed the inventory, XP, level, outcome and Journal assertions above through pending reload, skip, credits, seen, replay, return to exploration and Journal replay. The 2D continuity, placement, keyboard, short touch viewport, WebGL-disabled fallback and early dossier selections passed.
- The GitHub owner wrote v4 while the new client waited. Once upgraded, the GitHub reader rejected v5 at epilogue_pending, credits_pending and seen. Retry and lifecycle events left the text identical. The new client resumed each phase. Persistent quota survived repeated attempts and refresh without overwriting the original. Exact export, restored access, retry and recovery from failed ending transitions passed.
- The independent race download matched the exact failed input before the old client wrote. After its write the same page downloaded the replacement with no ending. This is the basis for the high-severity source finding. All diagnostic scripts completed normally, including the observations of loss.

### Independent probes

Additional harnesses ran outside the repository in the temporary audit directory. Their names below identify this run. These are session-local diagnostics, not permanent repository tests. Observation scripts can exit successfully when they reproduce data loss.

| Command | What was measured |
|---|---|
| node matrix.mjs | 55 terminal mutations plus optional earlier rotations and contradictory history using readGameSave and restoreCampaignProgress |
| timeout 110 node close.mjs | Persistent Chromium profiles, CDP write boundary, browser close and restart |
| node probe.mjs | Two Unicode downloads across refresh, unknown record normalization, quota followed by old ownership, delayed legacy flush after release |
| node m2.mjs | Real pre-upgrade v4 autosave while v5 queued |
| node race.mjs | Export from the same blocked page immediately before and after the older client wrote |
| node unicode.mjs | Literal malformed UTF-16 round trip from storage through the download stream |
| node fresh.mjs | Remediation report's additional fresh-game touch probe rerun against this build |

## Publication assessment

| Scope | Decision | Conditions |
|---|---|---|
| Source-code publication | Hold pending limited fixes | Keep the original available during failed migration, fix corrupt-text export and guard unknown Gallery records. Re-run the failing scenarios and existing regressions. Obtain explicit approval for a code-only change. Publishing this entire repository would also expose its assets. |
| Public game deployment | Blocked | Resolve rights, mitigate mixed versions, test the recovery and rollout plan, complete live renderer switching and a continuous six-chapter journey with authorized assets. Check the pending Journal flow and restoration feedback. |
| Asset redistribution | Blocked for this bundle | The candidate build contains both Stork and Forgotten Valley. Clear the unresolved items below. |
| Commercial release | Blocked | Obtain documented commercial and redistribution rights, resolve conflicting evidence and complete deployment qualification. |

The detailed attribution inventory remains in FOREST_BASIN_CAMPAIGN_COMPLETION_REPORT.md. This acceptance check did not grant or reinterpret rights.

- public/assets/models/explorer_base.glb is absent. The register references Three.js Soldier and Adobe Mixamo with raw redistribution restrictions. No retrieval or substitution. No live 3D, 2D↔3D, full Aqueduct or Silent Meridian browser pass is claimed. Node engine tests and WebGL failure handling cannot establish those results. Cross-browser, hardware, physical touch and screen-reader coverage remain open.
- public/assets/models/wildlife/stork.glb has conflicting register Apache-2.0 / MIT, ROME README Apache-2.0 and model-specific CC BY-NC-SA 3.0 evidence. No grant selected. Confirm creator, conversion lineage, edits, attribution, commercial permission and share-alike obligations.
- src/assets/environments/forgotten-valley.png, four tree impostors, public/favicon.svg and public/icons.svg lack verified provenance or applicable grants. Keep derivative captures out of distribution until cleared.
- Verify the 66 Poly Haven candidate mappings, six converted forest assets and original Quaternius pack versions against the inventory. Preserve applicable Basis Universal Apache-2.0 and Three.js MIT notices. Resolve stats-gl notice completeness and the React Three Rapier MIT wrapper versus Apache-2.0 runtime distinction. Existing credits do not establish permission.

## Preservation and inventory

The original tracked diff SHA-256 was `0d9cf60d3fbb6b975b9441525b14ae2382f0c77120cec906a6fd1f4d38ec954f`. The index, byte hashes of all 309 original tracked and non-ignored untracked files and the full diff were rechecked. Only this report was added to the checkout. No implementation edit, staging, commit, merge, push or publication.

Initial `git status --short -uall`

```text
 M src/App.tsx
 M src/components/SaveSessionGate.tsx
 M src/components/puzzle/Puzzle.css
 M src/components/puzzle/PuzzleBoard.tsx
 M src/components/puzzle/PuzzleTile.tsx
 M src/components/quest/QuestJournal.tsx
 M src/components/world/SanctuaryPanel.tsx
 M src/data/locations.ts
 M src/game/audioSynth.ts
 M src/game/quests/questData.ts
 M src/game/quests/questManager.ts
 M src/game/quests/questTypes.ts
 M src/game/sanctuary/SanctuaryInterior.tsx
 M src/game/sanctuary/sanctuaryLayout.ts
 M src/game/sanctuary/sanctuaryProgress.ts
 M src/game/save/saveManager.ts
 M src/game/save/saveSession.ts
 M src/game/story/campaignProgress.ts
 M src/game/story/storyData.ts
 M test-last-sanctuary-browser.mjs
 M test-last-sanctuary.mjs
 M test-multitab-save-integrity-browser.mjs
 M test-phase2.mjs
 M test-save-handoff-recovery-browser.mjs
?? BASIN_CONVERGENCE_IMPLEMENTATION_REPORT.md
?? CHAPTER_6_FINAL_PUBLICATION_REVIEW.md
?? CHAPTER_6_PUBLICATION_READINESS_AUDIT.md
?? CONVERGENCE_GALLERY_IMPLEMENTATION_REPORT.md
?? FOREST_BASIN_CAMPAIGN_COMPLETION_REPORT.md
?? SAVE_INTEGRITY_REMEDIATION_REPORT.md
?? public/tideline-notices.txt
?? src/game/ending/Camp.tsx
?? src/game/ending/Credits.tsx
?? src/game/ending/Ending.css
?? src/game/ending/EndingBook.tsx
?? src/game/ending/ending.ts
?? src/game/sanctuary/basin.ts
?? src/game/sanctuary/convergence.ts
?? test-basin-convergence.mjs
?? test-save-compatibility.mjs
```

**READY AFTER LIMITED FIXES**

## Addendum · save v6 for investigation notes (19 December 2026)

This addendum records a later schema change. It does not revise the audit above. Details are in INVESTIGATION_SYSTEM_DESIGN.md §5 and INVESTIGATION_IMPLEMENTATION_REPORT.md.

- **Version and key.** `SAVE_VERSION` is 6 and the key is still `tideline_forest_save_v2`. The single new field is optional: `investigation` (player notes, `version: 1`). It is omitted while empty. It is validated by `readInvestigation`: structural damage is `invalid`, and any newer or unknown value is `unsupported`. The field on a v1–v5 envelope is `unsupported`.
- **Migration.** v1–v5 migrate under the existing exclusive lock as `{...raw, version: 6}`. Nothing is added, and the original timestamp is kept.
- **Older clients.**
  - The real v5 reader (`81cb34d`) and the real v4 reader (`e873e68^`) were loaded from `git archive` trees. Both return `unsupported` for v6, and their `saveGame` leaves the bytes identical (`TIDELINE_V4_ROOT`/`TIDELINE_V5_ROOT` in `test-save-compatibility.mjs`).
  - The old-tab browser exercise in `test-last-sanctuary-browser.mjs` (crossVersion) is written against the v4 build and now expects the current version. It was not re-run here because no v4 preview was served.
- **Note writes.** `SaveSession.writeInvestigation` patches only the notes onto the envelope this writer last stored, using the same compare-and-replace path. It returns false without ownership or before a first checkpoint exists.
- **Residual exposure.** The old-writer boundary is unchanged:
  - A v5 tab that already owns the lock keeps writing v5 until it releases. No notes exist yet at that point, so none can be lost.
  - Once a slot is v6, a v5 or v4 build cannot load it. Rolling back to a v5-only build therefore blocks play rather than losing notes. Keep the backup and staged-rollout precautions above.
