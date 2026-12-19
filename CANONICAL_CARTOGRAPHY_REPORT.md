# Canonical Cartography Report (Overnight Stage 3)

Branch `development/overnight-expedition-polish`. No coordinate, region or location here is new. Every value
comes from game data that already existed. No fictional place has a real-world placement. The 315° Silent
Meridian bearing still has no destination.

## Geographic audit: sources

| Source | Space | Content | Role |
| --- | --- | --- | --- |
| `src/game/world/worldRegions.ts` `WORLD_REGIONS_PHASE6` | 3D metres | Six regions: bounds, centres, fog, palette. `getRegionAt3D` adds a ±9.5 m boundary wave. | **Canonical regions** |
| `src/game/engine/WorldCoords.ts` | 2D ↔ 3D | `to3DCoords` and `to2DCoords`: `3D = (2D − 1200) × 0.14`. Named 3D landmark positions. | **Canonical conversion** |
| `src/game/threshold/thresholdWorld.ts` | 3D ↔ local map | `toThresholdMap` and `fromThresholdMap` (6 px per metre, origin −128, 137) | Local Threshold map |
| `src/game/engine/forestMap.ts` `DISCOVERY_SITES_PHASE1` | 2D, 2400 units | Played positions of locations 1–3 | **Played mission positions** |
| `src/game/forestData.ts` `FOREST_REGIONS`, `FOREST_SITES` | 2D, 3200 units (legacy) | Four quadrant regions; site records with region names | Legacy. Region names reach the Atlas survey, the dossier and the briefing. |
| `src/data/locations.ts` | — | Six campaign locations | Campaign registry |

## Defects found and fixed

1. **The 2D world named regions from the legacy quadrants.**
   - `TopDownForestWorld` matched the player against four 1600-unit rectangles, which belong to a 3200-unit sheet,
     while the 2D world is 2400 units wide.
   - At the Whispering Aqueduct's played position (1560, 720) the 2D HUD said *The Verdant Woods*; the 3D world
     says *The Shadow Thicket*.
   - *The Drowned Valley* and *The Cloudspire Ridge* could never be named in 2D.
   - The 2D world now looks up `getRegionAt3D(to3DCoords(x, y))`, the same function the 3D world and the map use.
2. **Duplicated scale constants.**
   - `TopDownForestWorld` (distance readout) and `MiniMap` (marker radius) wrote `0.14` by hand.
   - Both now use `WORLD_SCALE_2D_TO_3D`.

## Consistency verified (`test-cartography.mjs`, new)

- `to3DCoords` and `to2DCoords` round-trip, including the corners and the three played sites.
- `toThresholdMap` and `fromThresholdMap` round-trip within the map's one-pixel rounding for every Threshold station.
- There are exactly six canonical regions, in the canonical order. Each region's centre lies in that region.
- For every legacy site record, the region name the UI shows equals the canonical region at the played position:

  | Location | Played at | Shown region |
  | --- | --- | --- |
  | 1 Sunken Gate | 2D (780, 380) | Verdant Woods |
  | 2 Whispering Aqueduct | 2D (1560, 720) | Shadow Thicket |
  | 3 Silent Reservoir | 2D (920, 1680) | Forgotten Ruins |
  | 4 Forbidden Threshold | `FORBIDDEN_THRESHOLD_POS_3D` | Abyssal Wilds |

  The Last Sanctuary (`LAST_SANCTUARY_POS_3D`) also lies in the Abyssal Wilds.
- Every canonical region inside the 2D sheet can now be named in 2D. Regression: the Aqueduct now reads as the Shadow Thicket.

## Not changed, and why

- **The legacy `forestData` positions (3200-unit space) are left in place.**
  - Only their region names reach the UI, and those are now tested against the played positions.
  - Their `worldPosition` and `coordinates` fields are display strings ("Grid α-14 · Elev 84m") in the dossier.
  - Replacing them would change shown text without a canonical source, so they stay. Recorded as debt.
- **Locations 5 and 6** have no legacy site record. The Atlas survey shows no region for them rather than invent
  one. The handover (§D8) already lists the reconciliation of locations 4–6 as outstanding.
- **Navigation semantics** are already covered by browser suites:
  - Home → Atlas → Basin → Dossier → Briefing → Expedition (`test-expedition-browser.mjs`).
  - Pause → Map → return (same suite).
  - World → local Threshold map (`test-forbidden-threshold-browser.mjs`, `test-last-sanctuary-browser.mjs`).
  - Escape on the in-play Atlas now steps back one level (Stage 2, `test-overlay-escape-browser.mjs`).
  - The Journal has no "show on map" action. None was added, because the record data holds no map target for most
    entries.

## Map UX at 320, 390, 768 and 1280 px

Captured with `node scripts/capture-ui.mjs <dir> 320x568,390x844,768x1024,1280x720` against the preview. That is 10
surfaces at 4 sizes. The review sheets are `docs/screenshots/overnight/atlas-320-before-close-map-fix.jpg` and
`docs/screenshots/overnight/atlas-1280.jpg`.

- **Fixed: Home's floating "Close map" button covered the last content of every browse screen.**
  - At 320 px it covered the Atlas region list, the dossier's setting text and the briefing rules.
  - At 1280 px it covered the dossier's field record.
  - `.an-screen` now reserves the button's height while it floats. A layout probe at 320 × 568, scrolled to the
    end, showed the last line of the global atlas, basin survey, dossier and briefing clear of the button
    (last line 420–468 px, button top 516 px).
- **Present and working:** zoom +/−, Reset, Fit and Current; drag and pinch; keyboard-focusable markers; the region
  list as a non-visual alternative; the projection and source caption.
- **Open (design, not fixed): the Basin survey sheet is still the legacy 2 × 2 schematic.**
  - It shows four quadrant regions (Verdant, Shadow, Ruins, Abyssal) on a 3200-unit sheet.
  - The terrain relief and markers on it are drawn on that sheet.
  - Drowned Valley and Cloudspire Ridge do not appear on the sheet or in its region list.
  - Redrawing the sheet from the six canonical regions is a cartography redesign of a working, approved
    component, not a fix, and it changes what the sheet shows. It stays the top recommendation for a follow-up
    assignment (handover §D8).
- **Small at 320 px:** the global atlas's zoom controls sit over South America. The map stays legible, and the continent list is unaffected.
