# Live 3D foundation

Development work on `integration/hidden-atlas` from `296b5b662312b680bcb0f2cdceebcd8c85339331`. **Partial qualification**. This change provides a visible development character. Production art, a continuous 3D campaign and GPU performance remain unverified.

## Changes and scope

- PlayerModel mounts DevelopmentExplorer immediately, using original primitive geometry, hat, pack and motion-driven limbs. A successful clone with animation controller hides the mannequin. Missing or rejected assets keep it visible. Readiness means a visual is available. Controls, camera yaw (forward −Z), Rapier, triggers and progression remain independent.
- ExplorerAsset shares one promise per resource across remounts, including failures. Rig timeout 15 s, accessory timeout 7 s. One player warning per module. Retry after fixing a resource requires document reload. Timeouts stop waiting without cancelling underlying loader work. Missing files may still generate browser network diagnostics. A Vite HTML fallback can produce a parse failure instead of HTTP 404.
- Validate visible skin, bone membership, weight and joint data, scale and compatible animation tracks before installing the rig. Skip centimetre-specific equipment on mismatched bones. Preserve shared loader caches. Detach model, dispose mixer, private skeletons, cloned materials and owned procedural resources on teardown. R3F owns proxy primitives. Long-session resource stability, GPU memory reclamation and successful production rig replacement remain open.
- ForestWorld3D samples previous-frame draw counts and triangles across passes, restores renderer counter behavior on cleanup and skips resume intervals on activity/visibility changes. PerformanceSettings omits invalid intervals, keeps long frames and uses nearest-rank percentiles. Empty metrics start at zero. SettingsModal shows draw and triangle counts. These are rolling frame intervals and submitted geometry, not GPU execution times.
- Source review of GraphicsSettings, ForestWorld3D and ForestAtmosphere found Low with shadows and post off, Medium with shadows only, High/Ultra/Cinematic with both enabled. Shadow maps when enabled are 1024/1024/2048/2048 respectively. Temple pipelines need separate checks.
- No changes to v5, `tideline_forest_save_v2`, Web Locks, migration, rewards, IDs or story. Previously distributed clients can still destroy unmigrated v4 progress. Back up before mixed-client use. Optional Silent Meridian remains unresolved at 315°. The return stays sealed.

## Verification environment

Node 24.22.3, Linux Chromium 156, Playwright and ANGLE SwiftShader. Loopback Vite dev on 3371 and preview on 3372. Use `TIDELINE_DEV_URL=http://127.0.0.1:3371/` and `TIDELINE_TEST_URL=http://127.0.0.1:3372/`. For Silent Meridian use the dev URL for both. Flat-only runs used a Chromium wrapper adding `--disable-gpu`. No real GPU, downloaded candidate or licensed character was used.

- Ran `node <file>` on test-atlas-journal.mjs, test-basin-convergence.mjs, test-campaign-continuity.mjs, test-forbidden-threshold.mjs, test-last-sanctuary.mjs, test-phase1.mjs, test-phase2-stabilization.mjs, test-phase2.mjs, test-phase3.mjs, test-save-compatibility.mjs and test-silent-meridian.mjs. All 11 passed. `node test-explorer.mjs` passed synthetic rig, malformed skin, animation, shared promise, timeout and telemetry checks. These tests do not certify production art.
- `npx tsc -p tsconfig.app.json --noEmit --incremental false` and same with tsconfig.node.json passed. `npm run lint` initially raised two React mutation warnings. Moved renderer counter lifecycle to a helper and reran cleanly. `npm run build` passed including tsc -b with large chunk advisory.
- Browser results below cover iterations during this assignment. No single uninterrupted green run. Existing movement harnesses can suppress drawing during travel and trace Rapier through Vite. Site fixtures and coordinate injection establish access for diagnostics only.

## Browser observations

- `node test-last-sanctuary-browser.mjs gallery3d` passed the seeded Gallery route with real controller traversal, station reloads, touch, Journal, checkpoint retry and tab recovery. The test includes an interior renderer round trip.
- `node test-forbidden-threshold-browser.mjs world` walked the seeded v1 route and restored Sentinel Bypass before timing out on the obsolete 2D Classic selector. Updated the label. Concurrent retry stopped short of (-94,216). Full Threshold switch unconfirmed.
- `node test-last-sanctuary-browser.mjs world` traversed the Annex and Sanctuary, switched twice through 2D and back and reached the console. Allocation persisted. Reopening the console after reload timed out before the rotation assertion. Concurrent retry timed out waiting for Catacombs access.
- `node test-silent-meridian-browser.mjs` first used preview without dev tracing. Retry on dev timed out waiting for the cabinet. Journal and Settings selectors were updated. No observatory completion claimed.
- `node test-reliable-launch-browser.mjs` passed WebGL-disabled 2D, short touch layout, keyboard restoration and absent WebGL2 API checks. Injected context retry timed out waiting for the forest canvas. Updated Settings and renderer labels for current UI. Context loss and retry matrix incomplete.
- `node test-last-sanctuary-browser.mjs basin ending skipEnding storage` passed Basin in 2D including inputs, ownership, reload and recovery. Ending reload then encountered HTTP failure during rebuild. `node test-multitab-save-integrity-browser.mjs` passed A–E and simultaneous startup before a similar navigation failure. These failures prompted separate preview retries.
- Initial concurrent `node test-explorer-browser.mjs` reached fresh Low and skipped the opening before scene initialization fell back to 2D. The probe then read a disposed body. Stopped the run and an experimental draw-limited retry. Subsequent tests explicitly wait for the forest canvas.

## Serialized follow-up

- `node test-aqueduct-browser.mjs` initially timed out clicking the dossier. With keyboard activation and the current Skip [Esc] label the full preview retry passed. Seeded Chapter 1 win, exterior entry, stairs, locked master, inscriptions, both branches, hints, checkpoint reload and re-entry, board reload, sanctum, relic, Journal, one reward, surface return and Chapter 3 unlock. This verifies gameplay and skipped cinematic transitions. Full cinematic direction remains unreviewed.
- `node test-last-sanctuary-browser.mjs ending skipEnding storage` passed on stable preview. Verified migrated win, walk and stationary sequences, skip, resume, credits, postgame, Journal replay, reload, persistent quota, exact export and failed ending writes. Flat renderer only.
- The first stable-preview ownership retry passed A–C and timed out on the replay banner after handoff. That step passed in the first run. Keep this timing sensitivity visible.
- Solo full-scene Low with synthetic explorer 404 reached the rendered forest, player group and opening skip. A strict locator matched the minimap too. Stopped the queued preset probe and scoped the selector to the world canvas.

## Round-trip evidence

The seeded Gallery 3D suite reloaded the five records (roots, spill, lower, cap, basin), checked one Journal entry per discovery and reopened the control board after 3D → 2D → 3D. The partial allocation persisted. Solving from that state produced living_water, completed the chapter, preserved the durable player object and allowed walking to the supplied lower channel. Flat Basin and ending tests cover level 9, 2,550 XP and ordered relics. The final rerun of `node test-last-sanctuary-browser.mjs gallery3d` passed expanded assertions at Root beds, partial Basin and solved living_water. Both sides of each switch kept X/Z within 0.25 m and matched v5, player, quests, story, Sanctuary and the same single exclusive lock client. This covers solved ending state before epilogue playback. Post-credits switching and full exterior coordinate round trips remain unverified.

The serialized final `node test-multitab-save-integrity-browser.mjs` passed all cases including handoff replay, legacy owner and observer hydration, simultaneous startup, rejected write retry and missing Web Locks. `git diff --check` passed.

## Region and preset diagnostics

`TIDELINE_PROXY_ONLY=1 node test-explorer-browser.mjs low medium high ultra cinematic` passed all five cases on dev. The optional Playwright transform redirects forest scene draws to the proxy group. It retains world assembly, physics, camera, shader precompilation and UI. A visible parent is a scene-graph assertion only. This mode does not establish rendered pixels, full-scene shader coverage, draw budgets or sustained performance. Omit the flag on hardware.

| Preset | Seeded world X,Z and region | Shadow flag | Programs after seed |
|---|---|---|---|
| Low | −64,−28 Verdant Woods and −45,200 Abyssal Wilds | off | 38 |
| Medium | 60,−24 Shadow Thicket | on | 46 |
| High | −120,100 Forgotten Ruins | on | 49 |
| Ultra | 160,40 Drowned Valley | on | 58 |
| Cinematic | 0,−230 Cloudspire Ridge | on | 57 |

Each case started a fresh profile, skipped the opening, observed one explorer request, an active proxy, compiled programs and a v5 save. Medium served malformed contents. Others returned 404. No captured page exceptions, context loss or matched shader errors. Program counts are observations, not budgets. The Low keyboard check moved the body from roughly (−100.8,−100.8) to (−99.7,−101.3) with camera response. Regional samples set Rapier coordinates directly and checked proximity. They do not prove walkable connectors, camera settling or dry footing. A seeded approach to the Sunken Water Gate followed by keyboard investigation and dossier acceptance mounted its temple canvas. Full Gate traversal and cinematic playback remain open.

## Recommendation

Resolve production explorer provenance and acquire an explicitly cleared rig and motions before visual sign-off. Repeat unmodified full-scene startup, exterior switching, controller, cinematics, checkpoint route, context recovery and resource soak tests on hardware per HARDWARE_QUALIFICATION_GUIDE.md. See CHARACTER_ASSET_QUALIFICATION_REPORT.md for the import contract and ranked sources. Continue within the existing Forest Basin. No deployment or distribution approval.

## Publication review and rendering boundaries

- The serialized Aqueduct run used normal scene rendering with Low graphics and reduced motion. It skipped cinematic playback through the UI. The full-drawing forest probe reached Low startup only. No full-scene five-preset pass is claimed.
- In the successful five-preset probe, the test intercepted the exterior renderer after controller mount. For every render call whose scene contained DevelopmentExplorerProxy, it submitted just that group with the original camera. This excluded terrain, water, vegetation, ruins, wildlife, background, scene lighting and their shadow contributions from those draws. Other calls, including separate fullscreen passes, were forwarded. Preset switches for shadows and post-processing were unchanged. Shadow flags and program counts cannot certify shadow output, post effects or visual fidelity. Temple renderers were outside this exterior override.
- Threshold and Sanctuary/Gallery movement helpers temporarily replace the traced renderer's entire render function with a no-op during scripted walking and restore it at stops. Input, simulation and save logic continue. Meridian's movement helper can do the same, but the survey retry timed out before traversal. An abandoned experimental browser preload attempted to zero all instanced draws and draws exceeding 3,000 indices or vertices. It contributed no passing evidence and is excluded from the commit.
- The world HUD samples Three.js renderer counters before the next reset with automatic per-pass reset disabled. Draws and triangles are submitted counts for the previous frame across passes, not unique objects or visible triangles. Frame intervals use a rolling window of up to 90 samples. Settings pauses normal world sampling and shows the last available sample when present. The publication review corrected its label. Synthetic tests verify aggregation inputs and percentile math. No independent GPU capture corroborated the renderer counters.
- Reviewed the original primitive mannequin and read-only motion input, rig rejection paths and per-instance cleanup. No asset payloads, real saves, generated output, credentials, migration code, controller physics or campaign logic are included in this change. Browser tests use synthetic fixtures. Asset rights and hardware limitations above remain open.
