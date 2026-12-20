# The Hidden Atlas — Visual Direction

Status: v0.1 · 14 December 2026 · Owner-approved direction (DECISION_LOG D-004). Companion to `UI_DESIGN_SYSTEM.md` and `PROJECT_MASTER_PLAN.md` §2.2.

## 1. North star

> A real explorer, in a real-feeling place, working out how something ancient was built and why it was hidden.

Grounded cinematic realism: believable terrain, light that behaves, materials that show age and use, and interfaces that look like things an expedition would actually carry. Restraint is the signature — fewer, better-lit things; no glow, no ornament for its own sake. Quality comes from **lighting, composition, material choice and environmental storytelling**, as the master plan requires, not from expensive effects.

### Reference lessons (inspiration only — nothing copied)
| Reference | What we take |
|---|---|
| Uncharted 4 | Grounded locations with a strong sense of place; light and colour that guide the eye; exploration framed like film shots |
| Indiana Jones and the Great Circle | Archaeological atmosphere; investigation through documents, photographs and tools; period-authentic interface |
| Shadow of the Tomb Raider | Natural environments (moss, roots, water) reclaiming ancient architecture; scale and verticality |
| Red Dead Redemption 2 | Environmental atmosphere (weather, time of day, fog); the journal as a lived-in physical object |
| Myst | Environmental mystery; puzzles as real machines that explain themselves |

## 2. Quality targets by area

### Environments and geography
- Terrain follows real geomorphology: drainage, scree under cliffs, floodplains, terraces. No decorative mountains.
- Silhouettes read at distance in three planes (foreground framing, mid-ground subject, hazed backdrop).
- Vegetation is species-appropriate and varied (age, lean, colour variation); raw-asset green saturation is pulled back ~10–15% in grading.
- Water behaves: shoreline wetting, foam at obstacles, sky reflection with Fresnel, believable colour by depth/sediment.
- Every scene carries one **story trace**: a camp, rope line, survey peg, tool marks, a dated inscription, an earlier expedition's cache.

### Locations and architecture
- Culturally and geographically distinctive: materials, construction methods and ornament come from research, not generic "ruins". Each region gets a one-page reference dossier (sources, construction logic, local palette) before modelling.
- Weathering is physical: water staining at the base, lichen/moss on the weather side, salt bloom, spalling, root damage, soot, repairs from later eras.
- Asymmetry and collapse follow structural logic (arches fail at haunches; walls fall outward).
- Interior spaces: single dominant light source, believable bounce, dust and breath-visible air only where justified.

### Characters
- Proportionate, practical expedition wear: canvas, wool, leather, brass fittings; layered, scuffed, region-appropriate. No heroic armour, no emissive trinkets.
- Animation grounded: weight shifts, hand-on-wall, pause-to-inspect. Inclusive body and skin options (master plan §7.4).
- Faces/hands are rarely in close-up in-game; invest in silhouette and cloth first.

### Lighting (the biggest lever)
- Key light is the sun or a single believable artificial source; fill comes from sky/bounce. Colour temperature does the storytelling: ~3000K lantern, ~4500K low sun, ~6500K overcast; shadows lean cool.
- Define per-location **time-of-day and weather palette** (dawn mist, harsh noon, golden hour, overcast, storm, night with one lantern). Avoid default mid-day flatness.
- Exposure: allow dark shadows and bright highlights; protect puzzle readability with local fill, not global brightness.
- Light shafts only where geometry justifies them (canopy gaps, doorways, shafts in caves), low strength.
- No glow halos around interactables; use ground-truth cues: lamp light, worn handholds, scratch marks, a tool left nearby.

### Maps
- Real survey language: contours, hachures, grid references, scale bar, magnetic variation note, surveyor's hand. Some maps are *found* historic maps with different conventions and errors (evidence of reliability, §4.7).
- Paper behaves like paper: fold lines, foxing, pencil vs ink, tape repairs. Subtle, not costume.
- Unsurveyed ground is blank, not locked.

### Journals and records
- The Journal is a physical field book: stitched binding, leather/canvas cover, cool-cream pages, ink/pencil, pasted prints with numbered captions, measured sketches, scientific diagrams, specimen pages, rubbings, receipts and telegrams.
- Typography: typewriter/stamped for official records; legible handwriting for the player's notes; mono for catalogue numbers.
- Information clarity beats prop detail: every page has a readable focal element and headings.

### Photographs and diagrams
- Period-appropriate processing (grain, vignette, limited dynamic range) applied consistently via a shared shader/CSS filter, **not** by baking unrelated styles into each asset.
- Scientific diagrams: clean line, labelled, with scale; they teach the mechanic the puzzle needs.

### Puzzles
- Puzzles are **mechanisms in the world** (Myst): materials, wear patterns and inscriptions explain function. Playfield readability first: high contrast, uncluttered, scaled for touch.
- State by shape, position, sound and text — never colour or glow alone.
- No timers unless the puzzle is explicitly about time.

### UI / HUD
- Minimal overlays; information appears on demand and reads as in-world (notes, compass, watch) where possible. Composition follows film framing (rule of thirds, safe margins). See `UI_DESIGN_SYSTEM.md`.

### Audio-visual restraint
- Ambient first (wind, water, insects, stone). Music enters for discovery, never as wallpaper.
- Effects budget goes to light, fog and material response before particles.

## 3. Regional identity

Each continent/expedition defines: (1) **light** (sun angle, haze, sky colour), (2) **materials** (stone type, timber, metal, soil), (3) **architecture logic**, (4) **flora/fauna**, (5) **cultural references**, (6) **weather**, (7) **palette** — expressed through `[data-region]` tokens for UI and an equivalent lighting/material preset for 3D. Never reuse one scene with a recolour. Sample starting points (to be researched, not assumed): arid limestone and ochre light; high-altitude cold desert with thin blue shadows; monsoon forest with rain-dark stone; polar steel-grey with low sun. Treat real cultures with research and respect; mark fiction vs reality per master plan §3.4.

**Status (Phase 7, Forest Basin 3D regions only):** ◐ partial. The six existing regions now differ in ground and stone character through a render-only terrain shader:
- Verdant Woods is the unchanged reference.
- Shadow Thicket has darker damp litter.
- Forgotten Ruins has pale, dusty, trodden soil.
- Drowned Valley has dark wet silt.
- Abyssal Wilds is darker, with exposed rock on slopes.
- Cloudspire Ridge has cool, desaturated grass and pale rock.
Ruin and temple stone is weathered as well. Light, flora/fauna, weather, sound and `[data-region]` UI tokens per region are still pending, and the 2D renderer is unchanged. No new locations were invented. See `ADVANCED_3D_REALISM_REPORT.md`.

## 4. Practical Three.js improvements for Codex (no engine replacement)

Based on `PHASE6_STAGE5_GRAPHICS_ARCHITECTURE.md` and a read of `ForestAtmosphere.tsx` / `GraphicsSettings.ts` (R3F, ACES Filmic, fog, procedural sky dome, drei `Environment` HDRI, directional shadow light, `EffectComposer` with N8AO + Bloom (threshold 1.08, intensity 0.42) + Vignette, existing `sunRaysEnabled`, `particleMultiplier`, adaptive quality). Order is by value per cost. **Status as of Phase 7 (final creative checkpoint on `design/creative-complete`, after `cd9832b`; see `3D_VISUAL_ENHANCEMENT_REPORT.md` and `ADVANCED_3D_REALISM_REPORT.md`):** ✅ implemented · ◐ partial · ☐ pending · ⛔ blocked. Line numbers/values should be re-verified against Codex's current branch.

| # | Change | Where | Cost | Preset gate |
|---|---|---|---|---|
| ✅ 1 | **Colour grade**: teal-leaning shadows, warm highlights, foliage saturation −10–15%, slight contrast curve. Use postprocessing `LUT3DEffect` (small 32³ LUT) or `HueSaturation` + `BrightnessContrast` merged into the existing composer. | `ForestAtmosphere.tsx` EffectComposer | Very low (one merged pass) | All with `postProcessing` |
| ✅ 2 | **Calm the bloom**: raise threshold or drop intensity (~0.42 → ~0.2); let only true emissives (lantern, sun disc) bloom. Removes the "unrealistic glow" look. | same | None | — |
| ☐ 3 | **Height-based fog**: replace uniform fog with exponential height fog (inject into fog chunk via `onBeforeCompile`, or a shared shader chunk) so valleys fill with haze while ridges stay clear; tint toward the sky horizon colour. | `ForestAtmosphere.tsx`, terrain/vegetation materials | Low | All |
| ◐ 4 | **Atmospheric perspective check**: make sure impostors, distant chunks and the water shader all use fog so far layers lose contrast like the home plate does. | `ForestVegetation.tsx`, impostor materials | Low | All |
| ☐ 5 | **Light shafts**: implement the existing `sunRaysEnabled` flag as a handful of additive, camera-facing quads/cones under canopy gaps with noise-animated opacity (very low, ≤ 0.08) rather than full-screen god-rays. | `ForestAtmosphere.tsx` | Low–medium | high+ |
| ☐ 6 | **Shadow quality**: fit the directional shadow frustum to the player (smaller, stable box, texel snapping), tune bias/normalBias, soft PCF; add a cheap blob/contact shadow under props on lower presets. | `ForestAtmosphere.tsx` | Low | per preset |
| ✅ 7 | **Material variation**: per-instance colour jitter (`instanceColor`) and scale/lean jitter for trees, rocks, ruins; world-space macro-variation noise on terrain to break tiling; drive roughness by wetness near water. Reduce uniform brightness of leaf albedo. | `ForestVegetation.tsx`, `ForestTerrain.tsx` | Low | All |
| ◐ 8 | **Ruin storytelling**: decals/texture overlays for water lines, moss on the weather side, soot, chisel marks; instanced rubble at wall bases; a small library of human-trace props (rope, pegs, tarp, crates, a cold fire pit and lantern already exist). | `AncientRuins.tsx`, new prop files | Low–medium | density by preset |
| ◐ 9 | **Sky/time-of-day sets**: ship 3–4 HDRIs (low sun, overcast, dusk, night) and drive fog/sun colour from a single `TimeOfDay` preset. Sun disc + warmer low-angle light for golden hour. | `ForestAtmosphere.tsx`, `public/assets/env/` | Low (one 1k HDR each) | — |
| ◐ 10 | **Water finishing**: depth-faded shoreline and foam using the scene depth where available; restrained specular; keep planar reflections to `waterReflections` presets. | `ForestWater.tsx` | Low–medium | high+ |
| ☐ 11 | **Cinematic-only camera polish**: FOV 38–50° for hero shots, subtle breathing/handheld, shallow depth-of-field and 2.39:1 letterbox in cinematics only, film grain ≤ 0.03. Never in gameplay. | `src/game/cinematics/*` | Low (cinematic only) | cinematic |
| ⛔ 12 | **Character grounding**: cloth roughness/AO tuning, remove or shrink emissive amulet glow, lantern as a warm (~2700K) point light with ±3% flicker and a short falloff; pooled lights already limited to 4 slots. | player/camp prop files | Low | All |
| ◐ 13 | **Ambient life**: fewer, better particles (dust in light shafts, midges near water at dusk) in place of generic floating particles. | `ForestAtmosphere.tsx` | Low | scale with `particleMultiplier` |

Implementation notes:
- #1: HueSaturation −0.12 + contrast +0.07, merged with the vignette (High+).
- #2: threshold 1.2, intensity 0.22.
- #4: region fog is blended 50% toward a neutral haze, and water now uses fog. Height fog (#3) is still pending.
- #7: per-instance foliage tint and terrain macro variation (Phase 3). Phase 7 adds per-region ground character for all six 3D regions (terrain shader weights from `WORLD_REGIONS_PHASE6` bounds) and world-space macro variation on ruin and temple stone (`stoneWeathering.ts`). Instanced rocks keep the Phase 3 treatment.
- #8 (partial, Phase 7): the ruin GLBs have no UVs, so their stone textures had collapsed to one flat texel. `ensureProjectedUVs` now adds projected UVs where stone materials are assigned (re-exporting the GLBs with real UVs is still recommended). Also procedural moss on up-facing stone, vertical seepage streaks and roughness variation on the Gateway ruins, the observatory cabinet stone and the Sunken Water Gate and Whispering Aqueduct temple shells. It is render-only, with no textures, no colliders and no new draws. Instanced rubble, soot, chisel marks, decals and new human-trace props are still pending. A waterline option exists in the shader but is not used yet: temple water levels are dynamic, and world water heights would need canonical values from Codex.
- #9: the sky was regraded to slate/haze. Additional HDRIs are not done.
- #10: the water sheen and foam were calmed and fog added. Depth-faded shoreline is not done.
- #12: blocked, because the explorer model (`explorer_base.glb`) is missing. Requirements are in `CREATIVE_DEVELOPMENT_HANDOVER.md` D5.
- Still pending after Phase 7: #3 height fog (needs a shared fog-chunk change across many materials, including temples, so it was judged too risky without real-GPU testing), #5 light shafts, #6 shadow fitting, #11 cinematic camera polish, additional HDRIs (#9) and depth shoreline (#10).
- #13: daytime fireflies were toned down to dust motes.

Guardrails: keep puzzle fields readable (grade and fog never applied inside puzzle boards); every addition must be switchable off by preset and covered by the existing adaptive-quality loop; measure against the baseline in `PERFORMANCE_REPORT.md` (AMD 740M, 1280×720) before enabling by default.

## 5. Asset strategy (realistic, performance-conscious, licence-safe)

### Licence policy
1. Only assets with a **recorded, verified licence** ship. Acceptable: CC0 sources (e.g. Poly Haven, ambientCG), the team's own photography/renders/code, and commissioned work with a written rights assignment. Not acceptable: assets scraped from the web, "free to use" images without a licence text, game-ripped or marketplace assets whose terms exclude real-time web distribution (e.g. engine-restricted libraries).
2. **AI-generated artwork (owner decision D-005, 14 December 2026): permitted** for original fictional key art, loading screens, environment concepts and location illustrations, subject to the tool's usage rights allowing commercial distribution and a documented provenance record (tool and version, date, prompt or brief, any reference inputs, licence/terms snapshot, who approved it). **Prohibited:** presenting generated imagery as authentic historical photographs, archaeological evidence, or verified depictions of real cultural traditions or real people; in-game records that are fiction must stay labelled or framed as fiction (master plan §3.4). Generated art must not imitate a living artist's identifiable style or reproduce third-party characters, logos or game assets.
3. Extend `ASSET_ATTRIBUTIONS.md` into a register: *file · source URL · author · licence · date verified · verified-by · status (VERIFIED / PENDING / BLOCKED) · hash*. Anything PENDING or BLOCKED must not be imported by shipped screens. **Known BLOCKED:** `src/assets/environments/forgotten-valley.png` (unresolved licence; no longer used by Home); owner reports several existing models are also unresolved — they need an audit pass.
4. References for art are for study only; they never enter the repository.

### Budgets (proposals, to be validated by Codex against the 740M baseline)
| Item | Target |
|---|---|
| Home first paint | 0 additional image bytes today (procedural plate). Final key art: ≤ 250 KB AVIF/WebP at 1600×900 plus ≤ 120 KB mobile crop, preloaded |
| Per-scene downloads | Stream by region/chunk (already chunked); ≤ 25 MB to first interactive in a region |
| Textures | 1k default, 2k only for hero surfaces; KTX2/Basis (`public/basis` exists) for GPU upload; shared atlases and trim sheets |
| Models | GLB with Draco/meshopt; 3 LODs for architecture, impostors for vegetation (existing); instancing for repeats |
| Draw calls | Desktop ≤ ~300, mobile ≤ ~150 in view (merge/instance to stay inside) |
| GPU memory | ≤ ~256 MB on mobile-class devices |
| Post-processing | ≤ 3 full-screen passes on default preset; none on low |
| Mobile | Drop to medium/low presets automatically; no DOF, no AO below medium |

### Production approach
- **Kit-based architecture:** one trim sheet + a modular kit per culture (blocks, arches, lintels, steps, damaged variants) assembled and weathered with decals, not unique meshes.
- **Photogrammetry-style materials:** CC0 PBR sets graded to the palette; per-region tint maps rather than new textures.
- **Photographs and journal props:** shot/rendered in-house or commissioned; built as a reusable "prop photo" pipeline (scan/photo → crop → film filter in CSS/shader).
- **Cinematic stills:** generate from the engine itself (the game's own camera) to guarantee consistency and licence cleanliness.

### Required assets (documented gaps — none are fabricated here)
| Asset | Needed for | Interim treatment |
|---|---|---|
| Home key-art plate (photographic, painted, commissioned or generated under D-005; 16:9 + mobile crop) | Adventure Home | Procedural establishing shot (`cinematicScene.ts`) — **temporary** |
| Engine-rendered hero shot of Forest Basin | Home alternative with zero licensing risk | Capture from the 3D world once Codex's lighting pass (§4 #1–5) lands |
| Region reference dossiers + photographs | Every new region | — |
| Cool-cream book paper, leather/canvas cover, ledger paper textures (CC0 or own) | Journal, sheets | Flat colour tokens |
| Survey-map base elements (contour brushes, grid, scale bar), stamps, handwriting/typewriter fonts (OFL, verified) | Maps, Journal | System serif/mono |
| Architecture kits and decals per culture | 3D locations | Existing CC0 ruins |
| Ambient audio library | Atmosphere | Existing synth |

## 6. Temporary treatments register
- `src/components/brand/cinematicScene.ts` — **TEMPORARY procedural placeholder (not to be refined further)**, not final-quality art. It demonstrates composition, atmospheric perspective, rim light and grade; replace with real key art or an engine render.
- System fonts instead of brand typefaces.
- Legacy neon HUD and map screens remain until later UI tasks.

## 7. Review checklist for any new scene or screen
1. Is there a clear focal point and three depth planes? 2. Is the light motivated, with colour temperature doing storytelling? 3. Do materials show believable age and use? 4. Is there one human/archaeological trace? 5. Is it regionally specific, not generic? 6. Is the interface minimal and readable? 7. Are state and puzzle cues independent of colour/glow? 8. Are all assets licence-verified and within budget? 9. Does it degrade gracefully on low presets and with reduced motion?

## Addendum: interface layer (premium pass)

The premium pass (PREMIUM_VISUAL_DIRECTION.md) keeps this direction for scenes and applies the same
restraint to the interface: ivory paper and ink for the Journal, charcoal and bronze for field
instruments, no glow, no neon and no emoji. The retired radar, neon region title and "energy signature"
copy came out of the HUD for the same reason this document gives for scenes: no ornament for its own sake.
No AI-generated or external imagery was added (ASSET_ATTRIBUTIONS.md §9).
