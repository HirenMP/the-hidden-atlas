# The Hidden Atlas — 3D Visual Quality & Environment Enhancement Report

Branch: `design/3d-visual-enhancement` (from `0504e61`). **Uncommitted. Awaiting owner review.**
Scope: a focused lighting, atmosphere and material pass on the Forest Basin, applying `VISUAL_DIRECTION.md` §4. No new dependencies, assets, render passes, world size or density.

## 1. Test environment and honesty notes

- The 3D scene **was launched and observed** in headless Chromium. WebGL2 ran via ANGLE → **SwiftShader (CPU software rendering)**, not a GPU.
  - FPS and frame times from this environment are **not representative** and are not reported as performance results.
  - The FPS figures in the HUD screenshots ranged 7–56 and varied run to run.
- **Draw calls** do not depend on hardware, so they are compared. The in-game HUD counts them.
  - Low: 114 before → 114 after. Medium: 257 → 257.
  - On High and above, the HUD reads "1 dc" because it counts only the post-processing composer's final pass. High has **no valid draw-call figure** from this harness.
- Triangles and GPU memory were **not measured**. No figures are claimed.
- **The explorer model is missing.** `public/assets/models/explorer_base.glb` is absent, so the console logs `[PlayerModel] Failed to load explorer assets` and the player is invisible. Per instructions, it was **not** retrieved from Git history or any external source. The character review is therefore limited to code (§6).
- The game opens on the scripted prologue cinematic. That cinematic is a reproducible camera path, so it was used, together with the post-skip gameplay camera at the campsite, for matched before/after frames.
  - Before frames were captured with this branch's changes stashed. After frames were captured with them applied, using the same script, presets, viewport (1280×720) and timings.

## 2. System inspection and classification

| System | Finding | Class |
|---|---|---|
| `ForestAtmosphere.tsx` (sky, fog, IBL, lights, post, particles) | Green sky dome, very dark green region fog, mint-tinted fill light and a strong bloom made the whole basin read olive-green and flat. The far distance sank to dark instead of hazing. | **REFINE** (main lever) |
| `GraphicsSettings.ts` presets / adaptive quality | Well structured. The existing `postProcessing` and `bloomEnabled` flags were enough to gate the new grade. | **REUSE** (unchanged) |
| `ForestTerrain.tsx` PBR splat shader | Solid splat setup. Trail/leaf tint multipliers gave a strong orange cast, and tiling was visible across open ground. | **REFINE** (material only; heightfield and collider untouched) |
| `ForestVegetation.tsx` + `enhanceFoliageMaterial` (AssetManager) | Instancing, LOD and impostors are good. Foliage albedo was boosted above 1.0 and given green self-illumination, so every plant was an identical glowing green. | **REFINE** (shared material function) |
| `ForestWater.tsx` | The custom shader ignored scene fog. A cyan fresnel sheen and a wide foam band made the river an opaque milky stripe. | **REFINE** |
| `AncientRuins.tsx` (ruins, camp, 4-slot light pool) | Contains colliders and camp layout. Weathering needs decals/overlays and new authored detail. | **EXTEND (pending)** — not touched, to avoid collision/layout risk |
| `PlayerModel.tsx` / `ThirdPersonCamera.tsx` | Explorer GLB missing. The camera works and framed the campsite well. | **BLOCKED** (model) / **REUSE** (camera) |
| `WorldChunkManager.ts`, `AssetManager.ts` loaders | Fine as is. | **REUSE** |
| Temples (`SunkenWaterGateTemple3D`, `WhisperingAqueductTemple3D`), `cinematics/*` | Separate scenes. Not affected by these edits, apart from the shared foliage material if they use it. | **REUSE** (not re-captured; see §7) |

## 3. Changes made

All changes are visual-only. They touch no save keys, progression, puzzles, rewards, prerequisites, endings, colliders, physics, movement or `App.tsx`.

| # | Change | File | Preset gating / cost |
|---|---|---|---|
| 1 | **Sky:** green dome → slate zenith (`#33454c`) to warm-grey horizon haze (`#7d857a`), with a softer warm sun glow. Rain variant matched. | `ForestAtmosphere.tsx` | All presets. Uniform change only, zero cost. |
| 2 | **Aerial perspective:** each region's fog colour is now blended 50% toward a neutral haze (`AERIAL_HAZE #6f7a72`). Distant layers lift and lose contrast instead of turning black-green. Region identity is kept because blending happens at runtime; `worldRegions.ts` is untouched. | `ForestAtmosphere.tsx` | All presets. Zero cost. |
| 3 | **Fill light:** hemisphere sky tint changed from mint `#d8f0dc` to neutral-cool `#c4d0cf` (shadows lean cool). Ground bounce changed from green `#273b2b` to earthy `#30291f`. | `ForestAtmosphere.tsx` | All presets. Zero cost. |
| 4 | **Calmer bloom:** threshold 1.08 → 1.2, intensity 0.42 → 0.22, so only true emissives bloom. | `ForestAtmosphere.tsx` | `bloomEnabled` (High+). |
| 5 | **Colour grade:** `HueSaturation` (−0.12) and `BrightnessContrast` (+0.07 contrast), with a slightly stronger vignette. postprocessing merges these into the **existing** effect pass with the vignette, so no extra full-screen pass is added. | `ForestAtmosphere.tsx` | `postProcessing` (High+). Low and Medium get the look from changes 1–3 and 6–8 instead. |
| 6 | **Foliage:** albedo boost (1.06, 1.14, 0.98) → (0.96, 1.0, 0.9); green emissive 0.16 → 0.08. **Per-instance tonal variation** comes from a hash of each instance's world origin, ranging from cool/dark to dry/olive, with no new attributes or draw calls. Shader cache key bumped to v5, and the key now includes `isLeavesOrFern` so different shader variants can't collide. | `AssetManager.ts` (`enhanceFoliageMaterial`) | All presets. A few ALU ops per fragment. |
| 7 | **Terrain:** trail and leaf-litter tints desaturated (less orange), plus a low-frequency world-space **macro variation** that breaks tiling. Cache key bumped to v5. | `ForestTerrain.tsx` | All presets. One extra noise call per fragment. |
| 8 | **Water:** now takes part in scene fog (standard three.js fog chunks). Sky-reflection tint matched to the new sky with lower strength, the foam band narrowed (0.68 → 0.80 edge start) and the foam colour neutralised. | `ForestWater.tsx` | All presets. Reflection strength still follows `waterReflections`. |
| 9 | **Particles:** daytime "fireflies" toned from green additive glow to small dim warm dust motes. Falling-leaf colour desaturated. Counts unchanged. | `ForestAtmosphere.tsx` | Still scales with `particleMultiplier`. |

No assets were added, downloaded or generated. No new provenance entries are needed.

## 4. Flagship reference scene: campsite and river corridor

The prologue frame (tent, lantern post, fire pit, river, northern ruins) and the post-skip gameplay camera at the camp form the reference composition. Observed after the pass:

- The sky reads as overcast haze, not a green ceiling.
- The far tree line and the ruins on the bank recede in value.
- The ground reads as dry earth rather than orange.
- The river shows a dark body with a restrained bank rim instead of a white band.
- The fire remains the warm focal point and still blooms on High.

The comparison images are in `qa-artifacts/3d-visual-enhancement/`. Each `compare-*.png` is before (top) / after (bottom).

- `compare-{low,medium,high}-2-river.png`: prologue camp/river frame.
- `compare-{low,medium,high}-3-play.png`: gameplay camera at camp after skipping the cinematic.
- `before-high-*.png` / `after-high-*.png`: full-resolution High frames.

## 5. Validation

| Check | Result |
|---|---|
| `tsc -b` | PASS |
| `npm run lint` (oxlint) | PASS (exit 0) |
| `npm run build` | PASS |
| 3D smoke (Low/Medium/High): loads, cinematic plays, skip works, gameplay camera renders, no page errors besides the known explorer-model warning | PASS (observed, software-rendered) |
| Low preset still functional (no post-processing path) | PASS (observed) |
| Draw calls, Low/Medium | Unchanged (114 / 257) |
| 2D renderer fallback (`tideline_renderer_mode=2d`): canvas present, no WebGL canvas, no page errors | PASS |
| Ultra/Cinematic presets | Not captured (they share the High code paths plus N8AO). Should be checked on real hardware. |
| Real-GPU FPS on the AMD 740M baseline | **Not measured.** Required before release (see §7). |

## 6. Character review (code-level only; model missing)

`PlayerModel.tsx` loads the explorer, backpack and lantern. With the explorer missing, nothing renders. No changes were made. Safe refinements to apply once a licensed explorer exists:

- Clamp cloth roughness to ≥ 0.7.
- Keep the lantern as a warm ~2700K source drawn from the existing 4-slot light pool.
- Avoid emissive trinkets (`VISUAL_DIRECTION.md` §2 Characters).

Replacing the explorer with a properly licensed model remains an owner/asset task.

## 7. Pending and not done (deliberately)

- **Height fog** (valley-filling exponential haze). It needs a global fog-chunk override with world position, which would also affect temple scenes, so it was deferred rather than risked. Distance fog with the haze colour covers part of the effect.
- **Ruin weathering and grounding** (water lines, moss on the weather side, rubble at wall bases, contact darkening). Needs `AncientRuins.tsx` work near colliders and/or new CC0 decal textures. Not started.
- **Light shafts** remain the existing low-opacity cones. Time-of-day HDRI sets were not added.
- **Real-hardware performance pass** on the AMD 740M at 1280×720 for each preset, comparing against `PERFORMANCE_REPORT.md`. Expected cost is negligible (no new passes or draws), but this is **unverified**.
- Temple interiors and other cinematics were not re-captured. They should be spot-checked, because the foliage material change is shared.

## 8. Rollback

The changes are small and contained in four files:

- `ForestAtmosphere.tsx`
- `AssetManager.ts`
- `ForestTerrain.tsx`
- `ForestWater.tsx`

Each change is commented and references this report. Reverting a file restores the previous look; there is no data or save impact.
