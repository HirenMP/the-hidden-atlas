# The Hidden Atlas · Codex creative integration

14 December 2026 · **TESTED development checkpoint** · Release blocked

## Objective and recoverability

Integrate the creative work while preserving the local Forest Basin campaign, authoritative progression and v5 writer. The original master plan governs scope. See [the implementation matrix](CONSOLIDATED_IMPLEMENTATION_STATUS.md) for plan coverage and gaps.

| Git evidence | Value |
|---|---|
| Original checkout | /workspace/tideline-work on work at b42ba55e2b4713570eba4c212299b71bb5c05d15 |
| Local preservation branch | checkpoint/codex-ch6-v5 at e873e680b1d28e6e9ba37423059cee3d87fba410 |
| Integration branch | integration/hidden-atlas, created from that checkpoint |
| Save fixes, first merge parent | 84091a44079e8462588b3c579047a55bdbe23e3d |
| GitHub design/creative-complete, second merge parent | f081265387f14e5d69cc952d5daa437e6d354e12 |
| Integrated implementation | d68fc3a4eb2d15d48a6d3e13ffeff58d9ed51b64 |
| Review | git diff --stat e873e68 d68fc3a and git diff f081265 d68fc3a |

The starting tree had 24 modified files, 17 untracked files including the acceptance report, no staged changes, no stash entries and no local commits ahead of origin/work. All were preserved before integration. The old origin URL was left in place. The renamed repository advertised work at the baseline, main at afe0a83 and the supplied creative head. I fetched the creative ref directly from https://github.com/HirenMP/the-hidden-atlas.git into atlas/design/creative-complete and checked the full SHA. Both ancestry checks passed. The work ref remains at the baseline. No remote write, main merge, deployment or new campaign.

The prior acceptance report and diagnostic outputs showed passing suites alongside an export race, damaged text conversion and Gallery normalization. I checked these against the current save paths. The creative branch's PROJECT_MASTER_PLAN, CREATIVE_DEVELOPMENT_HANDOVER, ADVANCED_3D_REALISM_REPORT, VISUAL_DIRECTION, UI_DESIGN_SYSTEM, DECISION_LOG and ASSET_ATTRIBUTIONS were reviewed directly. Creative phase reports and QA captures remain historical evidence.

## Reconciliation

A dedicated save commit preceded a local two-parent merge retaining the creative history. The integration diff against the save commit has 199 paths. Four textual conflicts required manual reconciliation.

- **src/App.tsx** keeps Web Lock ownership, recovery, snapshot creation, map eligibility, ceremony and postgame transitions. Home derives progress from the loaded campaign. Its hooks run before the ending return. A pending ending still opens first. Startup retains the existing field and temple restore policy. The Sanctum control reaches Adventure Home.
- **QuestJournal.tsx** uses the creative notebook, search, tabs, Chronicle, mission filters and Evidence. The completed Chronicle restores ending and credits replay without a reward path. It suppresses the Journal shortcut during replay. The earlier fragment is distinguished from the Crossing Record. MissionsPage handles the rewardless finale. Existing cinematic callbacks remain available in the supplying views.
- **PuzzleBoard.tsx and PuzzleTile.tsx** combine the physical panel, key, arrow navigation and flow markers with shared Basin evaluation, cumulative hints, outlet labels, locked wins and validated release callbacks. The CSS merge retained Basin status. No separate renderer progression.
- **AdventureMap, GlobalAtlas and SaveSessionGate** keep navigation scope per session, preserve survey return from dossiers, derive completion from story and isolate read-only preview. Read-only inspection exposes a disabled mission action. The global atlas has no playable continent missions. No invented coordinates for sites 4–6.
- **journalData.ts and catalogue.ts** preserve all 52 earlier display references, append six entries and freeze 58 references by canonical ID. Evidence requires recorded endpoints and source. Locked missions are excluded. No player connections or new persistent fields. Branding, Adventure Home, profile, survey, briefings, HUD, in-world map, Settings, tokens, discovery styling, cinematics, graphics and supporting documents came through the creative history.
- **AssetManager, AncientRuins, stoneWeathering, ForestTerrain, ForestWorld3D and both temples** retain texture caching by folder and repeat. Projected UVs go on cached derived geometry, never the imported source. Three's transformed normal includes its instance scale correction and normal matrix before conversion back to world space. Regional shading follows the gameplay perturbation and priority with soft transitions. Low skips the regional shader extension and added stone weathering in ruins and temples. These are source changes, not measured frame-rate improvements.

## Save and campaign findings

| Finding | Result |
|---|---|
| Failed upgrade followed by old writer | Confirmed. Capture the exact validated input when the migration write fails. Recovery offers separate original and current downloads. A blocked retry retains the first copy and rereads current storage under lock. No automatic writeback of stale input. The original is in memory only and clears on successful acquisition or page loss. Export before retrying, reloading or closing. |
| Corrupt UTF-16 | Confirmed. Ordinary text retains the normal download. When lone surrogates are present, the .utf16-string.json fallback contains a JSON string. Parsing once recovers the exact code units. Tested high, low, adjacent emoji and a browser download. |
| Unknown Gallery IDs | Confirmed. The reader now blocks unsupported IDs before normalization and rejects malformed record lists. V4 and v5 regression inputs remain untouched. |
| Unmigrated v4 | Residual high risk. An older owner can still write a diminished v4 before migration or following a failed upgrade. A completion marker cannot recreate missing proof. Back up before a possible older flush, retire stale entry points, coordinate single-client migration and verify the durable slot. Distributed clients cannot be changed remotely. |
| Migrated v5 | The actual baseline client rejected all three v5 ending phases. The old owner, waiting new tab, retry, repeated reads, disabled locks, rejected writes and handoff checks passed. Storage key tideline_forest_save_v2, version 5, mission, discovery and chapter IDs remain intact. |

The 2D fresh map path solved Chapters 1–3 and entered the southern route. Connected and seeded segments covered Chapters 4–6, handoffs, Gallery reloads, simultaneous Basin supply, Journal, pending phases, skipping, credits, replay and postgame exploration. The exhaustive suite classified 16,384 layouts with two winners. Ending checks preserved living_water, 2,550 XP, level 9, the ordered five-relic inventory, one final site, five Gallery records and the Crossing Record. Seli and Nera remain authoritative, the central return stays sealed and optional Silent Meridian retains its unresolved 315° northwest line. This was not an uninterrupted six-chapter live run.

## Fresh validation

Node 24.22.3 and local Chromium 156.0.8078.79. The earlier acceptance run's isolated git archive of b42ba55 and its built preview supplied the old reader and client. Browser tests route the older preview to the same origin. All commands below passed on their final run. The build includes the large-chunk warning. Expected malformed-save diagnostics and the Phase 3 initialization deprecation remain.

```sh
export TIDELINE_DEV_URL=http://127.0.0.1:3351/
export TIDELINE_TEST_URL=http://127.0.0.1:3352/
export TIDELINE_V4_URL=http://127.0.0.1:3353/
export TIDELINE_V4_ROOT=/tmp/accept.JU8rAI/old
npm run build
npm run lint
npx tsc -p tsconfig.app.json --noEmit --incremental false
npx tsc -p tsconfig.node.json --noEmit --incremental false
for f in test-*.mjs; do case "$f" in *-browser*) continue;; esac; node "$f"; done
git diff --check
git diff --cached --check
git diff --check b42ba55 HEAD
```

All 11 Node suites exited 0. They cover atlas-journal, basin-convergence, campaign-continuity, forbidden-threshold, last-sanctuary, phase1, phase2-stabilization, phase2, phase3, save-compatibility and silent-meridian.

The dev server and previews used npm run dev or npm run preview with --host 127.0.0.1, --port and --strictPort. Port 3353 served the baseline. An intermediate combined build used npm run build -- --outDir /tmp/atlas-run/dist and preview --outDir /tmp/atlas-run/dist on 3354. The commands below group successful checks by preview. The 2D wrapper executes /usr/bin/chromium --disable-gpu with the original arguments. Mixed suites were scoped to existing 2D or fallback cases.

```sh
node test-save-handoff-recovery-browser.mjs
node test-last-sanctuary-browser.mjs crossVersion storage
node test-last-sanctuary-browser.mjs ending skipEnding
node test-last-sanctuary-browser.mjs galleryTouch gallery
node test-last-sanctuary-browser.mjs basin
node test-atlas-materials-browser.mjs
export TIDELINE_TEST_URL=http://127.0.0.1:3354/
node test-multitab-save-integrity-browser.mjs
export TIDELINE_CHROMIUM=/tmp/atlas-run/flat
node test-forbidden-threshold-browser.mjs fresh connector faults
bash -o pipefail -c "sed \"s/\\['3d', '2d'\\]/['2d']/\" test-campaign-continuity-browser.mjs | node --input-type=module"
(head -n 194 test-reliable-launch-browser.mjs; tail -n 3 test-reliable-launch-browser.mjs) | node --input-type=module
export TIDELINE_TEST_URL=http://127.0.0.1:3352/
node test-atlas-integration-browser.mjs
node test-last-sanctuary-browser.mjs early direct faults flat
node test-last-sanctuary-browser.mjs ending skipEnding crossVersion storage
node test-last-sanctuary-browser.mjs basin
node test-last-sanctuary-browser.mjs galleryTouch gallery
(head -n 82 test-responsive-browser.mjs; tail -n 3 test-responsive-browser.mjs) | node --input-type=module
```

The intermediate preview covered navigation, campaign continuity, ownership and launch. After subsequent catalogue, branding and temple changes the main preview was rebuilt and the focused Atlas, Gallery, Chapter 5, Basin, ending, cross-version, storage and responsive checks ran on it. Earlier passes were not counted as full reruns of every suite. The new Atlas test uses real Home, profile, Settings, Journal, Evidence, global and regional maps, briefing return and same-origin v4 overwrite. Coverage includes 350×440 touch emulation and desktop keyboard and mouse. Nine ownership and eight handoff cases passed. SwiftShader compiled and rendered isolated ordinary and non-uniformly scaled instanced stone, with finite UVs, cache reuse and untouched source geometry.

### Failures and retries

- Initial TypeScript checks during the manual merge identified conflict markers, nullable mission rewards and a renamed tile connection variable. Resolved before successful builds.
- Parallel SwiftShader Chapter 4 and 5 runs timed out waiting for a stable Open dossier button. Repeating in 2D with GPU acceleration disabled passed. Hardware latency remains unknown.
- The new Home test initially matched two dossier controls and then attempted a second tab with a single-page Playwright context. Selected the exact back control and created an explicit shared context. The v4 overwrite, original export, corrupt-text export and retry now pass.
- Older tests expected the former map, heading, Journal tabs and direct observer mission cards. Updated navigation and labels to inspect the new controls. The read-only mission action must still be disabled and forced interaction must grant nothing. A stale launch heading and Chapter 5 observer selector failed before correction.
- Two Chapter 5 walks stalled near local grid (657,525) and (655,525) against the stone at (-21,227). Two extra approach points clear its north side. No collision, distance tolerance, timeout or reward assertion was changed. The full four-case Chapter 5 invocation passed.

## Remaining requirements and next assignment

**Blocked for release.** No licensed explorer_base.glb was acquired. Live 3D, renderer round trips, both full 3D temple journeys, real GPU cost, 3D cinematic replay, physical devices, assistive technology, non-Chromium browsers and native lifecycle qualification remain unverified. SwiftShader results do not predict hardware performance. The old client race, possible debounce-window loss and memory-only recovery require rollout safeguards.

No Forgotten Valley artwork was added to a screen or generated build. Its original checkout file remains untouched. Natural Earth geography and brand assets came from the specified branch. The inherited Stork remains unresolved despite the register's Apache/MIT description. ROME's model-specific CC BY-NC-SA evidence still conflicts. No redistribution grant is inferred. Carry forward the completion report's provenance and notice questions for project art, impostors, other models, textures and dependencies. Historical QA outputs are local evidence only.

The matrix lists the remaining pause, startup, high contrast, mapping, discovery and replay work. The archive can replay a record while first presentation is pending without consuming that pending phase. Post-release environmental feedback and independent audio gain remain follow-ups. No new player links, global campaigns, new save fields or multiplayer were implemented.

**Recommended next assignment.** Qualify the existing Forest Basin renderer handoff using an owner-cleared rigged explorer on real hardware. Exercise each temple and Gallery checkpoint in both directions, compare save invariants and record Low and High frame times. Keep deployment on hold.
