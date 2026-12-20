# Claude → Codex handover — The Hidden Atlas

Written 2026-12-20 at the end of the Claude sessions. Nothing below is merged into `integration/hidden-atlas`, `work` or `main`.

## 1. Latest branch

* **Branch:** `design/premium-experience`
* **Commit:** `1d4713e87ecf89b77423c244cd64ea4e2d8a2604` ("Unify paper surfaces on the sheet tokens (review A4)"). The remote matches, the working tree is clean, and there are no unpublished commits (verified with `git ls-remote` at handover).
* **Stash:** `stash@{0}` holds design/atlas-navigation Phase 2, uncommitted and awaiting approval. It is kept; do not drop it.

## 2. Branches and checkpoints (all are ancestors of `1d4713e`)

| Branch | Tip | Meaning |
|---|---|---|
| `design/premium-experience` | `1d4713e` | Premium UI/UX phases 0–19, plus the paper unification |
| `development/overnight-expedition-polish` | `ae2d0d8` | Overnight engineering program, stages 1–8 |
| `design/discovery-experience` | `4dbb9e4` | Discovery inspector (same commit as `integration/hidden-atlas`) |
| `design/investigation-system` | `fc67162` | Investigation board checkpoint |
| `integration/hidden-atlas` | `4dbb9e4` | Untouched |
| `main` | `afe0a83` | Untouched |
| `work` | `b42ba55` | Untouched |
| older design branches | creative-complete `f081265`, brand-and-home `0504e61`, atlas-navigation `34f3a14`, 3d-visual-enhancement `d6d45f4` | History |

`design/premium-experience` has 12 commits on top of `ae2d0d8`.

## 3. Work by status

### Completed
* **Overnight program (`ae2d0d8`):**
  * campaign stabilization;
  * canonical cartography (registry audit, coordinate round trips, six-region naming in 2D);
  * renderer continuity;
  * accessibility (high-contrast device preference, 44 px coarse-pointer targets, forced colours, reduced motion);
  * performance (the 3D engine is lazy-loaded; the entry chunk went from 4.64 MB to 0.58 MB);
  * an acceptance run.
  * See OVERNIGHT_DEVELOPMENT_REPORT.md and the stage reports.
* **Premium program (`163935f`…`a42c877`):**
  * semantic tokens (ivory / charcoal / bronze; `--atlas-sheet-*`, `--atlas-hud-*`, `--atlas-mark-*`);
  * Field HUD rebuild: `HudIcon.tsx` SVG icons, compass "Nearest site", Field kit group, Minimal HUD preference;
  * Journal row fixes;
  * offline Field notes;
  * settings grouping;
  * puzzle completion copy;
  * dead CSS removed;
  * three independent reviews fixed (`8481d25`).
  * See PREMIUM_EXPERIENCE_REPORT.md, VISUAL_COMPARISON_REPORT.md and PREMIUM_EXPERIENCE_TRACKER.md.
* **Paper unification (`1d4713e`):**
  * all paper surfaces use `--atlas-sheet-*` (new `--atlas-ivory-25`, `--atlas-sheet-field`, `--atlas-sheet-rule-mid`);
  * `--atlas-ledger`, `--atlas-text-*-on-ledger` and `--atlas-shadow-paper` are removed;
  * text contrast rises everywhere (computed from the hex values).

### Partially completed
* **Paper unification verification:** type check, lint, build, the accessibility browser suite and Journal/dossier/briefing/profile screenshots all pass. The seven suites in §6 were **not run** on `1d4713e`. The prompt slip, discovery notice and puzzle mechanism were not captured.
* **Basin survey sheet:** still the legacy 2 × 2 schematic (§8).
* **Fresh playthrough:** stopped at the start of Chapter 4. Chapters 4–6 rest on seeded suites.
* **3D asset weight:** measured, not fixed (§9).

### Failed (intermittent, pre-existing; no root cause established)
* **atlas-integration v4-owner case** (`test-atlas-integration-browser.mjs` around line 88): the save lock and export hand-off when a tab navigates away. Failed 4/5 on the premium branch and 3/5 on baseline `ae2d0d8`.
* **Last Sanctuary renderer-switch `world` case** (`test-last-sanctuary-browser.mjs`): 2/5 on the branch, 1/5 on the baseline. The `flat` case blocked a walk once in 3 runs during the overnight program.
* **Multi-tab scenario D** (`test-multitab-save-integrity-browser.mjs`): 1 failure in 7 runs overnight. Not reproduced since.

### Unverified
* Any real GPU, frame rate and long-session memory.
* Safari, Firefox, screen readers, physical touch and real devices.
* An uninterrupted fresh playthrough of Chapters 4–6.
* A production explorer asset.

## 4. Important files and architecture

* **Tokens:** `src/styles/atlas-tokens.css`. Components use role tokens, not primitives. High contrast lives in both the `prefers-contrast: more` block and the `:root[data-contrast='high']` block.
* **HUD:**
  * `src/components/world/WorldHUD.tsx`, `hud-atlas.css`, `HudIcon.tsx`.
  * Minimal HUD is `minimalHud` in `tideline_audio_prefs_v1` (a device preference, **not** in the save), mirrored by `SettingsModal.tsx` to `<html data-hud='minimal'>`, together with `data-reduce-motion` and `data-contrast`.
* **Journal:** `src/components/journal/QuestJournal.tsx` and `journal.css` (`.hj-*`, `.dx-*`, `.fn-*`).
* **Field notes:** `src/game/assistant/fieldAssistant.ts` and `src/components/journal/FieldNotesPanel.tsx`.
* **Atlas and dossiers:** `src/components/atlas/*`, `src/components/world/discovery-atlas.css`, `src/components/HomeScreen.css`.
* **Save:** `src/game/save/saveManager.ts`.
* **Test contract names:** tests depend on these titles and accessible names. Keep them.
  * Titles: `Open Explorer Field Journal [J]`, `Open Forest Expedition Map [M]`, `Graphics Quality, Brightness & Settings [G]`, `Toggle Virtual Touch Controls`.
  * Accessible names: `Journal [J]`, `/Act \[E\]/`, `/Investigate Ruin/i` (visible "Investigate ruin"), `Switch to 3D Forest` / `Retry 3D`, `Pause expedition`.
  * Every control is ≥ 44 px.

## 5. Save v6 and campaign invariants

* Save key `tideline_forest_save_v2`, `SAVE_VERSION` 6.
* No save-schema change in the premium program.
* v4 and v5 saves must still load (cross-version suites use the v4/v5 builds).
* Device preferences never go into the save.
* Field notes and the Journal search never write to the save. The Field notes log is component state and is cleared when the Journal closes.
* Investigation and campaign rules:
  * records are lookup-only; locked records never leak titles;
  * hypotheses without citations are kept as speculation;
  * the board never chooses a reading for the player;
  * all content is labelled "Fiction · project canon";
  * no real-world placement for fictional sites, no invented archaeology;
  * no reward inflation;
  * no new continents and no multiplayer.
* The single-writer save lock between tabs must be preserved.

## 6. Seven browser suites still to run on `1d4713e`

1. `test-discovery-browser.mjs`
2. `test-investigation-browser.mjs`
3. `test-field-notes-browser.mjs`
4. `test-responsive-browser.mjs`
5. `test-overlay-escape-browser.mjs`
6. `test-aqueduct-browser.mjs`
7. `test-expedition-browser.mjs`

Then the full regression (every `test-*.mjs`).

## 7. Commands and environment

```bash
npm ci
npx tsc -p tsconfig.app.json --noEmit
npm run lint
npm run build
npx vite preview --port 3382 --strictPort --host 127.0.0.1    # serves dist; never rebuild while a suite runs
npx vite --port 3381 --strictPort --host 127.0.0.1            # dev server
TIDELINE_TEST_URL=http://127.0.0.1:3382/ node test-discovery-browser.mjs
node test-field-assistant.mjs                                  # Node suites need no server
TIDELINE_TEST_URL=http://127.0.0.1:3382/ node scripts/capture-ui.mjs captures
```

**Environment variables:**
* `TIDELINE_TEST_URL`: the preview URL. Silent Meridian uses the dev URL here.
* `TIDELINE_DEV_URL`: the dev server.
* `TIDELINE_V4_URL` / `TIDELINE_V5_URL` and `TIDELINE_V4_ROOT` / `TIDELINE_V5_ROOT`: preview servers and directories of old builds, for the cross-version cases.
* `TIDELINE_CHROMIUM`: optional browser path; the default is `/usr/bin/chromium`. 3D runs on SwiftShader in headless runs.

**Tooling:** Node 22 runs the `.ts` imports. Tests use `playwright-core`.

## 8. Cartography limitations

* The basin survey sheet is still the legacy 2 × 2 four-quadrant schematic. Redrawing it is a design decision (handover §D8).
* Locations 4–6 have no pins, by design; do not invent positions.
* Locked locations get no marker.
* The Atlas close control should be quieted together with the redraw.

## 9. Performance: the 57 MB 3D entry

* Each 3D entry fetches about 57 MB of models and textures.
* Compressing them (e.g. glTF/KTX2 tooling) needs a package install, which needs owner approval.
* Startup itself is fine: Home is visible in about 0.8 s, and the entry bundle is 0.58 MB.

## 10. Offline Field notes and future LLM integration

* **Offline Field notes:**
  * a provider interface with `createOfflineProvider()`: mode/source `offline-rules`, fixed intents (next, recent, inquiries, nudge, record, about);
  * answers only from recorded Journal data;
  * labelled "rules, not AI";
  * no network and no model.
  * See AI_ASSISTANCE_ARCHITECTURE.md.
* **Requirements for a future model-backed provider** (AI_ASSISTANCE_ARCHITECTURE.md §5):
  * owner approval and a funded account;
  * keys only on a server proxy, never in frontend code;
  * no save files or personal data sent to the provider;
  * opt-in with a clear label distinguishing it from the offline notes;
  * answers grounded in recorded entries only;
  * no invented evidence;
  * the offline provider stays as the fallback.

## 11. Remaining UI and visual work

* Run the §6 suites and capture the prompt slip, discovery notice and puzzle mechanism on the ivory paper.
* Basin sheet redraw (§8).
* Optional: lazy-load Field notes; replace the ▲/▼ details glyphs with a drawn chevron.
* Owner review on a real phone and GPU: HUD at phone size, Minimal HUD, Field notes copy.
* Phase 10 (3D polish) was not attempted.

## 12. Assets and licensing

* The production explorer character is asset-dependent: no licensed model is available, and unlicensed models must not be used.
* `src/assets/environments/forgotten-valley.png` is BLOCKED; do not use it.
* No AI-generated assets were used (ASSET_ATTRIBUTIONS §9).
* Google Fonts is a pre-existing dependency.

## 13. Hardware and accessibility qualification

Needs real hardware and people:
* GPU frame budgets and long-session memory;
* Safari and Firefox;
* physical touch on phones and tablets;
* screen readers (NVDA, VoiceOver);
* power and lifecycle.

Do not claim these from headless runs.

## 14. Recommended next Codex assignment

1. Run the seven suites (§6) and then the full regression on `1d4713e`. Compare failures against baseline `ae2d0d8` before calling anything a regression.
2. Root-cause the atlas v4-owner save hand-off and the Last Sanctuary `world` renderer-switch intermittents.
3. With approval, compress the 3D assets.
4. Owner decision on the basin sheet redraw.

Keep the save at v6, and do not merge without owner approval.
