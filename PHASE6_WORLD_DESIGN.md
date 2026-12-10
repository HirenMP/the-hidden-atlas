# TIDELINE — PHASE 6 WORLD DESIGN
**Title:** TIDELINE — The Lost Civilization (*Every river remembers.*)  
**Phase:** 6 — Open-World Expansion & Cinematic Exploration  
**Baseline Checkpoint:** `14ff48b`

---

## 1. World Scale & Coordinate Continuity

- **Origin & Legacy Compatibility:** `(0, 0)` in 3D remains 2D `(1200, 1200)` at `WORLD_SCALE_2D_TO_3D = 0.14`. All existing Phase 1–5 landmarks (`CAMP_POS_3D`, `SUNKEN_GATE_POS_3D`, `AQUEDUCT_POS_3D`, `RESERVOIR_POS_3D`, `HIDDEN_CAVE_POS_3D`) retain their exact world coordinates and save compatibility.
- **Expansion Target (~3× Traversable Area):**
  - Core Phase 1–5 Valley: `336m × 336m` (`112,896 m²`, `[-168, +168]`)
  - Expanded Phase 6 Basin: `580m × 580m` (`336,400 m²` = **2.98× area**, `[-290, +290]`)
- **Natural Geographic Boundaries:** Mountain ridges, sheer river gorges, waterfalls, and dense impassable cliffside canopies replace artificial walls.

---

## 2. Six Interconnected Regions

| # | Region | Approximate 3D Sector | Signature Landmarks & Biome |
|---|---|---|---|
| **1** | **The Verdant Woods** | `x: -170..+40, z: -170..+40` | Explorer Camp, Sunken Water Gate, giant oaks, muddy trails, river crossings |
| **2** | **The Shadow Thicket** | `x: +20..+175, z: -170..+10` | Overlapping broadleaf canopies, hanging vines, ravines, Whispering Aqueduct |
| **3** | **The Forgotten Ruins** | `x: -170..+40, z: +40..+175` | Mossy Aqualith plazas, broken statues, Silent Reservoir, reclaimed streets |
| **4** | **The Drowned Valley** | `x: +115..+290, z: -80..+240` | **Stage 2 Showcase** Emerald Cascade Waterfall, plunge pool, flooded ruins, rocky shores |
| **5** | **The Abyssal Wilds** | `x: -290..+80, z: +165..+290` | Colossal ancient trees, root tunnels, deep fog, mysterious energy signatures |
| **6** | **The Cloudspire Ridge** | `x: -290..+290, z: -290..-165` | Mountain trails, rope bridges, Ancient Observatory, panoramic basin overlooks |

---

## 3. Stage 2 Cinematic Exploration Showcase Corridor

Before expanding all six regions, Stage 2 establishes the visual and performance benchmark along a continuous playable corridor from **The Verdant Woods** eastward into the **Drowned Valley Overlook**:
- **Trail:** Branches east from the river crossing toward `(x: +132, z: -6)` onto an elevated mossy cliff ledge (`y ≈ +8.5m`).
- **Landmark:** Ruined Aqualith lookout colonnade + **Emerald Cascade Waterfall** (`x: +154, z: +10`) plunging 14m into a foaming turquoise plunge pool.
- **Viewpoint:** Discoverable **Drowned Valley Overlook** (`viewpoint_drowned_overlook`) with optional panoramic cinematic camera reveal.

---

## 4. Stage 3 Open-World Map Expansion & The Drowned Valley

- **Expanded Playable Footprint:** `TERRAIN_SIZE_3D = 600m` (`PLAYABLE_HALF_EXTENT_3D = 285m`, `570m × 570m` traversable basin, ~2.98× Phase 1–5 area) with `240 × 240` heightfield/terrain resolution (`2.5m` cell spacing).
- **Six-Region World Architecture (`src/game/world/worldRegions.ts`):**
  - **Completed in Stage 3:** `verdant_woods`, `shadow_thicket`, `forgotten_ruins`, and **The Drowned Valley** (`drowned_valley`).
  - **Stage 4 Placeholders:** `abyssal_wilds` (southwest) and `cloudspire_ridge` (north, with Stage 3 foothills at `z < -180`).
  - Organic sinusoidal boundary transitions via `getRegionAt3D(x, z)`.
- **New Drowned Valley Landmarks & Codex:**
  - **Emerald Cascade Waterfall & Plunge Pool** (`x: 152, z: 10`) with cliff-aligned curtain, mist particles, and shoreline boulders.
  - **Hidden Waterfall Cave** (`x: 162, z: 27`, `viewpoint_waterfall_cave`, `codex_waterfall_cave`): Natural mossy rock grotto with Aqualith Hydro-Shrine.
  - **Drowned Valley Stone Bridge** (`x: 178, z: 42`): Walkable stone crossing over the Drowned Valley outlet stream.
  - **Flooded Aqualith Settlement** (`x: 205, z: 78`, `viewpoint_flooded_settlement`, `codex_flooded_settlement`): Submerged plaza, weathered archway, hydraulic basin, and archaeological stela surrounded by lagoon water.
  - **Drowned Valley Panorama** (`x: 242, z: 22`, `viewpoint_drowned_panorama`).
- **Interactive Archaeological Field Chart & Fog-of-War (`[M]`):**
  - 30m × 30m Fog-of-War cells (`FOG_CELL_SIZE_3D = 30`) revealed within 45m of the explorer, synced to both `InteractiveWorldMap` and `MiniMap`, with pan/zoom, region selector, marker filters, custom waypoints, and `tideline_forest_save_v2` persistence.

---

## 5. Stage 4A & 4B Region Development (Shadow Thicket & Forgotten Ruins)

- **Stage 4A — The Shadow Thicket:** Giant Root Tunnel (`GIANT_ROOT_TUNNEL_POS_3D`), Whispering Ravine & Tributary Stream (`WHISPERING_RAVINE_POS_3D`), 5-arch Whispering Aqueduct (`AQUEDUCT_POS_3D`) with flume water and sealed hydraulic chamber, Aqueduct Overlook (`AQUEDUCT_OVERLOOK_POS_3D`), and Hidden Forest Cave (`SHADOW_CAVE_POS_3D`).
- **Stage 4B — The Forgotten Ruins:** Interconnected ancient Aqualith city featuring **Gateway of Ancients** (`GATEWAY_ANCIENTS_POS_3D`), **Forgotten Streets** (`FORGOTTEN_STREETS_POS_3D`), **Hall of Ancient Guardians** (`GUARDIANS_HALL_POS_3D`), **Temple of Currents** (`TEMPLE_CURRENTS_POS_3D`) with `forgotten-currents-channel`, **Silent Reservoir** monumental entrance & dormant vault (`RESERVOIR_POS_3D`), and **Lost City Overlook** (`LOST_CITY_OVERLOOK_POS_3D`).
- **Stage 4C — The Cloudspire Ridge:** Alpine mountain region (`z < -165`, ascending to `19.2m`) featuring **Ascending Wilds** (`ASCENDING_WILDS_POS_3D`), **Bridge of Winds** (`BRIDGE_OF_WINDS_POS_3D`) suspension span across a carved `-3.4m` ravine (`cloudspire-mountain-stream`), **Skyfall Cascade** (`SKYFALL_CASCADE_POS_3D`) `12.6m` waterfall & plunge pool, **Hollow Peak** (`HOLLOW_PEAK_POS_3D`) explorable mountain cave, **Celestial Observatory** (`CELESTIAL_OBSERVATORY_POS_3D`) astronomical rings, and **Crown of Cloudspire** (`CROWN_OF_CLOUDSPIRE_POS_3D`) summit panorama.
