# Atlas Navigation — Implementation Report (Creative Phase 2)

Branch: `design/atlas-navigation` (from `design/brand-and-home` @ `0504e61`). **Uncommitted, unpushed.** Date: 14 December 2026.

## 1. What was built
| Screen | Result |
|---|---|
| **Adventure Map** (`AdventureMap.tsx`, rewritten) | A survey-sheet instrument. Hillshade, contours and a watercourse are drawn once to a canvas from the game's own `getTerrainHeight` (no external map data). Four region boundaries from `FOREST_REGIONS`; regions with no available mission are hatched blank paper labelled UNSURVEYED. Markers only for available/completed locations 1–3. Pan (drag, arrow keys), zoom (wheel, +/−, keys), Fit, Current. A side dossier shows the survey, region or location note, a regions list, a 6-row location index and a legend. "Current expedition" opens that location's dossier; "Return to the field" goes to the world. |
| **Location Preview** (`LocationPreview.tsx`) | A dossier: ledger-sheet record table (survey, region, grid reference, feature, setting, discovery, preceding location), narrative hook, field record (the existing site lore, stamped FICTION), mission objective, and a locator plate cropped from the same survey sheet. Locations without data show "Position not yet surveyed" and "No field record is on file yet." |
| **Mission Briefing** (`MissionBriefing.tsx`) | Objective, plan of work (existing instructions), investigation context, record summary (location, region, grid ref, prerequisites, equipment), readiness, notes, Start/Resume (existing `expeditionCopy.action`) and Back. Save-failure alert preserved. |
| **Shared** | `src/components/atlas/`: `atlasData.ts` (hierarchy, record-basis labels, status helpers), `AtlasHeader.tsx` (trail + stamp), `SurveyCanvas.tsx`, `surveyTerrain.ts`, `atlas.css`. Uses existing `--atlas-*` tokens; no token changes were needed. |

Hierarchy: the trail reads The Hidden Atlas › Survey 01 · The Forest Basin › Region › Location › Mission. Continent and global-map levels are not shown as interactive because nothing exists for them; `ATLAS_HIERARCHY` in `atlasData.ts` records the planned levels.

## 2. Honesty decisions
- The Forest Basin is placed nowhere on Earth. The map and every record carry a "Fiction · project canon" stamp (`RecordBasis` enumerates master plan §3.4 categories for future real content).
- **No invented positions.** `FOREST_SITES` matches locations 1–3 only; site 4 is named "The Primordial Sanctuary" while Location 4 is "The Forbidden Threshold", and Locations 5–6 have no site. Those three are listed in the index without map markers (`PLOTTED_LOCATION_IDS`).
- Locked locations never appear as map markers or reveal descriptions; the index says "Not yet reached" and names the preceding location.
- No timers, currencies, equipment, difficulty ratings or scores were added. "Equipment: None required" states the current game rule.
- The grid on the sheet is labelled a sheet index; no scale bar or real units are claimed.

## 3. Files changed
Modified: `src/components/AdventureMap.tsx`, `LocationPreview.tsx`, `MissionBriefing.tsx`, `src/App.tsx` (4 lines), `UI_DESIGN_SYSTEM.md` (new §14).
New: `src/components/atlas/{atlasData.ts, AtlasHeader.tsx, SurveyCanvas.tsx, surveyTerrain.ts, atlas.css}`, `qa-artifacts/atlas-navigation/*.png`, this report.

**`src/App.tsx` (presentation-only):** one import (`getCompletedLocationIds`), one `useMemo` before `return`, and two new props (`completedLocationIds` on `AdventureMap`, `completed` on `LocationPreview`). Completion is derived read-only from `storyState.chapters` (location N ↔ chapter N; location 6 ↔ `final_chapter`), mirroring the unlock chain in `campaignProgress.ts`. No state, handler, save or navigation logic changed. `AdventureMap`'s existing props and the `readOnly` use in `SaveSessionGate.tsx` are unchanged.

## 4. Validation (this container)
| Check | Result |
|---|---|
| `npx tsc -b`, `npm run lint`, `npm run build` | Pass (existing chunk-size warning only) |
| Home → map → select → dossier → briefing → back chain, 4 viewports (350×440, 390×844, 768×1024, 1440×900) | Pass: no horizontal overflow; no page errors |
| Briefing/back/button targets | ≥ 48px at all four sizes |
| "Start Mission" from the real flow | Launches the existing puzzle screen |
| "Return to the field" | Leaves the map for the world |
| State harness (temporary page, deleted): 3 open, 2 complete | 3 markers; completed = filled disc + tick; one current ring; 6 index rows read Completed/Completed/Available/Not yet reached ×3; one unsurveyed region; unavailable record has no Open button and names its prerequisite; "Current expedition" opens location 3; "Revisit dossier" selects location 1 |
| Keyboard | Tab from the sheet reaches markers; Enter selects; arrows pan; +/− zoom; 0 resets; focus outlines present |
| Pointer | Wheel/button zoom changes transform; drag pans without selecting |
| Reduced motion | Sheet transition disabled (computed `transition-property: none`) |
| All-complete state | No unsurveyed regions when locations 1–4 are open |

**Not tested:** real pinch-zoom on a touch device (buttons and keys are the touch/keyboard path; the viewport sets `touch-action: none`), screen-reader output, automated contrast audit, non-Chromium browsers, any state beyond what the harness simulated (a real mid-campaign save was not loaded), and the 3D renderer path.

Screenshots: `qa-artifacts/atlas-navigation/` — `map-live-*`, `map-selected-*`, `location-*`, `briefing-*` at 350×440, 390×844, 768×1024, 1440×900; `map-progress-*` at 390, 768, 1440; `map-zoomed-1440x900.png`, `map-complete-1440x900.png`.

## 5. Known limitations
- Relief is drawn from the legacy 2D `getTerrainHeight` (gentle sinusoids with a river at x≈800). The 3D world uses a different terrain and region set (`worldRegions.ts`), so contours and the river do not correspond to the 3D landscape. The sheet says "schematic".
- "Surveyed" means a mission location is currently available in that region; a player who has walked into another region still sees it hatched.
- Location 4 makes the Abyssal Wilds "surveyed" via its legacy site record although no marker is drawn.
- Location 6 completion is inferred from `final_chapter`; Codex's unpublished Chapter 6/ending may use different IDs.
- No illustrations exist for locations; the locator plate is a schematic plan, not site art (generated art would follow the D-005 provenance policy).
- The in-game `InteractiveWorldMap` ([M] in the world), `GameHeader`, puzzle screens and the legacy footer were not touched and still use the old look.

## 6. Integration notes and later work for Codex
1. **App.tsx merge:** re-apply the 4-line change if the surrounding code moves.
2. **Completion source:** replace `getCompletedLocationIds` with a canonical selector if Chapter 6/v5 saves add one.
3. **Location data:** give Locations 4–6 true survey data (name-matched site, region, coordinates, field record) so they can be plotted; remove the ID allow-list in `atlasData.ts` afterwards. Reconcile the site-4 / Location-4 name mismatch.
4. **Lock reasons:** the map only has `unlocked`; passing `getCampaignLockReason` text would let the dossier show the exact requirement.
5. **Terrain:** feed `paintSurveySheet` from the 3D terrain function or an exported height grid when the 3D region model becomes canonical; update the "schematic" caption then.
6. **Further levels:** global map and continent screens, region drill-down and Discovery are not built; the trail and `ATLAS_HIERARCHY` are the extension points.
7. **Real-world content:** when real places arrive, use `RecordBasis` labels per record and do not reuse the Forest Basin stamp.
8. **Restyle** the in-world `InteractiveWorldMap` and `GameHeader`/puzzle screens in a later phase.
