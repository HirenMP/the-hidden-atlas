# Milestone 1 implementation report

**Reliable Launch and In-World Interactions · 12 December 2026**

## Root causes

The forest selected 3D by default and let React Three Fiber create the renderer without a recovery boundary. On a browser that could not create a WebGL 2 context, Three.js rejected initialization and the React root became blank. Loading feedback covered the forest renderer's creation but did not cover suspended scene startup, temple initialization, or context loss. [Roadmap and baseline reproductions](TIDELINE_COMPLETE_GAME_ROADMAP.md#7-defects-diagnosis-and-priority)

Reservoir Investigate updated the mission state correctly. Its unstyled dossier rendered in normal flow just below a full-height canvas inside an `overflow: hidden` container. At the 1,180 × 757 demo size, the dialog began at `y=757`. Playwright's automatic scrolling moved the container and exposed the controls, masking the player-visible failure. The HUD also depended on action-row width and moving hover targets. On a 350 × 440 viewport, the expanded HUD pushed Investigate off-screen and the virtual D-pad covered the Map button when touch controls were enabled. Journal, Map and some temple panels could share keyboard input with gameplay or each other. [Roadmap diagnosis](TIDELINE_COMPLETE_GAME_ROADMAP.md#7-defects-diagnosis-and-priority)

## Rendering and save lifecycle

| Condition | Behavior |
|---|---|
| WebGL 2 API missing | Starts in 2D before mounting any 3D scene. Explains that the browser lacks WebGL 2. |
| WebGL 2 API present but the game canvas returns no context or throws | Shows a context-creation message and enters playable 2D. Provides **Retry 3D**. |
| Three.js, React scene or required temple asset startup fails | Shows a scene-loading message and enters 2D. Retry uses a new canvas and can re-request failed GLTF assets. An active scene that never finishes starting moves to recovery after 60 seconds of active loading. |
| Browser loses a live WebGL context | Releases the failed 3D view, reports context loss and enters 2D. A retry creates a new renderer. Explicit disposal of a context from a failed constructor keeps the initialization classification. |
| 3D succeeds | Uses a real WebGL 2 context on the same canvas passed to Three.js. The forest, Gate temple and Aqueduct retain their existing rendering options, cameras, scene layout and puzzle mechanics. |

`App` keeps the campaign and the existing browser save writer mounted through recovery and renderer switches. The surface synchronizes position on switching and 3D recovery uses the latest ground-position snapshot. Only the active renderer owns a surface player. The 3D forest is retained and paused for ordinary menus and board views, and removed when an underground scene takes over. React Three Fiber owns the canvas renderer returned by its factory and releases it on teardown. The scoped context-loss listener is cleaned up with the canvas. Graphics failure keeps the user's stored renderer preference available for future attempts.

A saved Aqueduct interior can fall back to the 2D surface while retaining the selected checkpoint. A 3D retry from that surface resumes the existing underground mission. The temple Settings also supports an explicit switch to 2D. Save schema, lock ownership rules, relics, Aqueduct requirements, Reservoir rewards, Silent Meridian discovery and Chapter 4 handoff continue through the existing campaign and save code. Chapter 1 retains its established startup behavior when reloading from the temple. [Scene canvas](src/game/settings/SceneCanvas.tsx) · [Mode selection](src/App.tsx) · [Save ownership](src/game/save/saveSession.ts)

## Interaction and dialog changes

- The shared dossier uses the browser's native modal layer. The title, close control and primary action fit in the viewport. Long mission descriptions and rewards scroll inside the dialog. The native modal owns focus and pointer access until Escape, backdrop, a close button or an accepted mission dismisses it.
- Investigate, keyboard **E** and touch **Act** share the range-guarded action. Locked and restored dossiers reuse the same layout. An open overlay blocks scene movement and unrelated shortcuts. A released or canceled touch clears its hold state.
- Journal, 3D field Map, Settings and temple puzzle, inscription and relic panels use native modality as well. The 2D mission map continues through its existing full-screen route. The stationary Journal header and on-demand rendering behind static 3D dialogs reduce input delays. The survey retains its live scene. Compact HUDs put actions in fixed grid slots, start with optional details collapsed, and place the touch controls below navigation on short screens. Hover leaves hit targets stationary, and top-down hints describe available controls.
- The Observatory's survey interaction already owns a native dialog. Its cabinet, panorama, puzzle and journal recording logic remain in the existing scene. Temple mechanism prompts, board rules and route eligibility use their existing callbacks. [Dossier](src/components/world/MissionDossierDrawer.tsx) · [HUD](src/components/world/WorldHUD.tsx) · [Dialog lifecycle](src/components/useGameDialog.ts) · [Silent Meridian panel](src/game/observatory/SilentMeridianPanel.tsx)

## Files changed

| Files | Scope |
|---|---|
| `src/App.tsx`, `src/components/AdventureMap.tsx` | Recovery and renderer lifecycle under the existing App and save session. Mode-neutral Map entry copy. |
| `src/game/settings/SceneCanvas.tsx`, `src/game/settings/graphicsSupport.ts`, `src/game/engine/AssetManager.ts` | Context classification, renderer ownership, scene startup boundary, feedback, and retryable asset loading. |
| `src/game/world/ForestWorld3D.tsx`, `src/components/world/TopDownForestWorld.tsx`, `src/game/player/PlayerController.tsx` | Surface loading, position transfer, modal input guards, and input release. |
| `src/components/world/MissionDossierDrawer.tsx`, `src/components/useGameDialog.ts`, `src/components/world/ForestWorld.css`, `src/index.css` | Native modal lifecycle, responsive viewport and scroll boundaries, HUD and touch layout. |
| `src/components/world/WorldHUD.tsx`, `src/components/quest/QuestJournal.tsx`, `src/components/quest/Quest.css`, `src/components/world/InteractiveWorldMap.tsx`, `src/components/world/SettingsModal.tsx` | Hit targets, recovery and mode controls, modal focus, stationary Journal controls, and accurate hints. |
| `src/game/temple/SunkenWaterGateTemple3D.tsx`, `src/game/temple/WhisperingAqueductTemple3D.tsx`, `src/game/temple/SunkenTemple.css` | Renderer recovery for both temples, existing panel access and viewport scrolling, and safe return to 2D. |
| `test-reliable-launch-browser.mjs`, `MILESTONE1_IMPLEMENTATION_REPORT.md` | Focused browser regressions and this report. |

## Verification

The current production preview serves `index-Dc_HC-B8.js` at port 3039 from a temporary build directory. The Meridian browser suite uses Vite on port 3032 because its harness instruments the live scene. All browser runs use isolated storage contexts.

| Check | Observed result |
|---|---|
| `./node_modules/.bin/tsc -p tsconfig.app.json --noEmit --incremental false`, equivalent node-config command, `npm run lint`, `git diff --check` | Passed. Final lint reported no warnings. |
| `npm run build -- --outDir /tmp/tideline-m1-build.cWhHBt` | Passed. Vite reported the existing large-chunk advisory. |
| `node test-phase1.mjs`, `node test-phase2.mjs`, `node test-phase3.mjs`, `node test-phase2-stabilization.mjs`, `node test-silent-meridian.mjs`, `node test-campaign-continuity.mjs` | All six passed. This includes Phase 2 v1–v4 save recovery, Observatory invariants and chapter neutrality, Chapter 3 reward preservation, and eight solver-confirmed Sanctuary solutions. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3036/ timeout 480s node test-save-handoff-recovery-browser.mjs` | Passed all eight fault scenarios. Confirmed rejected reads preserve the exact save and a successful handoff retains the 1,550 XP snapshot. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3036/ timeout 480s node test-multitab-save-integrity-browser.mjs` | Passed live read-only synchronization, v1–v4 hydration, ownership handoff, single-writer completion, fenced lifecycle writes and safe retry of a rejected reward write. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3036/ timeout 680s node test-aqueduct-browser.mjs` | Passed descent, both branches, hints, partial board resume, post-relic resume, Journal, one reward and the Chapter 3 handoff. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3038/ timeout 650s node test-campaign-continuity-browser.mjs` | Passed Chapter 3 gating and reload in both renderers, Aqueduct-to-Reservoir access, immediate reward persistence, replay, a single 2D chart and a Sanctuary solve. A prior attempt timed out on the 3D dossier close button while several Chromium suites were running. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3039/ timeout 600s node test-reliable-launch-browser.mjs` | Passed all nine checks. Covered native WebGL disablement, absent API, context allocation and renderer initialization failures, a blocked temple asset, checkpoint retry, the campaign lock, desktop and 350 × 440 controls, and real context loss. Used coordinate hit testing and viewport bounds for the dossier and its actions without locator scrolling. Renderer recovery retained one writer, Chapter 4, 1,550 XP, all three relics and exactly one survey chart. |
| `TIDELINE_TEST_URL=http://127.0.0.1:3039/ timeout 750s node test-responsive-browser.mjs` | Passed all 13 checks. Covered new and returning 2D spawns, plus forest HUD, Journal and Map access, Aqueduct touch puzzle controls and scroll access at five sizes from 360 × 640 to 1440 × 900. |
| `env -u TIDELINE_SCREEN_DIR TIDELINE_TEST_URL=http://127.0.0.1:3032/ timeout 900s node test-silent-meridian-browser.mjs touch expedition traversal early reservoir framing` | Passed the first four cases. Covered touch, live geometry, interaction boundaries, panorama, repeated Journal recording, save and reload, traversal, the legacy gate and reduced motion. The run timed out waiting for the Reservoir dossier after pressing **E**, before reaching framing. The Reservoir case passed in the targeted rerun. |
| `env -u TIDELINE_SCREEN_DIR TIDELINE_TEST_URL=http://127.0.0.1:3032/ timeout 480s node test-silent-meridian-browser.mjs reservoir framing` | Both cases passed. The Reservoir launched with and without the chart, and both front camera angles showed the open cabinet after loading invalid saved mirror detents with a recorded chart. All six Meridian browser cases passed across the two runs. |

## Preservation

All 39 original pending paths and the separately added roadmap are present. Thirty of the 40 files are byte-identical to the pre-implementation snapshot. The ten overlapping paths gained renderer or interaction changes listed above. Campaign, save and Phase 2 migration rules, puzzle definitions and Phase 3 assets are byte-identical. HEAD and the Git index are unchanged. Nothing was staged, committed or pushed.

## Remaining browser and device validation

- Verify physical touch, safe areas, orientation changes, keyboard and assistive technologies on the supported devices. Current automation uses Chromium with software WebGL and emulated touch. Firefox, Safari, iOS, Android and real GPU driver recovery remain manual release checks.
- Recheck Chapter 1 and Chapter 2 camera comfort, underground return routes, and the complete Prologue-to-Reservoir journey on physical hardware. The browser runs exercise specific fixtures and routes.
- A temporary 3D failure can keep the game on its existing 2D surface, where the authored underground geometry and the Observatory optics still require 3D. The loading timeout limits indefinite waits, and successful 3D depends on a browser capable of creating WebGL 2.

## Milestone 2 handoff

- Define the mission entry, checkpoint, completion, replay and next-lead contract across both renderers. Keep the existing prerequisite and reward tests as the regression baseline.
- Cover major Chapter 1 checkpoints and interrupted generic boards. The current campaign reconciliation can normalize a checkpoint from an in-progress Chapter 2 pointer back to Chapter 1 when only the Sunken Gate is recorded complete. This milestone preserves that existing load behavior and the actual Aqueduct checkpoint. Revisit the chapter pointer as part of the mission contract.
- Verify a continuous current-build route from the Prologue, through both Aqueduct branch orders, to the Reservoir and its Chapter 4 handoff. Resolve the narrative role of the Sanctuary board and approve the Chapter 4 lead before authoring later chapters. [Milestone 2 in the roadmap](TIDELINE_COMPLETE_GAME_ROADMAP.md#9-ranked-production-milestones-and-dependencies)
