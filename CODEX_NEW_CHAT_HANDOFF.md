# TIDELINE — New Codex chat handoff

**13 December 2026 · [HirenMP/tideline](https://github.com/HirenMP/tideline) · [branch work](https://github.com/HirenMP/tideline/tree/work)**

Open **work** in the new Codex environment. GitHub's default branch at handoff was `main`. The playable campaign on `work` reaches the Convergence Gallery entrance. The playable finale, ending, credits and postgame are next.

## First session

1. Connect the new account to GitHub and grant access to this repository. For a new checkout use `git clone --branch work --single-branch https://github.com/HirenMP/tideline.git` and enter `tideline/`. Do not place a fresh clone over another workspace.
2. Confirm the current branch with `git branch --show-current`. Inspect `git status -uall`, `git log -1 --oneline`, `git diff` and `git diff --cached` before edits. Compare `git rev-parse HEAD` with the hash in the transfer message and `git ls-remote origin refs/heads/work`. Investigate any newer commits before deciding what to change.
3. Read [the latest implementation report](LAST_SANCTUARY_IMPLEMENTATION_REPORT.md) and [campaign design, especially sections 5–10](TIDELINE_COMPLETE_CAMPAIGN_DESIGN.md). Use [the roadmap, section 9](TIDELINE_COMPLETE_GAME_ROADMAP.md) for release priorities. Its initial inventory and the older audits predate several fixes. The root README is Vite boilerplate.
4. Establish a clean test baseline. Use an isolated browser profile. Follow the licensing instructions below before 3D verification. Preserve any other agent's pending work. Avoid resets, cleaning, broad staging, branch deletion and history rewrites. Ask the owner before publishing further work.

## What has shipped in development

The Explorer follows an aquifer crystal into Aqualith waterworks. Seli’s crossing records and Nera’s closing order reveal that all listed groups reached the high crossing. The wardens isolated a fractured central return and left a dry maintenance exit. Keep the return sealed. The records leave the groups' later journeys open.

| Campaign step | Required outcome | Standard cumulative XP |
| --- | --- | ---: |
| Prologue and 1 · Sunken Water Gate | Restore the sluice and receive the Verdant Sluice Talisman | 300 |
| 2 · Whispering Aqueduct | Restore the aqueduct and recover the Prism of Still Waters | 800 |
| 3 · Silent Reservoir | Require Aqueduct completion. Grant the Core of the Deep Cistern and open Chapter 4 | 1,550 |
| 4 · Forbidden Threshold | Record the root feed and spill. Solve Sentinel Bypass using the Primordial Sanctuary board. Earn the Tributary Warden’s Seal | 1,950 |
| 5 · The Last Sanctuary | Read the Catacombs rolls, match the ward seals and restore the Service Feed. Record the closing order and grant the Sanctuary Counterseal | 2,550 |

The clean route reaches level 9. Actual XP may differ on legacy saves. The Final Chapter pointer is `final_chapter`, available and selected after the saved Chapter 5 win. Location 6 currently leads to the entrance only. The optional flood-marks tablet unlocks after that win. The Silent Meridian remains optional after the Aqueduct. The two-mirror survey chart adds one Journal discovery. Keep the 315° northwest destination unmarked and independent of progression.

## Architecture

| Area | Entry points |
| --- | --- |
| React + TypeScript + Vite | `src/main.tsx`, `src/App.tsx`, `src/data/locations.ts` |
| Campaign gates, story and Journal | `src/game/story/campaignProgress.ts`, `storyManager.ts`, `storyData.ts`, `storyPersistence.ts` in that folder, `src/game/quests/`, `src/components/quest/QuestJournal.tsx` |
| 2D and WebGL 2 | `src/components/world/TopDownForestWorld.tsx`, `src/game/world/ForestWorld3D.tsx`, `src/game/settings/SceneCanvas.tsx`. Three.js, React Three Fiber and Rapier drive 3D. Preserve 2D fallback and retry. |
| Expedition example | `src/game/sanctuary/` shares evidence, checkpoints and station layout across both renderers. `src/components/world/SanctuaryPanel.tsx` handles records and the console. Also see `src/game/threshold/` and `src/game/observatory/`. |
| Water system | `src/game/puzzleLogic.ts`, `src/game/puzzleLevels.ts`, `src/components/puzzle/PuzzleBoard.tsx`, `src/game/sanctuary/sanctuaryProgress.ts` |
| Save ownership | `src/components/SaveSessionGate.tsx`, `src/game/save/saveSession.ts`, `src/game/save/saveManager.ts` and the immediate completion writers in `src/App.tsx` |

## Local assets and data

**The raw 3D explorer is excluded from this branch tip.** Before 3D testing, obtain a separately licensed compatible model through the owner and place it locally at `public/assets/models/explorer_base.glb`. Check the skeleton and clips against `src/game/player/PlayerModel.tsx` and `AnimationController.ts`. The file is ignored. Never stage it or distribute a build containing it without appropriate rights. A passing build does not prove it is present. Start with 2D and the Node suites if it is missing. WebGL 2 detection alone cannot verify model loading.

The [asset register](ASSET_ATTRIBUTIONS.md) flags raw Mixamo redistribution restrictions. The file predates this branch in upstream history. The transfer does not remove existing copies from history, other branches or earlier clones. Take care switching branches with a local model. Keep a private backup outside Git. The project records CC0 licenses for many models and textures and separate terms for the bird, runtime libraries and decoders. Retain notices. Check licenses for any new assets, imagery, audio and credits before release. Audio cues use `src/game/audioSynth.ts`. No new binary asset uploads were needed for this handoff.

Use HTTPS or localhost with local storage and Web Locks enabled. Browser saves are origin-specific and private. A new account or port may start fresh. Never check in saves, cookies, credentials, keys, .env files, personal records, package caches or generated builds. The game uses synthetic fixtures for tests.

## Build and test

Tested toolchain — Node 24.22.3 and npm 11.19.1. Use the lockfile. From the project root, run the following in Bash.

```bash
npm ci --no-audit --no-fund
npm run lint
npx tsc -p tsconfig.app.json --noEmit --incremental false
npx tsc -p tsconfig.node.json --noEmit --incremental false
npm run build
for f in test-*.mjs; do
  case "$f" in *-browser.mjs) continue ;; esac
  node "$f" || exit 1
done
```

If the home npm cache is unwritable, add `--cache /tmp/tideline-npm-cache` to the install on Linux. Use a separate terminal for each server.

```bash
npm run dev -- --host 0.0.0.0 --port 3051 --strictPort
npm run preview -- --host 0.0.0.0 --port 3052 --strictPort
```

The browser suites use Playwright Core. Install Chromium separately and set `TIDELINE_CHROMIUM` if its path differs from `/usr/bin/chromium`. Run serially to avoid software WebGL contention. The following commands include the Chapter 5 report's two selected Meridian cases. Omit `reservoir early` for the full Meridian browser suite.

```bash
export TIDELINE_DEV_URL=http://127.0.0.1:3051/
export TIDELINE_TEST_URL=http://127.0.0.1:3052/
node test-last-sanctuary-browser.mjs early direct faults
node test-last-sanctuary-browser.mjs flat
node test-multitab-save-integrity-browser.mjs
node test-save-handoff-recovery-browser.mjs
node test-forbidden-threshold-browser.mjs fresh connector faults
# With authorized local 3D assets
node test-campaign-continuity-browser.mjs
node test-last-sanctuary-browser.mjs world
node test-forbidden-threshold-browser.mjs world
node test-reliable-launch-browser.mjs
node test-responsive-browser.mjs
node test-aqueduct-browser.mjs
TIDELINE_TEST_URL="$TIDELINE_DEV_URL" node test-silent-meridian-browser.mjs reservoir early
```

[Chapter 5](LAST_SANCTUARY_IMPLEMENTATION_REPORT.md) documents eight Node suites and 59 Chromium checks or groups on the original development machine, including an isolated Chapter 4 retry. Its original 3D tests used local assets. These results are historical. Repeat verification in the new environment. Earlier evidence covers [Chapter 4](FORBIDDEN_THRESHOLD_IMPLEMENTATION_REPORT.md), [launch and interactions](MILESTONE1_IMPLEMENTATION_REPORT.md), [campaign continuity](CAMPAIGN_CONTINUITY_IMPLEMENTATION_REPORT.md), [multi-tab ownership](MULTITAB_SAVE_INTEGRITY_REPORT.md), [handoff read recovery](SAVE_HANDOFF_FAILURE_RECOVERY_REPORT.md), [Silent Meridian](PHASE3_FINAL_AUDIT.md) and [Phase 2](PHASE2_STABILIZATION_REPORT.md).

## Next Codex assignment — The Return of the Tide

1. Start from the saved Counterseal handoff. Use the existing campaign checks, room pattern, accessible panels, Journal and named checkpoints in both 2D and 3D. Implement the Convergence Gallery inspection loop for Root beds, Spillway and Lower channel. Preserve earlier routes and optional discoveries.
2. Follow the exact 5 × 5 design in section 6. Evaluate the unchanged `simulateWater()` for all three outlets on the **same layout**. Partial flow displays feedback and cannot accumulate across attempts. Confirm the unsolved start, fixed ports, 2 winning assignments and 2,784 partial assignments out of 16,384. Retain existing solver counts of 8/16,384 for Sentinel Bypass and 32/65,536 for Service Feed.
3. Keep `tideline_forest_save_v2` compatible with v1–v4. Preserve valid pointers, post-Aqueduct Chapter 2 recovery, XP, inventory and Journal history. Only a confirmed missing save starts fresh. Read and validate under the exclusive lock before accepting writes. Keep failed reads byte-preserving, observers read-only and failed wins retryable. Publish rewards and completion only after a successful owned write. Repeat events and replay must be idempotent.
4. Persist the terminal `living_water` outcome and completed Final Chapter before the payoff. Award zero XP and no relic. Implement a playable return to camp, an accessible stationary epilogue, verified credits, skip, replay and Continue Exploring. Resume `epilogue_pending`, `credits_pending` and `seen` without restarting the campaign. Keep postgame exploration available.
5. Test the entire route through credits and postgame, including reloads at each stage, failed storage, competing tabs, renderer changes, small screens, touch, keyboard, captions and reduced motion. Record exact commands, failures and results. Physical phones and tablets, GPU profiling, Safari/WebKit, Android browsers, Firefox and release sign-off remain pending. Confirm contributor names and asset rights with the owner before shipping credits.
