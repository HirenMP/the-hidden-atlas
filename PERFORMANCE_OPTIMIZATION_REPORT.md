# Performance optimization report (overnight Stage 6)

Branch `development/overnight-expedition-polish`. Baseline: commit `1be5aac` (end of Stage 5), built and
served from a temporary worktree. After: this stage's working tree, built with `npm run build`.

## Measurement conditions — read first

* Headless Chromium on a shared cloud container, local `vite preview` server. 3D figures use
  **SwiftShader software rendering**; they are **not GPU numbers** and say nothing about frame rate on
  real hardware. No FPS target is claimed or implied.
* "Throttled" rows use DevTools network emulation (`Network.emulateNetworkConditions`) at the stated
  bandwidth and round-trip time. They are a reproducible way to show the effect of transfer size, not a
  field measurement of any real connection.
* Every figure is a median of the stated number of fresh browser profiles. Use them as before/after
  comparisons on the same machine, not as absolute product numbers.

## Bottleneck 1 (confirmed, fixed): every launch downloaded the whole 3D engine

**Evidence.** The single entry chunk was 4.64 MB raw (1.57 MB gzip). It contained three.js, React Three
Fiber, Rapier physics (WebAssembly inlined in JS) and all three 3D scenes, although Adventure Home and
the 2D forest use none of them. `dist/index.html` modulepreloaded those chunks.

**Change (code-splitting only; no behaviour change intended).**

1. `src/App.tsx` loads `ForestWorld3D`, `SunkenWaterGateTemple3D` and `WhisperingAqueductTemple3D` with
   `React.lazy`. Each sits inside its existing `SceneBoundary` and a `Suspense` boundary showing a
   visible "Preparing the 3D scene…" status, so loading never shows a blank screen.
2. The Last Sanctuary's 3D room moved out of `SanctuaryInterior.tsx` into the lazily loaded
   `src/game/sanctuary/SanctuaryRoom3D.tsx`. Helpers used by both the 2D and 3D rooms moved to
   `sanctuaryRoomShared.ts`. The 2D room is unchanged and still loads eagerly.
3. `SceneBoundary` (the scene error boundary) moved from `SceneCanvas.tsx` to its own
   `src/game/settings/SceneBoundary.tsx`. The 2D entry still needs the boundary, and importing it from
   `SceneCanvas.tsx` had pulled three.js and R3F into the entry.

**Bundle (raw / gzip).**

| | Before | After |
|---|---|---|
| Entry chunk `index-*.js` | **4.64 MB / 1.57 MB** | **0.58 MB / 0.17 MB** |
| Modulepreloaded with the entry | three/R3F, Rapier | JSX runtime, graphics-support helper only |
| Shared 3D engine chunk (three + R3F + Rapier) | in entry | 3.44 MB / 1.17 MB, fetched on first 3D entry |
| `ForestWorld3D` chunk | in entry | 0.48 MB / 0.18 MB, fetched on first 3D entry |

**Startup — `scripts/measure-startup.mjs`** (time from navigation until Home's "Start Expedition" is
visible; script bytes decoded; JS heap after load).

| Condition | Runs | Home visible, before → after | Scripts decoded | Heap |
|---|---|---|---|---|
| Unthrottled, local | 7 | 828 ms → 823 ms | 4.64 MB → 0.62 MB | 13.5 MB → 5.3 MB |
| 10 Mbps, 40 ms RTT | 5 | 1,857 ms → 861 ms | same | 13.2 MB → 5.0 MB |
| 1.6 Mbps, 150 ms RTT | 3 | 8,498 ms → 1,518 ms | same | 13.7 MB → 5.7 MB |

The unthrottled Home time did not move. Its runs are bimodal (about 380 ms and about 830 ms in both
builds), so the fixed cost on a local link is not script download or parse; it was not investigated
further. The gain appears wherever bytes cost time, and as a 60% smaller heap.

## Cost moved, not removed: first entry into 3D

**`scripts/measure-3d-entry.mjs`** times pressing "Switch to 3D Forest" in the 2D forest until the 3D
canvas is mounted, and until the world loading badge clears. Graphics quality is "low"; 3 runs each;
SwiftShader.

| Condition | Canvas mounted, before → after | Scene ready, before → after |
|---|---|---|
| Unthrottled, local | 130 ms → 2,232 ms | 11,337 ms → 12,133 ms (+7%) |
| 10 Mbps, 40 ms RTT | 169 ms → 1,540 ms | 45,209 ms → 45,935 ms (+1.6%) |

The engine chunk is now fetched and parsed when the player first enters 3D. Until it arrives, the
"Preparing the 3D scene…" status shows. Readiness is within run-to-run noise of the baseline on a
constrained link, because the real cost of entering 3D is elsewhere (next section). Players who never
use 3D, and everyone at launch, no longer pay for it.

## Bottleneck 2 (confirmed, not fixed): 3D asset weight

A resource profile of one 3D entry at "low" quality (local preview) recorded **116 requests totalling
56.8 MB** before the loading badge cleared. The largest items:

| Bytes | Asset |
|---|---|
| 10.2 MB | `models/forest/ruins_montaigle.glb` |
| 6.1 MB | `models/forest/undergrowth.glb` |
| 5.3 MB | `models/forest/rocks_moss.glb` |
| 3.9 MB | `models/forest/trees_pine.glb` |
| 3.4 MB | 3D engine JS chunk |
| 2.5 MB | `models/forest/trees_fir.glb` |
| 0.8–1.5 MB each | 2K PBR texture maps (normal, diffuse, AO) for ground and stone |

This is what makes scene readiness about 45 s at 10 Mbps. It was **not changed** in this stage:

* Mesh compression (Draco or meshopt), texture recompression (KTX2) or quality-tiered texture sizes need
  an asset pipeline tool such as glTF-Transform. That is a new dependency, and master plan §15.4 forbids
  package installs without approval.
* Re-encoding licensed third-party assets needs an attribution review in `ASSET_ATTRIBUTIONS.md`.
* Choosing which models to defer until they are near the player changes what is visible on arrival. That
  is a design decision, not a safe overnight optimization.

Recommended next step: approve a build-time glTF-Transform pass (meshopt geometry plus KTX2 textures) and
"low"-quality texture variants, then re-run `scripts/measure-3d-entry.mjs` against this table.

## Verification after the change

All runs were sequential, against the rebuilt preview (and the dev server where a suite patches routes):

* `test-last-sanctuary-browser.mjs gallery3d` — PASS, first attempt (lazy 3D Sanctuary room)
* `test-last-sanctuary-browser.mjs world` — PASS, first attempt (two renderer round trips, Sanctuary 3D)
* `test-discovery-3d-browser.mjs` — PASS, first attempt (4 scenarios, including the Sanctuary interior)
* `test-renderer-continuity-browser.mjs` — PASS, first attempt
* `test-reliable-launch-browser.mjs` — PASS, first attempt (supported 3D, 3D↔2D, real WebGL context loss
  falls back through `SceneBoundary`)
* `tsc` (app and node configs), `npm run lint`, `npm run build` — clean

These suites ran on the build before `SceneBoundary` moved into its own file. Stage 7 re-runs every suite
on the final build.

## Not measured

* Frame time or FPS on any GPU. SwiftShader frame times are not representative and are not reported.
* Memory after a full 3D session, or across repeated 3D entries.
* Real-device mobile performance.

## Reproduce

```bash
npm run build
```

```bash
TIDELINE_TEST_URL=http://127.0.0.1:3382/ node scripts/measure-startup.mjs 7
```

```bash
TIDELINE_TEST_URL=http://127.0.0.1:3382/ THROTTLE_KBPS=10000 node scripts/measure-startup.mjs 5
```

```bash
TIDELINE_TEST_URL=http://127.0.0.1:3382/ THROTTLE_KBPS=10000 node scripts/measure-3d-entry.mjs 3
```

To reproduce the baseline, build commit `1be5aac` in a separate worktree, serve it with `vite preview`
on another port, and point `TIDELINE_TEST_URL` at it.
