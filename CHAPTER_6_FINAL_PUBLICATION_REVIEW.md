# TIDELINE · Chapter 6 final publication review

13 December 2026 · HirenMP/tideline · Forest Basin Campaign

## Executive decision

**C. HOLD.** A real handoff between the proposed build and the current GitHub build destroyed the only usable ending snapshot in an isolated browser profile. The old build took the lock legitimately. After its autosave the proposed build could no longer load the campaign. Do not roll out or roll back across these builds on shared storage. This is independent of the asset questions.

| Scope | Decision | Release condition |
|---|---|---|
| Chapter 6 source changes alone | **C · Hold** | Protect saves across builds, provide a safe path out of blocked presentation writes and regression-test both. Confirm project publication authority and exclude disputed binary material. Source review can proceed privately. |
| Asset redistribution as a set | **C · Hold** | Only redistribute individual files with verified grants and met notice obligations. Do not redistribute the disputed files listed below. |
| Packaged game, including a 2D-only launch of this build | **D · Blocked** | The build contains disputed artwork. Resolve rights, save integrity and release-route verification first. |
| Commercial release | **D · Blocked** | Establish commercial terms and provenance, clear all package gates and obtain release approval. |

The new code contains no new third-party binary assets. Uncertain art rights alone do not prohibit unrelated source changes. Publishing a complete repository snapshot or its history can nevertheless redistribute existing binaries. No top-level license grant was found in tracked files. Project authorization and open-source licensing are separate questions.

## Initial repository evidence

The following checks ran before source review. Local and live remote work tips match. The first status groups the untracked ending directory. Expanded status and per-file dispositions follow. Empty output means no entries or diagnostics. All commands below exited 0.

```text
$ pwd
/workspace/tideline-work
$ git branch --show-current
work
$ git rev-parse HEAD
b42ba55e2b4713570eba4c212299b71bb5c05d15
$ git status --short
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
 M src/game/story/campaignProgress.ts
 M src/game/story/storyData.ts
 M test-last-sanctuary-browser.mjs
 M test-last-sanctuary.mjs
 M test-phase2.mjs
?? BASIN_CONVERGENCE_IMPLEMENTATION_REPORT.md
?? CHAPTER_6_PUBLICATION_READINESS_AUDIT.md
?? CONVERGENCE_GALLERY_IMPLEMENTATION_REPORT.md
?? FOREST_BASIN_CAMPAIGN_COMPLETION_REPORT.md
?? public/tideline-notices.txt
?? src/game/ending/
?? src/game/sanctuary/basin.ts
?? src/game/sanctuary/convergence.ts
?? test-basin-convergence.mjs
$ git diff --stat
 src/App.tsx                              | 107 +++++--
 src/components/SaveSessionGate.tsx       |   1 +
 src/components/puzzle/Puzzle.css         |  30 ++
 src/components/puzzle/PuzzleBoard.tsx    |  63 ++--
 src/components/puzzle/PuzzleTile.tsx     |  11 +-
 src/components/quest/QuestJournal.tsx    |  22 +-
 src/components/world/SanctuaryPanel.tsx  |  74 ++++-
 src/data/locations.ts                    |   2 +-
 src/game/audioSynth.ts                   |  24 ++
 src/game/quests/questData.ts             |  12 +
 src/game/quests/questManager.ts          |   2 +
 src/game/quests/questTypes.ts            |   2 +-
 src/game/sanctuary/SanctuaryInterior.tsx |  91 ++++--
 src/game/sanctuary/sanctuaryLayout.ts    |  18 +-
 src/game/sanctuary/sanctuaryProgress.ts  |  27 +-
 src/game/story/campaignProgress.ts       |  23 +-
 src/game/story/storyData.ts              |  15 +-
 test-last-sanctuary-browser.mjs          | 497 ++++++++++++++++++++++++++++++-
 test-last-sanctuary.mjs                  | 104 +++++++
 test-phase2.mjs                          |   7 +-
 20 files changed, 1040 insertions(+), 92 deletions(-)
$ git diff --cached --stat
$ git diff --check
$ git ls-remote origin refs/heads/work
b42ba55e2b4713570eba4c212299b71bb5c05d15	refs/heads/work
$ git rev-list --left-right --count HEAD...origin/work
0	0
```

The local branch is neither ahead nor behind. The matching live tip was independently queried, without fetching. There are 20 modified tracked files, 13 individual untracked paths (including the five files grouped under ending) and no staged content. This matches the earlier audit after counting that audit itself. All 32 prior SHA-256 entries matched. All 33 pre-review files matched the test copy byte for byte. Historical logs from the earlier audit were not used as fresh passes.

## Documents located and reviewed

| Local documents | Status and role |
|---|---|
| CODEX_NEW_CHAT_HANDOFF.md, PROJECT_MASTER_PLAN.md, TIDELINE_COMPLETE_GAME_ROADMAP.md | Tracked. Handoff, accessibility §10, Phase 8 and roadmap §13 release gates |
| TIDELINE_COMPLETE_CAMPAIGN_DESIGN.md | Tracked. Controlling reference for narrative, route, witness, ending, atomic saves and acceptance §§5–10 |
| LAST_SANCTUARY_IMPLEMENTATION_REPORT.md, FORBIDDEN_THRESHOLD_IMPLEMENTATION_REPORT.md | Tracked. Upstream evidence, service gate and earlier reward boundaries |
| CAMPAIGN_FINAL_AUDIT.md, MULTITAB_SAVE_INTEGRITY_REPORT.md, SAVE_HANDOFF_FAILURE_RECOVERY_REPORT.md | Tracked. Earlier stale writer, lock and failed-read protections and limits |
| CONVERGENCE_GALLERY_IMPLEMENTATION_REPORT.md, BASIN_CONVERGENCE_IMPLEMENTATION_REPORT.md | Untracked. Historical intermediate behavior and files |
| FOREST_BASIN_CAMPAIGN_COMPLETION_REPORT.md, CHAPTER_6_PUBLICATION_READINESS_AUDIT.md | Untracked. Integrated claims, rights evidence and prior fingerprints |
| ASSET_ATTRIBUTIONS.md | Additional tracked register checked against actual files and notices |

All 13 requested documents were present. Historical reports are evidence of earlier work. M2’s in-progress status after solving is superseded by M3.

## Complete pre-review inventory

Each disposition applies to every file with the indicated code. All 33 are text. No new binary, asset replacement, package manifest, lockfile or configuration change was present. No credentials or private keys were apparent in the reviewed changes. The rendering code includes inline artwork and references existing resources. It does not embed the restricted player model.

- **S** · Required implementation. Include as a coherent set after fixes. Authored, distinct, no sensitive local material identified.
- **T** · Required regression source. Include with code, exclude from runtime. Authored, complementary tests with local test URLs or executable defaults, no credentials identified.
- **D** · Historical documentation. Optional for runtime and publication. Keep internally, review local paths and dated claims before sharing. Reports overlap in scope but preserve different checkpoints. The audit is a generated snapshot. The three implementation reports contain authored summaries and generated evidence.
- **N** · Generated legal notices. Keep with the code and packaged distribution after verification. Aggregates upstream text also present in dependencies. No private material apparent. Not a substitute for art permissions.

| Git | Path | Purpose | Disposition |
|---|---|---|---|
| M | `src/App.tsx` | Owned transactions, navigation, reward handling | S |
| M | `src/components/SaveSessionGate.tsx` | Read-only owner preview of completion | S |
| M | `src/components/puzzle/Puzzle.css` | Responsive receiver marks and flow status | S |
| M | `src/components/puzzle/PuzzleBoard.tsx` | Edit, undo, hints, release and success gate | S |
| M | `src/components/puzzle/PuzzleTile.tsx` | Named ports and solved state lock | S |
| M | `src/components/quest/QuestJournal.tsx` | Final evidence, replay and credits access | S |
| M | `src/components/world/SanctuaryPanel.tsx` | Gallery log, inspection and board dialogs | S |
| M | `src/data/locations.ts` | Location 6 inspection objective | S |
| M | `src/game/audioSynth.ts` | Procedural return stream | S |
| M | `src/game/quests/questData.ts` | Final quest and objectives | S |
| M | `src/game/quests/questManager.ts` | Prevent generic reward completion | S |
| M | `src/game/quests/questTypes.ts` | Nullable reward contract | S |
| M | `src/game/sanctuary/SanctuaryInterior.tsx` | 2D and 3D room signs and interactions | S |
| M | `src/game/sanctuary/sanctuaryLayout.ts` | Stations, spawns and collision blocks | S |
| M | `src/game/sanctuary/sanctuaryProgress.ts` | Versioned proof and checkpoint hydration | S |
| M | `src/game/story/campaignProgress.ts` | Locks, quest and final proof reconciliation | S |
| M | `src/game/story/storyData.ts` | Journal entries and chapter summary | S |
| M | `test-last-sanctuary-browser.mjs` | Route, ownership, recovery and ending UI cases | T |
| M | `test-last-sanctuary.mjs` | Sanctuary, proof and v1–4 regressions | T |
| M | `test-phase2.mjs` | Quest count and generic completion guard | T |
| ?? | `BASIN_CONVERGENCE_IMPLEMENTATION_REPORT.md` | M2 solver and implementation record | D |
| ?? | `CHAPTER_6_PUBLICATION_READINESS_AUDIT.md` | Prior publication snapshot and hashes | D |
| ?? | `CONVERGENCE_GALLERY_IMPLEMENTATION_REPORT.md` | M1 inspection record | D |
| ?? | `FOREST_BASIN_CAMPAIGN_COMPLETION_REPORT.md` | M3 completion and per-file attribution evidence | D |
| ?? | `public/tideline-notices.txt` | Aggregated dependency and font notices | N |
| ?? | `src/game/ending/Camp.tsx` | Walk and SVG dawn plate | S |
| ?? | `src/game/ending/Credits.tsx` | Credit data and roll controls | S |
| ?? | `src/game/ending/Ending.css` | Responsive book and motion styling | S |
| ?? | `src/game/ending/EndingBook.tsx` | Presentation dialog and replay transitions | S |
| ?? | `src/game/ending/ending.ts` | Outcome schema, account and transitions | S |
| ?? | `src/game/sanctuary/basin.ts` | Canonical board, solver wrapper and validation | S |
| ?? | `src/game/sanctuary/convergence.ts` | Station content and guarded records | S |
| ?? | `test-basin-convergence.mjs` | Exhaustive board and corruption regression | T |

## Source review and defects

### P0 · Confirmed save loss across versions

**Reproduced in Chromium and Node.** Both builds use v4, the same storage key `tideline_forest_save_v2` and the same exclusive writer lock. In both, `src/game/save/saveSession.ts:24–43` validates at grant and permits only the holder to write. That protects concurrent ownership. It cannot prevent a later owner interpreting a newer schema incorrectly.

1. In a fresh browser context the proposed build loaded the valid released fixture from `test-last-sanctuary-browser.mjs:838–843`. Resume committed `living_water / epilogue_pending`. The current GitHub build opened on the same origin and showed “Shared save preview”. The new ending was still present.
2. Closing the proposed build granted the old tab ownership. At HEAD, `src/game/sanctuary/sanctuaryProgress.ts::sanitizeSanctuaryProgress` recognizes neither the Gallery room nor the new fields. Its autosave through `src/App.tsx` wrote room `surface`, no basin, no ending, but retained `final_chapter=completed`.
3. After closing the old tab, the proposed build showed “The existing save is invalid or unsupported”. This is consistent with `src/game/story/campaignProgress.ts:310–326` and `src/game/save/saveManager.ts:127–153`. The invalid-save guard correctly refuses an unproved win. Retry cannot reconstruct the discarded evidence. No real user storage was used.
4. Separate in-memory reader/writer round trips reproduced the same rejection for **all three** presentation phases. Loss of an unfinished Gallery or board draft is also likely from the old sanitizer, inferred from source.

**Required before rollout.** Design a backward-reader fence so older readers refuse to write a save containing newer fields. For example, evaluate a newer envelope retaining v1–4 readers, plus a recoverable pre-migration backup and a tested rollback policy. Account for already-open writers and ensure no fallback silently starts a new game. Test both handoff directions on a common origin for partial Gallery, draft, pending and seen, including reload and failed migration. Preserve strict validation. Do not synthesize proof from a completion flag. See also the older-writer warnings in the two ownership reports.

### P1 · Confirmed persistent-write navigation trap

`src/App.tsx:125–126,509–519,920–923` opens the ending instead of the world on a verified M2 solve. In `src/game/ending/EndingBook.tsx:44–84`, no presentation means only Resume is offered. A rejected upgrade leaves the modal open. Escape prevents default and returns to that same page. Under persistent rejection, the only visible button after Escape and a second attempt was **Resume**. The checkpoint survived. A single rejected write with a later successful retry is covered separately. From existing pending phases, continuing also requires a successful seen write, so continued storage failure can likewise obstruct play by inspection.

**Required fix.** Provide an explicit safe route back to the last verified checkpoint or read-only recovery without inventing completion, advancing phases or bypassing ownership. Retain retry. Test sustained denial, Escape, recovery and eventual exactly-once success.

### Other findings and narrow follow-ups

- **P2 · First presentation can be mistaken for replay.** By inspection, the player can close the released board, then use the Journal while `epilogue_pending`. `src/components/quest/QuestJournal.tsx:230–237` gates only on chapter completion and launches a read-only archive. Watching that copy cannot mark the pending presentation seen. Reload offers Resume again. `sanctuaryObjective` in `sanctuaryProgress.ts:138–142` directs the player south even when the basin offers the first reading. Distinguish Resume from Replay or label pending progress and point back to the controls. Exercise this detour in a browser.
- **P2 · Restoration feedback is partial.** `SanctuaryInterior.tsx:88–94` passes inspection records and Chapter 5 completion into both views, without the basin result. `SanctuaryPanel.tsx:124–155` changes inspection text, `PuzzleBoard.tsx` shows reachable paths even before release, and `EndingBook.tsx` with `Ending.css` staggers outlet underlines. The room geometry does not visibly transition to running water on release. Add explicit, captioned post-commit changes to the schematic or room as specified in design §5. Keep pre-release reachability distinct.
- **P3 · Audio mix.** `EndingBook.tsx:58–61` treats music volume as an on/off gate. `audioSynth.ts:469–471,679–702` scales the theme by effects volume. A low nonzero music setting does not attenuate that cue. Route the score through music gain and test independent sliders. The stream appropriately uses effects gain.
- **P3 · Regression specificity.** `test-basin-convergence.mjs:49–54` tests total, winners and combined partial count. Pin the separate partial counts and both winning tuples. The independent enumeration below checked them. No test was edited.
- **Performance and maintainability.** `PuzzleBoard.tsx` evaluates three small simulations on render, with additional release validation. `Camp.tsx` redraws the entire walk canvas on animation frames even with static environmental time in reduced motion. The credits interval and walk frame are cleaned up. Profile on target hardware before optimizing. The build warning is a size risk, not a measured frame-rate regression. No competing progression engine or unused ending component was identified. The prior reports describe superseded milestone boundaries.

## Puzzle, campaign and save review

**Directly verified.** `src/game/sanctuary/basin.ts` checks row-major geometry, IDs, types, fixed cells, source, destination and integer rotations. A solved save requires exactly the seven known movable keys and a fresh solve of the canonical board. `evaluateBasin` maps three destination overrides onto one tile array and source and requires every result. `src/game/puzzleLogic.ts::simulateWater` is unchanged. No earlier attempt contributes a flag. The fixed receiver coordinates and orientations match the design.

| Supplied | Count |
|---|---:|
| 0 | 13,598 |
| 1 | 2,650 |
| 2 | 134 |
| 3 | 2 |
| Total | 16,384 |

The sum is 13,598 + 2,650 + 134 + 2 = 16,384 = 4⁷. In order `b11 b12 b21 b22 b23 b32 b33`, winners were `1 3 0 2 1 0 2` and `1 3 0 2 3 0 2`. The design supplies one witness at line 123. The second is the identical straight connection rotated 180° at b23. The exhaustive suite separately compares every result with three direct calls on frozen snapshots. Malformed layouts, substituted fixed tiles and incorrect saves were rejected.

**Source trace, corroborated by tests.** Chapter 5 completion gates location 6. `convergence.ts` requires four distinct records including the sealed cap before One waterline. `sanctuaryProgress.ts` restores validated records, checkpoint, basin and ending in that order. `App.tsx:438–463,497–526` checks access, Counterseal, checkpoint and panel, commits via the owning session and updates the lifecycle snapshot before React state. `PuzzleBoard.tsx:133–156` suppresses victory on rejection. The guard chain spans multiple modules. `advanceEnding` alone is not an authorization check.

`campaignProgress.ts` reconciles story, final site, objectives and Codex, checking prior board and relic evidence. `questData.ts` specifies null rewards and `questManager.ts` blocks generic final completion. `test-phase2.mjs` now checks this explicitly. The clean fixture remains level 9, 2,550 XP, zero additional XP and no inventory changes. It retains five Gallery records and one Crossing Record, final quest/site and completed final pointer. Legacy XP is not a gate. Tested invalid flags cannot manufacture a win. Local saves do not authenticate the origin of an internally consistent fabricated snapshot.

The durable outcome is `living_water` before the crossing presentation. The sequence is `epilogue_pending → credits_pending → seen`, with direct pending-to-seen for Continue exploring. Pending reloads resume the phase, not the scroll offset or walk coordinates. Seen returns to free exploration. Writes to advance presentation can fail without undoing an existing same-version durable win. Archive and completion replays avoid new rewards. Tests cover v1–4, false claims, handoff read errors, transient write failures and once-only reconciliation, subject to the cross-version exception above.

## Story, accessibility and renderers

- **Source comparison.** The individual marks and states in `convergence.ts`, Nera’s directive in `SanctuaryPanel.tsx`, the crossing account in `ending.ts` and Journal entry in `storyData.ts` agree with the approved causal sequence. Tectonic damage prompted diversion to the evacuation crossing and closure from inside. Seli confirms the listed parties reached the high crossing. The explorer’s interpretation of why writing stopped is marked as inference. No invented destination, rebuilt city or returning population was found. The damaged return remains sealed. `silentMeridian.ts` still leaves the optional 315° northwest line without an endpoint.
- **Camp.** `Camp.tsx` uses the existing CAMP_SITE, forest drawing and collision helpers in a bounded shared canvas walk. It is a short interlude, not continuous 3D traversal. The alternative stationary route reaches the same dawn illustration, exact closing dialogue, placed record, passing water, crystal pulse and title. Continued play uses the camp offset (+65, −20) and leaves the threshold route.
- **Accessibility.** `PuzzleTile.tsx` supplies row, column and port labels. Live outlet statuses use words and checkmarks. Dialog focus uses `useGameDialog.ts` and a focused heading. Keyboard, direction pad, stationary reading, skip and manual credits are available. The roll pauses on interaction and starts stationary for reduced motion. `Ending.css` provides visible focus, 44px minimum action buttons, wrapping and vertical overflow. Sound captions and text provide readable alternatives. The narrow viewport is not evidence of full system text-scaling or assistive-tech compliance.
- **3D status.** `SanctuaryInterior.tsx` shares stations, bounds, live switch position and callbacks with both room renderers. `PlayerModel.tsx` requires an absent model. This is an asset-dependent release blocker for supported 3D, not proof of a renderer code defect. Shared restoration feedback is a source finding. Physical GPU, 3D controls, live switching and recovery from a real 3D context loss were not verified.

## Asset and rights review

**Direct checks** covered the asset register, local GLB metadata and hashes, the files in the fresh bundle, dependency manifests, license files, notices and retained upstream evidence. **Earlier evidence** includes the origin-page research and cached notices from M3. No restricted files were requested. An unknown license is not proof that an asset has no license. Commercial use, modification, attribution and redistribution are all **unestablished** for each row marked unresolved below. Obtain the original source, named creator, applicable terms, exact attribution wording and written confirmation where necessary before including any of them.

| Path or group | Source, creator and evidence | Status and outstanding work |
|---|---|---|
| `public/assets/models/wildlife/stork.glb` | Local blob `59855b028844fae32ee76b0aee58a5d72bae4883`. Earlier evidence ties it to Three.js Stork.glb and ROME. Artist unverified. The register lists Apache/MIT. The [ROME README](https://github.com/dataarts/3-dreams-of-black/blob/master/README.md) says Apache 2.0. The [models notice](https://github.com/dataarts/3-dreams-of-black/blob/master/deploy/files/models/LICENSE.txt) explicitly says Attribution-NonCommercial-ShareAlike 3.0 for 3D assets and textures. Both cached texts reviewed. | **Unresolved.** Do not select either interpretation. Trace the exact export and author, permission for commercial use and derivative distribution, and any credit, noncommercial and share-alike duties. Fresh dist contains this file. |
| `src/assets/environments/forgotten-valley.png` | Artist and original source unknown. Repository introduction is not a license. Fresh dist includes `assets/forgotten-valley-0oZuC0fu.png`. | **Unresolved.** Obtain artist authorization, editing rights, credit and distribution terms. Do not label original or free. |
| `public/assets/models/explorer_base.glb` | Absent. Register references Three.js Soldier and Mixamo. Creator, specific grant and conversion chain unverified. | **Restricted pending proof.** Confirm rights to modify the rig, embed in a game and deliver a browser-accessible raw file. No general raw redistribution permission assumed. |
| `public/assets/impostors/impostor_broadleaf.png`, `impostor_fir.png`, `impostor_oak.png`, `impostor_pine.png` in that directory | Local tree sprites. Render inputs, source artists and generation process unknown. | **Unresolved for each.** Establish rights in the inputs and outputs. |
| `public/favicon.svg`, `public/icons.svg` | SVG artwork and branded symbols. Origin and artists unconfirmed. | **Unresolved for each.** Confirm icon licenses and brand permissions. |
| H entries below | Suggested Poly Haven sources from register, folder and GLB names. Includes HDR via pmndrs, forest variants, props and PBR maps. Individual authors unverified. | **Unresolved for each.** Confirm each original, variant and derivative. Register-only CC0 is insufficient. |
| P and Q entries in completion report | Six forest GLBs have embedded Poly Haven Pine Forest CC0 notices. Rechecked 16 exact local Git blob matches against the retained Quaternius showcase tree and [pack table](https://github.com/trebeljahr/quaternius-showcase/blob/main/LICENSES.md). | Evidence supports voluntary credit. CC0-1.0 permits commercial use, edits and redistribution without mandatory credit where applicable. Confirm source versions and conversion chain before shipping. |
| `public/basis/basis_transcoder.js` and `.wasm` | Byte matches with installed Three.js examples. Binomial [Apache-2.0](https://github.com/BinomialLLC/basis_universal/blob/master/LICENSE) evidence and Three.js MIT. | Commercial use, edits and redistribution permitted subject to applicable terms. Retain copyright, license, notices and mark modifications. |
| `src/index.css` and `public/tideline-notices.txt` | Google Fonts Inter © 2020, Outfit © 2021 and JetBrains Mono © 2020, each respective Project Authors. Cached Google Fonts OFL notices compared to credits. | SIL OFL 1.1 allows commercial embedding, editing and redistribution subject to terms. Keep license and copyright when bundling, observe reserved names and no standalone font sale. |
| `src/game/audioSynth.ts`, `src/game/ending/Camp.tsx` | Procedural Web Audio effects and score, project drawing routines and inline SVG. No new sampled track or external recording identified. | No separate recording license identified. Project rights still apply. No personal sound or illustration roles inferred. |

**Dependencies.** Compared non-dev, non-optional lockfile names and versions against the aggregated notices. No missing name/version pair found. That is not a legal completeness test. React, React DOM, Three.js and the React Three packages have MIT evidence. Preserve copyright and permission notices. [React Three Rapier 2.2.0](https://github.com/pmndrs/react-three-rapier/blob/@react-three/rapier@2.2.0/LICENSE) has a retained MIT notice © 2022 Poimandres, contrary to the register grouping it with Apache-2.0 Dimforge. Postprocessing’s zlib terms require origin integrity, marking altered source and preserving notices. These licenses allow commercial use and modification subject to conditions. `stats-gl@2.4.2` README line 139 says MIT but the installed package lacks a standalone author notice. Confirm the required text before distribution. Verify the actual bundled dependency set and update the register separately. The approved credits identify TIDELINE Project and repository contributors Hiren M P and karthikrs23 without unapproved job titles.

**Exclusions.** Exclude unresolved art from any distributable release until cleared. A 2D setting does not prevent Vite copying public files. Do not publish raw restricted models, unresolved illustrations, local QA captures, build output, caches, dependencies, logs, personal saves or unreviewed local reports. Retain required notices. Exclusion from credits does not resolve distribution rights. No removal or substitution was attempted.

### Individually disputed register entries (H)

Each path below inherits the H assessment above, including unknown creator, attribution, commercial, modification and redistribution status. Candidate URLs reproduce the completion report’s source leads for owner verification, not licensing determinations.

| Local path | Candidate source |
|---|---|
| `public/assets/env/forest_slope_1k.hdr` | [forest_slope](https://polyhaven.com/a/forest_slope) |
| `public/assets/models/forest/broadleaf_canopy.glb` | [pachira_aquatica_01](https://polyhaven.com/a/pachira_aquatica_01) |
| `public/assets/models/forest/broadleaf_canopy_lod.glb` | [pachira_aquatica_01](https://polyhaven.com/a/pachira_aquatica_01) |
| `public/assets/models/forest/broadleaf_oak_hero.glb` | [island_tree_02](https://polyhaven.com/a/island_tree_02) |
| `public/assets/models/forest/broadleaf_oak_lod.glb` | [island_tree_02](https://polyhaven.com/a/island_tree_02) |
| `public/assets/models/forest/broadleaf_young.glb` | [pachira_aquatica_01](https://polyhaven.com/a/pachira_aquatica_01) |
| `public/assets/models/forest/plant_broadleaf.glb` | [calathea_orbifolia_01](https://polyhaven.com/a/calathea_orbifolia_01) |
| `public/assets/models/forest/plant_nettle.glb` | [nettle_plant](https://polyhaven.com/a/nettle_plant) |
| `public/assets/models/forest/root_cluster_01.glb` | [root_cluster_01](https://polyhaven.com/a/root_cluster_01) |
| `public/assets/models/forest/shrub_dense_01.glb` | [shrub_01](https://polyhaven.com/a/shrub_01) |
| `public/assets/models/forest/shrub_dense_02.glb` | [shrub_02](https://polyhaven.com/a/shrub_02) |
| `public/assets/models/forest/shrub_dense_03.glb` | [shrub_01](https://polyhaven.com/a/shrub_01) |
| `public/assets/models/forest/tree_stump_01.glb` | [tree_stump_01](https://polyhaven.com/a/tree_stump_01) |
| `public/assets/models/props/stone_fire_pit/stone_fire_pit.bin` | [stone_fire_pit](https://polyhaven.com/a/stone_fire_pit) |
| `public/assets/models/props/stone_fire_pit/stone_fire_pit_1k.gltf` | [stone_fire_pit](https://polyhaven.com/a/stone_fire_pit) |
| `public/assets/models/props/stone_fire_pit/textures/stone_fire_pit_arm_1k.jpg` | [stone_fire_pit](https://polyhaven.com/a/stone_fire_pit) |
| `public/assets/models/props/stone_fire_pit/textures/stone_fire_pit_diff_1k.jpg` | [stone_fire_pit](https://polyhaven.com/a/stone_fire_pit) |
| `public/assets/models/props/stone_fire_pit/textures/stone_fire_pit_nor_gl_1k.jpg` | [stone_fire_pit](https://polyhaven.com/a/stone_fire_pit) |
| `public/assets/models/props/wooden_lantern_01/textures/wooden_lantern_01_arm_1k.jpg` | [wooden_lantern_01](https://polyhaven.com/a/wooden_lantern_01) |
| `public/assets/models/props/wooden_lantern_01/textures/wooden_lantern_01_diff_1k.jpg` | [wooden_lantern_01](https://polyhaven.com/a/wooden_lantern_01) |
| `public/assets/models/props/wooden_lantern_01/textures/wooden_lantern_01_glass_arm_1k.jpg` | [wooden_lantern_01](https://polyhaven.com/a/wooden_lantern_01) |
| `public/assets/models/props/wooden_lantern_01/textures/wooden_lantern_01_glass_diff_1k.jpg` | [wooden_lantern_01](https://polyhaven.com/a/wooden_lantern_01) |
| `public/assets/models/props/wooden_lantern_01/textures/wooden_lantern_01_glass_nor_gl_1k.jpg` | [wooden_lantern_01](https://polyhaven.com/a/wooden_lantern_01) |
| `public/assets/models/props/wooden_lantern_01/textures/wooden_lantern_01_nor_gl_1k.jpg` | [wooden_lantern_01](https://polyhaven.com/a/wooden_lantern_01) |
| `public/assets/models/props/wooden_lantern_01/wooden_lantern_01.bin` | [wooden_lantern_01](https://polyhaven.com/a/wooden_lantern_01) |
| `public/assets/models/props/wooden_lantern_01/wooden_lantern_01_1k.gltf` | [wooden_lantern_01](https://polyhaven.com/a/wooden_lantern_01) |
| `public/assets/textures/bark_brown_01/AO.jpg` | [bark_brown_01](https://polyhaven.com/a/bark_brown_01) |
| `public/assets/textures/bark_brown_01/Diffuse.jpg` | [bark_brown_01](https://polyhaven.com/a/bark_brown_01) |
| `public/assets/textures/bark_brown_01/Rough.jpg` | [bark_brown_01](https://polyhaven.com/a/bark_brown_01) |
| `public/assets/textures/bark_brown_01/nor_gl.jpg` | [bark_brown_01](https://polyhaven.com/a/bark_brown_01) |
| `public/assets/textures/brick_moss_001/AO.jpg` | [brick_moss_001](https://polyhaven.com/a/brick_moss_001) |
| `public/assets/textures/brick_moss_001/Diffuse.jpg` | [brick_moss_001](https://polyhaven.com/a/brick_moss_001) |
| `public/assets/textures/brick_moss_001/Rough.jpg` | [brick_moss_001](https://polyhaven.com/a/brick_moss_001) |
| `public/assets/textures/brick_moss_001/nor_gl.jpg` | [brick_moss_001](https://polyhaven.com/a/brick_moss_001) |
| `public/assets/textures/brown_mud_leaves_01/AO.jpg` | [brown_mud_leaves_01](https://polyhaven.com/a/brown_mud_leaves_01) |
| `public/assets/textures/brown_mud_leaves_01/Diffuse.jpg` | [brown_mud_leaves_01](https://polyhaven.com/a/brown_mud_leaves_01) |
| `public/assets/textures/brown_mud_leaves_01/Displacement.jpg` | [brown_mud_leaves_01](https://polyhaven.com/a/brown_mud_leaves_01) |
| `public/assets/textures/brown_mud_leaves_01/Rough.jpg` | [brown_mud_leaves_01](https://polyhaven.com/a/brown_mud_leaves_01) |
| `public/assets/textures/brown_mud_leaves_01/nor_gl.jpg` | [brown_mud_leaves_01](https://polyhaven.com/a/brown_mud_leaves_01) |
| `public/assets/textures/dirt_floor/AO.jpg` | [dirt_floor](https://polyhaven.com/a/dirt_floor) |
| `public/assets/textures/dirt_floor/Diffuse.jpg` | [dirt_floor](https://polyhaven.com/a/dirt_floor) |
| `public/assets/textures/dirt_floor/Rough.jpg` | [dirt_floor](https://polyhaven.com/a/dirt_floor) |
| `public/assets/textures/dirt_floor/nor_gl.jpg` | [dirt_floor](https://polyhaven.com/a/dirt_floor) |
| `public/assets/textures/forest_ground_04/AO.jpg` | [forest_ground_04](https://polyhaven.com/a/forest_ground_04) |
| `public/assets/textures/forest_ground_04/Diffuse.jpg` | [forest_ground_04](https://polyhaven.com/a/forest_ground_04) |
| `public/assets/textures/forest_ground_04/Displacement.jpg` | [forest_ground_04](https://polyhaven.com/a/forest_ground_04) |
| `public/assets/textures/forest_ground_04/Rough.jpg` | [forest_ground_04](https://polyhaven.com/a/forest_ground_04) |
| `public/assets/textures/forest_ground_04/nor_gl.jpg` | [forest_ground_04](https://polyhaven.com/a/forest_ground_04) |
| `public/assets/textures/forest_leaves_04/AO.jpg` | [forest_leaves_04](https://polyhaven.com/a/forest_leaves_04) |
| `public/assets/textures/forest_leaves_04/Diffuse.jpg` | [forest_leaves_04](https://polyhaven.com/a/forest_leaves_04) |
| `public/assets/textures/forest_leaves_04/Rough.jpg` | [forest_leaves_04](https://polyhaven.com/a/forest_leaves_04) |
| `public/assets/textures/forest_leaves_04/nor_gl.jpg` | [forest_leaves_04](https://polyhaven.com/a/forest_leaves_04) |
| `public/assets/textures/leafy_grass/AO.jpg` | [leafy_grass](https://polyhaven.com/a/leafy_grass) |
| `public/assets/textures/leafy_grass/Diffuse.jpg` | [leafy_grass](https://polyhaven.com/a/leafy_grass) |
| `public/assets/textures/leafy_grass/Mask.jpg` | [leafy_grass](https://polyhaven.com/a/leafy_grass) |
| `public/assets/textures/leafy_grass/Rough.jpg` | [leafy_grass](https://polyhaven.com/a/leafy_grass) |
| `public/assets/textures/leafy_grass/nor_gl.jpg` | [leafy_grass](https://polyhaven.com/a/leafy_grass) |
| `public/assets/textures/rocky_trail/AO.jpg` | [rocky_trail](https://polyhaven.com/a/rocky_trail) |
| `public/assets/textures/rocky_trail/Diffuse.jpg` | [rocky_trail](https://polyhaven.com/a/rocky_trail) |
| `public/assets/textures/rocky_trail/Displacement.jpg` | [rocky_trail](https://polyhaven.com/a/rocky_trail) |
| `public/assets/textures/rocky_trail/Rough.jpg` | [rocky_trail](https://polyhaven.com/a/rocky_trail) |
| `public/assets/textures/rocky_trail/nor_gl.jpg` | [rocky_trail](https://polyhaven.com/a/rocky_trail) |
| `public/assets/textures/rustic_stone_wall/AO.jpg` | [rustic_stone_wall](https://polyhaven.com/a/rustic_stone_wall) |
| `public/assets/textures/rustic_stone_wall/Diffuse.jpg` | [rustic_stone_wall](https://polyhaven.com/a/rustic_stone_wall) |
| `public/assets/textures/rustic_stone_wall/Rough.jpg` | [rustic_stone_wall](https://polyhaven.com/a/rustic_stone_wall) |
| `public/assets/textures/rustic_stone_wall/nor_gl.jpg` | [rustic_stone_wall](https://polyhaven.com/a/rustic_stone_wall) |

## Fresh verification log

**Method.** Node v24.22.3 and Chromium 156.0.8078.79 on Linux. To keep the checkout read-only, ran builds, tests and browser servers in an isolated temporary copy of tracked and untracked nonignored files, using the installed dependencies without their Vite and TypeScript caches. The comparison build used an archive of HEAD. No existing dist was cleaned. No public hosting. The following setup and build commands succeeded (exit 0). Server commands refer to long-running local processes, each verified ready and stopped after testing. Redirection of logs omitted.

```bash
cd /workspace/tideline-work
export GIT_OPTIONAL_LOCKS=0
set -eo pipefail
D=/tmp/tide-review.UA67fT
git ls-files -co --exclude-standard -z | tar -cf - --null -T - | tar -xf - -C "$D"
tar --exclude=node_modules/.tmp --exclude=node_modules/.vite -cf - node_modules | tar -xf - -C "$D"
cd "$D"
npm run build
# Separate server processes
npm run dev -- --host 127.0.0.1 --port 3151 --strictPort
npm run preview -- --host 127.0.0.1 --port 3152 --strictPort
```

Build passed using the project’s `tsc -b && vite build`. Vite warned about chunks above 500 kB. Main JS 4,497.01 kB, gzip 1,538.92 kB. No production deployment or performance certification.

### Fresh Node and static checks

Each command exited **0** in the review copy. The malformed-save diagnostic in Phase 2 is an expected fixture. Phase 3 emitted a deprecation warning. Git checks above ran in the repository.

```bash
node test-basin-convergence.mjs
node test-campaign-continuity.mjs
node test-forbidden-threshold.mjs
node test-last-sanctuary.mjs
node test-phase1.mjs
node test-phase2-stabilization.mjs
node test-phase2.mjs
node test-phase3.mjs
node test-silent-meridian.mjs
npm run lint
npx tsc -p tsconfig.app.json --noEmit --incremental false
npx tsc -p tsconfig.node.json --noEmit --incremental false
```

### Fresh Chromium runs

Commands below in the review copy. Each completed with **exit 0** on the final run. The partial-suite commands select 2D cases from mixed suites in memory. They do not change checked-out tests or lower assertion thresholds.

```bash
export TIDELINE_DEV_URL=http://127.0.0.1:3151/
export TIDELINE_TEST_URL=http://127.0.0.1:3152/
node test-forbidden-threshold-browser.mjs fresh connector faults
node test-last-sanctuary-browser.mjs early direct faults flat
node test-last-sanctuary-browser.mjs galleryTouch gallery basin
node test-multitab-save-integrity-browser.mjs
node test-save-handoff-recovery-browser.mjs
bash -o pipefail -c "sed \"s/\\['3d', '2d'\\]/['2d']/\" test-campaign-continuity-browser.mjs | node --input-type=module"
bash -o pipefail -c "(head -n 82 test-responsive-browser.mjs; tail -n 3 test-responsive-browser.mjs) | node --input-type=module"
bash -o pipefail -c "(head -n 194 test-reliable-launch-browser.mjs; tail -n 3 test-reliable-launch-browser.mjs) | node --input-type=module"
node test-last-sanctuary-browser.mjs ending skipEnding
set -o pipefail
sed -n '1,142p;209,222p;244,251p;285,287p' test-reliable-launch-browser.mjs | node --input-type=module
```

| Cases | Fresh result |
|---|---|
| Chapter 4 and Chapter 5 | 3 and 4 PASS messages, connector, early access, faults, checkpoints and handoff |
| Gallery and Basin | 3 PASS messages on repeat. 350×440, station reloads, touch, keyboard, mouse, hints, undo, disjoint releases, failed commit, recovery and observer |
| Ownership and handoff | 9 and 8 PASS messages including blocked writes, failed reads, unavailable Web Locks and confirmed absence |
| Continuity, responsive, launch | 2, 3 and 4 PASS messages respectively. Additional launch selection passed disabled WebGL and pre-Aqueduct lock |
| Ending and skipEnding | 2 PASS messages. Migration, interactive and stationary paths, pending retries, focus, reduced motion, auto-scroll, pause, skip, reopen, replay, exploration and reload |

**First attempt exception.** `node test-last-sanctuary-browser.mjs galleryTouch gallery basin` first exited **1**. I created the baseline comparison under the development root while the test was running. Vite logged a reload of baseline/index.html, a tsconfig cache reset and a second HTML reload. I stopped the stalled first process. Its log reported “Execution context was destroyed” during navigation at `test-last-sanctuary-browser.mjs:113,611`. With the comparison build stable the identical command exited **0**. No application or test fix was made. Keep future comparison builds outside the watched root.

**Additional review probes.** These used `node --input-type=module` via stdin, with the existing fixture/helper definitions. Each probe exited **0**. For the defect probes this means reproduction succeeded, not that the product passed.

- Enumeration cloned BASIN and looped over i = 0 through 16,383, assigning each movable cell j the value `(i >> (2*j)) & 3`, collecting evaluateBasin results and both successes. See the counts above.
- For the in-memory mixed-version check, ran `mkdir "$D/old"` and `git archive HEAD src/game | tar -xf - -C "$D/old"` from the repository. Used `sed -n '1,16p;21,40p;498,507p;838,843p' test-last-sanctuary-browser.mjs` for the fixture definitions. For each phase, used the current restoreCampaignProgress, saved the reconciled story, quest states, sites and ending to in-memory localStorage, then used HEAD readGameSave, restoreCampaignProgress and saveGame. The final current readGameSave returned invalid all three times.
- For persistent failure, supplied the first 977 lines of the browser harness to the same stdin runner, opened releasedFixture in a new context and made Storage.prototype.setItem throw for SAVE_KEY on every write. Pressed Resume, waited for the alert, pressed Escape, inspected visible buttons, then retried. Only Resume remained.
- The following exact two-tab reproduction uses the old production bundle served separately but routed through the same origin for the waiting page only. It never touches a real profile. Comparison build commands succeeded. Run the server in a separate process.

```bash
cd /workspace/tideline-work
mkdir "$D/baseline"
git archive HEAD | tar -xf - -C "$D/baseline"
cd "$D/baseline"
npm run build
npm run preview -- --host 127.0.0.1 --port 3153 --strictPort
# In a separate shell with the review servers running
cd /tmp/tide-review.UA67fT; export TIDELINE_TEST_URL=http://127.0.0.1:3152/; (head -n 977 test-last-sanctuary-browser.mjs; cat <<'JS'
try {
const context=await browser.newContext()
const {page}=await setup(context,releasedFixture())
await button(page,'Resume').click()
await dialog(page,'The Great Silence').waitFor()
const prior=await read(page)
assertEnding(prior,'epilogue_pending')
console.log('new owner',prior.sanctuary.ending)
const old=await context.newPage()
await old.route('http://127.0.0.1:3152/**',async route=>{const response=await route.fetch({url:route.request().url().replace(':3152/',':3153/')}); await route.fulfill({response})})
await old.goto(url,{waitUntil:'domcontentloaded'})
await old.waitForTimeout(2300)
console.log('old waiting', (await old.locator('body').innerText()).slice(0,115))
assertEnding(await read(old),'epilogue_pending')
await page.close()
await old.waitForFunction(key=>!JSON.parse(localStorage.getItem(key)).sanctuary.ending,SAVE_KEY,{timeout:25000})
const lost=await read(old)
console.log('old owner',lost.sanctuary.room,lost.sanctuary.ending,lost.sanctuary.basin,lost.story.chapters.final_chapter)
await old.close()
const next=await context.newPage()
await next.goto(url,{waitUntil:'domcontentloaded'})
await next.getByText(/save is invalid or unsupported/).waitFor({timeout:20000})
console.log('current build rejected old write', (await next.locator('body').innerText()).slice(0,175))
} finally {await browser.close()}
JS
) |node --input-type=module
```

**Not executed or blocked.** No live 3D, renderer switching, full Aqueduct or Silent Meridian browser runs, 3D cases in mixed suites, physical phone/tablet, hardware GPU, assistive technology, audio listening, cross-browser or deployed rollback rehearsal. The optional Meridian Node checks ran. Fresh checks are fixture and route based, not a single continuous first-launch-to-credits playthrough. No earlier pass substitutes for missing coverage.

## Final recommendation and preservation

**No-go.** First protect version handoff and recoverability, then rerun the mixed-build and persistent-denial probes as passing regression tests with explicit preservation assertions. Address the smaller feedback and audio discrepancies and verify an authorized release candidate on the supported renderer and device matrix. Clear assets and notices before packaging. Publication requires separate authorization.

The only repository addition for this review is `CHAPTER_6_FINAL_PUBLICATION_REVIEW.md`, an untracked internal review containing temporary paths and test evidence. Keep it out of runtime packages. The inventory above plus that one file is the final expanded working tree, 20 modified tracked, 14 untracked, zero staged. No implementation edits, restricted asset retrieval, staging, commits, history or remote changes.
