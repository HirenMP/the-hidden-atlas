# The Hidden Atlas — 3D Asset Attributions & License Verification

All external 3D models, HDRI environments, and PBR textures used in **The Hidden Atlas** (formerly TIDELINE) have been locally bundled under `public/assets/` and `public/basis/` with verified licenses suitable for personal and commercial interactive applications.

---

## 1. Environment, Forest Flora, Rocks & Ancient Montaigle Ruins (CC0 1.0 Public Domain)

**Source:** [Poly Haven — Pine Forest Collection](https://polyhaven.com/collections/pine_forest) (via BabylonJS/Assets modified & compressed glTF export)  
**License:** **CC0 1.0 Universal (Public Domain Dedication)**  
**URL:** https://creativecommons.org/publicdomain/zero/1.0/

Assets extracted cleanly into bottom-centered prototype GLBs:
- `public/assets/models/forest/trees_pine.glb` (`pine_tree` prototypes + bark/twig PBR textures)
- `public/assets/models/forest/trees_fir.glb` (`fir_tree` prototypes + bark/twig PBR textures)
- `public/assets/models/forest/saplings.glb` (`fir_sapling` & `pine_sapling` prototypes)
- `public/assets/models/forest/undergrowth.glb` (`fern_02`, `grass_medium_01`, `moss_01`, `pine_cover`, `dead_tree`, `tree_trunk`, `tree_roots_01`, `tree_roots_02`, `dry_branches_medium_01`)
- `public/assets/models/forest/rocks_moss.glb` (`rock_moss_set_01`, `rock_moss_set_02`)
- `public/assets/models/forest/ruins_montaigle.glb` (`montaigle_ruins_01`, `montaigle_ruins_02`, `montaigle_ruins_03`)
- `public/assets/models/forest/broadleaf_oak_hero.glb`, `broadleaf_oak_lod.glb` (`island_tree_02`, simplified Hero & Far LODs — Poly Haven CC0)
- `public/assets/models/forest/broadleaf_canopy.glb` (`pachira_aquatica_01` broadleaved forest canopy trees — Poly Haven CC0)
- `public/assets/models/forest/shrub_dense_01.glb`, `shrub_dense_02.glb`, `shrub_dense_03.glb` (`shrub_01`, `shrub_02`, lush woodland bushes — Poly Haven CC0)
- `public/assets/models/forest/plant_broadleaf.glb`, `plant_nettle.glb` (`calathea_orbifolia_01`, `nettle_plant` — Poly Haven CC0)
- `public/assets/models/forest/root_cluster_01.glb`, `tree_stump_01.glb` (`root_cluster_01`, `tree_stump_01` — Poly Haven CC0)

---

## 2. PBR Ground, Trail, Bark & Ancient Stone Textures (CC0 1.0 Public Domain)

**Source:** [Poly Haven Textures](https://polyhaven.com/textures)  
**License:** **CC0 1.0 Universal (Public Domain Dedication)**  

Bundled 1K PBR Texture Sets (`Diffuse`, `nor_gl`, `Rough`, `AO`, `Displacement`):
- `public/assets/textures/forest_ground_04/` — Forest floor moss, soil, and needles
- `public/assets/textures/brown_mud_leaves_01/` — Damp earth & fallen woodland leaves
- `public/assets/textures/rocky_trail/` — Earthen rocky trail and river shore gravel
- `public/assets/textures/brick_moss_001/` — Moss-covered ancient carved stonework
- `public/assets/textures/rustic_stone_wall/` — Weathered ancient ruins masonry
- `public/assets/textures/bark_brown_01/` — Natural tree bark
- `public/assets/textures/leafy_grass/` — Mossy emerald forest grass & leaf litter
- `public/assets/textures/forest_leaves_04/` — Damp autumn/woodland fallen leaves floor
- `public/assets/textures/dirt_floor/` — Dark muddy forest trail & riverbank soil

**Individual Poly Haven Props (CC0 1.0):**
- `public/assets/models/props/stone_fire_pit/` — `stone_fire_pit`
- `public/assets/models/props/wooden_lantern_01/` — `wooden_lantern_01`

---

## 3. HDRI Environmental Lighting (CC0 1.0 Public Domain)

- `public/assets/env/forest_slope_1k.hdr`  
  **Source:** [Poly Haven HDRIs](https://polyhaven.com/a/forest_slope) (via `pmndrs/market-assets`)  
  **License:** **CC0 1.0 Universal**

---

## 4. Camp, Ruins Architecture, Equipment & Forest Wildlife (CC0 1.0 Public Domain)

**Source:** [Quaternius Free Game Assets](https://quaternius.com/) (via `trebeljahr/quaternius-showcase` GLB distribution)  
**License:** **CC0 1.0 Universal (Public Domain Dedication)**

- Explorer Equipment & Camp:
  - `public/assets/models/camp/backpack.glb` (Survival Pack — Explorer Rucksack)
  - `public/assets/models/camp/tent.glb` (Survival Pack — Canvas Tent)
  - `public/assets/models/camp/bonfire.glb` (Survival Pack — Firewood Structure)
  - `public/assets/models/camp/wood_log.glb` (Survival Pack — Campfire Seat / Log)
- Ruins & Bridges:
  - `public/assets/models/ruins/arch.glb` (Modular Dungeon Pack)
  - `public/assets/models/ruins/column.glb`, `column_broken.glb` (Modular Dungeon Pack)
  - `public/assets/models/ruins/stairs.glb`, `stone_wall.glb`, `cave_entrance.glb` (Modular Dungeon Pack)
  - `public/assets/models/ruins/bridge.glb`, `bridge_center.glb` (Platformer Game Pack)
  - `public/assets/models/ruins/stone_basin.glb` (Medieval Village Pack)
  - `public/assets/models/ruins/crystal_relic.glb` (RPG Items Pack)
- Forest Wildlife (Rigged & Animated):
  - `public/assets/models/wildlife/deer.glb` (Animals Pack)
  - `public/assets/models/wildlife/fox.glb` (Animals Pack)

---

## 5. Playable Human Explorer & Soaring Birds

- `public/assets/models/explorer_base.glb`  
  **Source:** `mrdoob/three.js` (`examples/models/gltf/Soldier.glb`)  
  **Origin & License:** Mixamo character & skeletal rig (Idle, Walk, Run, TPose) distributed in Three.js under Three.js repository MIT / Adobe Mixamo Free Commercial Use Terms. May be bundled into compiled interactive games and apps free of royalties; raw file redistribution restricted under Mixamo terms. Augmented in-engine with CC0 explorer backpack, leather utility belt, brass/wooden lantern, Aquifer crystal amulet, and custom skeletal animation clips (Jump, Fall, Land, Sprint, Inspect, Interact).

- `public/assets/models/wildlife/stork.glb`  
  **Source:** `mrdoob/three.js` (`examples/models/gltf/Stork.glb`, Rome / Ro.me interactive bird morph-target mesh, Apache-2.0 / MIT).

---

## 6. Runtime Decoders & Open-Source Engines

- `public/basis/basis_transcoder.js`, `basis_transcoder.wasm` — Three.js / Binomial Basis Universal (Apache-2.0)
- `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing` (MIT)
- `@react-three/rapier` / `@dimforge/rapier3d-compat` (Apache-2.0)

---

## 7. Phase 6 Stage 3 Procedural Extensions

- **Interactive World Map & Fog-of-War Canvas:** Custom 2D HTML5 Canvas terrain relief shader & archaeological field chart (`src/components/world/InteractiveWorldMap.tsx`).
- **Drowned Valley, Shadow Thicket, Forgotten Ruins & Cloudspire Ridge Landmarks:** Reuses CC0/MIT stone ruins (`AncientRuins.tsx`), custom procedural waterfall/stream/channel ribbons & Skyfall Cascade curtain (`ForestWater.tsx`), procedural astronomical rings (`torusGeometry`), and procedural mossy rock grotto mounds (`dodecahedronGeometry` with shared `mossyStoneMat`). No external proprietary assets added.


---

## 8. Global atlas geography (Natural Earth, public domain)

| Field | Record |
|---|---|
| Dataset | Natural Earth vector, 1:110m `ne_110m_admin_0_countries.geojson` (used only to group land by its `CONTINENT` attribute) and `ne_110m_land.geojson` (coastline base layer) |
| Exact source | `https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/` (mirror of naturalearthdata.com); repository `VERSION` file read `5.2.0-pre` (master branch, retrieved 2026-12-14; commit SHA could not be read because GitHub API access was not enabled for that repository) |
| Authors | Tom Patterson, Nathaniel Vaughn Kelso and Natural Earth contributors |
| Licence | Public domain. Verified 2026-12-14 against https://www.naturalearthdata.com/about/terms-of-use/ ("All versions of Natural Earth raster + vector map data … are in the public domain … No permission is needed … Crediting the authors is unnecessary.") |
| Attribution | Not required. Courtesy citation shown on the atlas: "Natural Earth 1:110m (public domain)" |
| Files fetched | countries 838,726 bytes, sha256 `6866c877d39cba9c357620878839b336d569f8c662d3cfab4cb1dbe2d39c977f`; land 138,160 bytes, sha256 `9e0729ee253ca7d7a5c4ae9395fb1902264c5377c52e224d13dd85010e2835d9`. Raw downloads are NOT committed. |
| Derived asset | `src/components/atlas/worldGeo.ts` (~194 KB, ~67 KB gzip, lazy-loaded chunk). Generated by `scripts/build-atlas-geo.mjs`: Equal Earth projection, coordinates rounded to 0.1 unit, continent outlines only |
| Not used | NASA imagery, relief rasters, AI-generated coastlines, hand-drawn silhouettes, national boundaries |
| Sensitivity | Countries are merged by continent; internal borders are never drawn. "Seven seas (open ocean)" islands appear only as neutral land. Disputed territories carry no territorial styling. Natural Earth’s own continent assignment is used as-is (for example, it places Russia in Europe); the atlas makes no claim beyond orientation |

---

## Policy: AI-generated artwork (DECISION_LOG D-005)

AI-generated art is permitted for original fictional key art, loading screens, environment concepts and location illustrations, provided usage rights allow commercial distribution and provenance is recorded here **before** the file is imported: tool and version, date, prompt/brief, reference inputs, terms snapshot, approver. It must never be presented as an authentic historical photograph, archaeological evidence or a verified depiction of a real cultural tradition. Status values: VERIFIED / PENDING / BLOCKED. Currently BLOCKED: `src/assets/environments/forgotten-valley.png` (unresolved licence; not used by any screen).

| File | Tool/version | Date | Brief | References | Terms | Approver | Status |
|---|---|---|---|---|---|---|---|
| _(none yet)_ | | | | | | | |

## 9. Premium interface pass (design/premium-experience): no AI-generated or external assets

Audited in premium Phase 11. **No AI image, audio, video or 3D generation was used, and no external asset
was added.** The AI-generation table above stays empty.

* The session exposed connectors to two hosted generation services (an image/video/3D generator and a
  design-template service). Both need an account, and their generation is billed or credit-based. Using
  them would also have meant uploading project material to a third party. The brief forbids sign-ups,
  paid usage and unapproved uploads, so neither was called. No Higgsfield or Canva tool was invoked.
* New visuals in this pass are original hand-written SVG and CSS:
  * `src/components/world/HudIcon.tsx`: 14 thin-line field icons (journal, map, settings, touch, keys,
    home, kit, mist, rain, sound, muted, needle, contour, act). They are original geometry drawn in code,
    with no traced or third-party icon set.
  * HUD, pause sheet, Journal and field-notes styling are CSS on the existing token system
    (`src/styles/atlas-tokens.css`).
* Existing, unchanged dependency: `src/index.css` imports Inter, Outfit and JetBrains Mono from Google
  Fonts (SIL Open Font License 1.1). This predates the premium pass. It is the only off-origin request the
  page makes, and it carries no game data.
