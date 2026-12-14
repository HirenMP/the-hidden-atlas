# Advanced 3D Realism — Implementation Report (Phase 7)

Branch `design/creative-complete`, Phase 7 checkpoint commit ("feat(graphics): enhance regional realism and finalize creative development handover") on top of `cd9832b`, accepted by the owner as the final Claude creative checkpoint. Date: 14 December 2026.
Scope: render-only realism for the existing 3D Forest Basin (six regions), the two 3D temple interiors and the ruins. No new assets, locations, gameplay, colliders, coordinates or save data.

## 1. Baseline and method

**Baseline build:** an exact `git archive cd9832b` copy in the session scratchpad, served by Vite on port 5198 with the same `node_modules`. **After build:** the working tree on port 5199. Both builds were captured with the same harness, the same spots, the same preset and the same viewport, so before and after are matched.

**Capture conditions (all images):**
- Headless Chromium with **SwiftShader** (CPU WebGL), 1280×720, DPR 1.
- Brightness 1.15, adaptive quality **off**.
- HUD, minimap and loading badge hidden by an injected style in region captures. The temple capture keeps its HUD.
- The camera is the game's own follow camera behind the explorer, at default heading. Waits are fixed (15–35 s load, then Escape to skip the prologue, then 8 s).
- SwiftShader is **not representative** of GPU performance or exact shading, and nothing here is a frame-rate claim.

**Two kinds of capture (never mixed):**
- **Gameplay capture:** the Verdant Woods camp view is the real spawn from a fresh save.
- **Harness capture (TEST HARNESS, not gameplay):** for the other five regions and the temple, `regions.mjs` / `temple.mjs` edit only the *test browser's* copy of `tideline_forest_save_v2` before the page loads:
  - `player.x/y`, using the inverse of the game's 3D↔2D mapping;
  - or `activeScreen: 'aqueduct_temple'` with `aqueductTemple.entered: true`, which is the app's own resume path.
  The app then loads normally. No production code, progression, unlocks, spawn data or coordinates were changed. The HUD region label read back from the page confirms each spot.

| Spot | 3D (x, z) | HUD region confirmed | Kind |
|---|---|---|---|
| Verdant Woods camp | spawn | The Verdant Woods | gameplay |
| Shadow Thicket | (70, −60) | The Shadow Thicket | harness |
| Forgotten Ruins, Gateway of Ancients | (−39, 52) | The Forgotten Ruins | harness |
| Drowned Valley, Hidden Waterfall Cave | (168, 28) | The Drowned Valley | harness |
| Abyssal Wilds | (−50, 220) | The Abyssal Wilds | harness |
| Cloudspire Ridge | (−28, −190) | The Cloudspire Ridge | harness |
| Whispering Aqueduct interior (Area A, descent staircase) | temple | Chapter 2 HUD | harness |

**Not verified:**
- **Sunken Water Gate temple interior.** It is reachable only through live progression; the app does not resume into it from a save. Its material change compiled and type-checked but **was not seen rendered**.
- **Cinematic shots.** The prologue played on every load and was skipped. No cinematic code was changed, and no before/after cinematic captures were taken.

Two first-attempt spots were rejected as mislabelled, and this is kept on record. (30, −66) read as Verdant Woods because of `getRegionAt3D`'s ±9.5 m boundary wobble. (−50, 168) lies inside the Forgotten Ruins. They are kept in the evidence folder under their true names.

## 2. System audit

| System | File(s) | Classification | Note |
|---|---|---|---|
| Graphics presets (Low/Medium/High/Ultra/Cinematic), adaptive DPR | `GraphicsSettings.ts`, `ForestWorld3D.tsx` | REUSE | Unchanged. Low and Medium have `postProcessing: false`. Low has `shadowsEnabled: false`. |
| Chunk streaming, instancing, vegetation LOD and impostors | `WorldChunkManager.ts`, `ForestVegetation.tsx` | REUSE | Unchanged. |
| Atmosphere (grade, bloom, fog, sky, particles) | `ForestAtmosphere.tsx` | REUSE (Phase 3 work) | Height fog was considered and deferred (see §6). |
| Terrain splat shader | `ForestTerrain.tsx` | EXTEND | Regional ground character (§3.2). |
| Ruins and landmark architecture | `AncientRuins.tsx` | REFINE | UV fix, weathering and tint (§3.1). |
| Stone weathering | `stoneWeathering.ts` (new) | EXTEND | Shared, render-only material patch. |
| Temples | `SunkenWaterGateTemple3D.tsx`, `WhisperingAqueductTemple3D.tsx` | REFINE | Neutral weathered stone instead of slate-blue tints. |
| Water | `ForestWater.tsx` | REUSE | The baseline river still reads pale and milky from its reflection and sheen. A depth-faded shoreline needs scene depth (§6). |
| Lighting and shadows | `ForestAtmosphere.tsx` | REUSE | Shadow-frustum fitting is deferred: it needs real-GPU tuning. |
| Cinematics | `src/game/cinematics/*` | REUSE | No change. |
| Character | `PlayerModel.tsx` | **BLOCKED** | `explorer_base.glb` is missing. The console shows `[PlayerModel] Failed to load explorer assets` on both builds, and the fallback is used. Requirements are in `CREATIVE_DEVELOPMENT_HANDOVER.md` D5. The model was not retrieved. |

## 3. Improvements

### 3.1 Ruin stone: a real defect fixed, plus weathering (highest impact)
**Defect found:** every ruin GLB in `public/assets/models/ruins/` has **no UV set**. Only `crystal_relic.glb` and `stone_basin.glb` have `TEXCOORD_0`. This was confirmed by reading the GLB JSON chunks. `AncientRuins` and the Sunken temple assign textured PBR stone (`brick_moss_001`, `rustic_stone_wall`) to these meshes. Without UVs:
- the albedo, normal and AO maps each sample one constant texel;
- the normal map has no tangent frame.
As a result, the arches, columns, walls, stairs, bridge and cave entrance rendered as flat, dark olive blocks: the Gateway region averaged about 30/255 in the baseline. Tint or weathering changes cannot read on that.

**Fixes:**
- `ensureProjectedUVs(geometry)` (`src/game/engine/stoneWeathering.ts`) adds box-projected UVs (dominant normal axis, object space) once per geometry. It does not touch positions, indices or normals, so colliders and gameplay are unaffected. Geometries that already have UVs are skipped. It is called where the stone material is assigned (`AncientRuins.applyStoneMat`, Sunken temple `applyStone`). The Aqueduct temple renders these GLBs with their own *untextured* GLB materials, so for it the added UVs change nothing.
- `applyStoneWeathering(material, opts)` is a world-space, texture-free shader patch. It adds:
  - macro tonal variation;
  - moss on up-facing surfaces;
  - lichen patches on vertical faces;
  - vertical seepage streaks;
  - roughness variation;
  - an optional waterline, implemented but unused because temple water is dynamic.
  It uses `customProgramCacheKey` per parameter set.
- Ruin stone tints were lifted toward weathered limestone: `#b4cab9` → `#dcdccf` and `#a3ab9f` → `#cfcdc2`. The green cast now comes from procedural moss rather than a global tint.

### 3.2 Regional identity (terrain, render-only)
`ForestTerrain.tsx` injects per-region weights after the existing macro variation. The weights are built from the **existing** `WORLD_REGIONS_PHASE6` bounds with an 18 m soft edge. No new textures are sampled and no regions or locations were invented. The cache key is now `tideline_terrain_pbr_splat_v6_regional`.

| Region | Character | Observed effect (matched captures) |
|---|---|---|
| Verdant Woods | Reference, unchanged | Identical except for the river ruin in the distance (§3.1) |
| Shadow Thicket | Darker, damper litter | Moderate darkening of banks and litter |
| Forgotten Ruins | Paler, dusty, trodden soil | Visible: paving surrounds read drier and more neutral |
| Drowned Valley | Dark, wet silt | Subtle darkening |
| Abyssal Wilds | Darker overall, exposed rock on slopes | Moderate: darker, rockier slopes |
| Cloudspire Ridge | Cool, desaturated grass, pale exposed rock | Strong: cold, high-altitude palette |

Two limitations: the shader uses straight box bounds while the HUD uses `getRegionAt3D`'s wobbled boundary, so labels and ground can disagree by a few metres at borders. And regional identity applies to the 3D renderer only.

### 3.3 Temples
- **Sunken Water Gate:** floor, wall and arch tints changed from slate-blue (`#cbd5e1` / `#94a3b8` / `#64748b`) to neutral weathered stone (`#c2bdb1` / `#a29c91` / `#7c766c`), with interior-level weathering (less moss, more streaks). The GLB UV fix also applies here. **Not seen rendered** (§1).
- **Whispering Aqueduct:** the same tint and weathering on `floorMat`, `wallMat` and `archMat`, which are its procedural floors, walls and steps. Its GLB arches and columns keep their original untextured materials, and this is left for Codex (recommendation R4).

## 4. Preset behaviour

| Preset | Post-processing | Phase 7 effect |
|---|---|---|
| Low | **None** (unchanged) | Weathering, UV fix and regional ground are active. All are ALU-only, with no textures, passes or draw calls. |
| Medium | None (unchanged) | Same |
| High / Ultra / Cinematic | Unchanged composer | Same |

No preset, adaptive-quality, streaming, instancing or LOD setting was changed. The weathering is not gated by preset, because it adds no texture fetches or draws. It does add per-fragment ALU on ruin, temple and terrain pixels, and its cost on the AMD 740M is **unmeasured** (R1).

**Draw-call telemetry:** the HUD metric reads `gl.info.render.calls` after the frame. On High and above, that is after the EffectComposer's final pass, so it reports about 1 call. **High+ has no valid draw-call figure from this telemetry.** Phase 7 adds no meshes or materials beyond per-parameter shader variants: two ruin variants, three per temple and one terrain variant replacing the old one.

## 5. Evidence

Representative images are in `qa-artifacts/advanced-3d/`. Each is a before | after pair at 640×360 per side, built from the 1280×720 captures. Full-resolution captures stayed in the session scratchpad and are not committed.

| File | Kind | Preset | Before build | After build | What it shows |
|---|---|---|---|---|---|
| `verdant-camp-high_gameplay.jpg` | gameplay (fresh-save spawn) | High | `cd9832b` | final working tree | Camp unchanged (reference region). The distant Gateway ruin across the river gains texture. |
| `ruins-gateway-high_harness.jpg` | harness (−39, 52) | High | `cd9832b` | final | **Main result.** The arches change from flat dark olive (mean of the left-arch region 29.9/29.3/18.6 RGB) to textured, weathered stone (41.1/35.4/25.7), and the paving surround is paler and drier. |
| `ruins-gateway-low_harness.jpg` | harness (−39, 52) | **Low** (no post-processing, no shadows) | `cd9832b` | final | Same fix on Low (13.9/12.6/4.3 → 20.4/15.2/5.8). |
| `shadow-thicket-high_harness.jpg` | harness (70, −60) | High | `cd9832b` | terrain v6, before the UV fix and tint lift* | Damper, darker banks |
| `drowned-valley-high_harness.jpg` | harness (168, 28) | High | `cd9832b` | as above* | Subtle darker silt |
| `abyssal-wilds-high_harness.jpg` | harness (−50, 220) | High | `cd9832b` | as above* | Darker ground and rockier slopes |
| `cloudspire-ridge-high_harness.jpg` | harness (−28, −190) | High | `cd9832b` | as above* | Cool, desaturated, high-altitude palette (strongest regional change) |
| `aqueduct-interior-high_harness.jpg` | harness (temple resume) | High | `cd9832b` | final | Neutral stone instead of a blue cast on the procedural floor and steps. The change is small at this dark interior exposure (mean absolute pixel difference 5.9/765). HUD visible in this pair. |
| `fallback-2d-after.jpg` | 2D renderer smoke test | n/a | n/a | final | 2D world renders, with no page errors |

\* These pairs were captured before the last two stone edits (projected UVs and lighter ruin tints). Those edits do not touch the terrain shader, which is what these pairs compare. No ruin GLB stone appears in these frames.

**Matched-capture metric:** mean absolute RGB difference per pixel (0–765) between the stored before and after captures:

| Pair | Difference |
|---|---|
| Verdant camp | 8.7 (residual animation: fire, smoke, wind; distant ruin) |
| Ruins, High | 28.5 |
| Ruins, Low | 20.4 |
| Thicket | 26.7 |
| Drowned | 12.5 |
| Abyssal | 21.3 |
| Cloudspire | 34.3 |
| Aqueduct | 5.9 |

This measures change, not quality. Part of every value is animated foliage, fire and water.

**Validation run:**
- `npx tsc -b`: pass.
- `npm run lint` (oxlint): exit 0, no findings.
- `npm run build`: pass. Only the existing chunk-size advisory appears.
- Harness runs on High (seven spots plus the temple) and Low (Ruins): `pageerror` none and no shader or GLSL console messages on either build. The only console error on both builds is the existing `[PlayerModel] Failed to load explorer assets` (missing model).
- 2D fallback smoke test: one 2D canvas, HUD present, no errors.

**Harness artefacts recorded (not regressions):**
- The first "after" Verdant capture (15 s wait) lacked the camp props because the models had not finished loading. With a 35 s wait, both builds show them.
- **Ultra and Cinematic:** after a 60 s wait, *both* the baseline and the after build show the app's existing load-timeout fallback, "The 3D scene could not finish loading. Playing in 2D." This is SwiftShader load time. Ultra and Cinematic rendering of the Phase 7 changes is therefore **unverified** in this environment, and needs the real-GPU pass (R1). The shader variants are the same across presets apart from three.js shadow defines, and High (shadows on) compiles and renders.


## 6. Not done (pending or blocked)

- **Height fog (VISUAL_DIRECTION #3):** pending. It needs a fog-chunk change shared by terrain, vegetation, impostors, water, ruins and temples. Without real-GPU testing, the regression risk to puzzle readability and temples was judged too high.
- **Light shafts (#5), shadow fitting (#6), cinematic camera polish (#11), additional HDRIs (#9), depth shoreline (#10):** pending.
- **Ruin storytelling beyond weathering (#8):** instanced rubble, decals, soot and chisel marks are pending.
- **Character (#12):** BLOCKED (missing model).
- **Regional flora/fauna, sound, light and weather differences:** pending. Only ground and stone character changed.

## 7. Provenance

No new asset files. All Phase 7 changes are original procedural shader code and computed UVs. The existing CC0 Poly Haven textures (`brick_moss_001`, `rustic_stone_wall`, terrain set) and existing ruin GLBs are reused as recorded in `ASSET_ATTRIBUTIONS.md`. No AI imagery or geographic data was generated. The Forgotten Valley illustration was not used.

## 8. Integration risks and recommendations

**Integration risks**
- `AncientRuins.tsx`, both temple files and `ForestTerrain.tsx` will conflict textually with any Codex edits to the same material blocks. The changes are small and local.
- `ensureProjectedUVs` mutates cached GLB geometries, adding a `uv` attribute. Any future code that relies on these geometries *lacking* UVs, which is unlikely, would see a change.
- The terrain shader assumes `vWorldXZ` is world XZ, which holds while the terrain mesh sits at the origin.

**Recommendations**
- **R1:** Measure every preset on the AMD 740M at 1280×720, comparing these files against `cd9832b`, before deciding whether weathering should be gated on Low.
- **R2:** Re-author or re-export the ruin GLBs with real UVs (and tangents) at the next asset pass. Projected UVs are a stopgap.
- **R3:** Make the terrain weights use the same wobbled boundary as `getRegionAt3D`, or move region evaluation into a shared GLSL chunk.
- **R4:** Assign the weathered stone materials to the Aqueduct's GLB arches and columns, if the owner wants visual parity with the Sunken temple.
- **R5:** Implement height fog and light shafts behind preset flags, then re-run the matched captures with this harness.
