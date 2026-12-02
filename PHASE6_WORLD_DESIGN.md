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
