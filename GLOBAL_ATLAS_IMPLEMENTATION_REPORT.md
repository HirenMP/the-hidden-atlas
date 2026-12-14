# Global Earth Atlas — Implementation Report (Phase 5)

Branch `design/creative-complete`, working tree on top of `29f5eda`. Uncommitted.

## 1. Decision: 2D atlas, not a globe
Existing capability: three, @react-three/fiber and drei are installed (used by the 3D Forest). A globe is feasible, but the atlas needs selection, labels, keyboard navigation and an honest "nothing here yet" state, none of which a rotating globe improves; it would add GPU resources to manage and require a 2D fallback anyway. A single SVG sheet is smaller, works without WebGL, and cannot block access to the existing expedition. No WebGL path exists, so there is no WebGL fallback to test and no GPU resource to clean up.
## 2. Geography and provenance
Natural Earth 1:110m land and countries (public domain), processed by `scripts/build-atlas-geo.mjs` into `src/components/atlas/worldGeo.ts` (~194 KB raw, ~67 KB gzip, separate lazy chunk, loaded only when the Global atlas opens). Full source, version, hashes, licence verification and sensitivity notes are in `ASSET_ATTRIBUTIONS.md` §8. Not used: NASA imagery, AI or hand-drawn coastlines, national boundaries. **Relief is not supported** by this data and is not simulated. The first attempt rendered per-country polygons with a selection stroke, which exposed internal national borders; this was caught in review and removed (selection is now brightness/dim, no stroke).
Caveats: 1:110m is coarse; small islands are omitted. Continent grouping is Natural Earth's attribute (it assigns Russia to Europe and Mexico/Caribbean to North America). Label anchors are computed (centroid of each continent's largest polygon), not hand-placed.
## 3. Navigation
Home → Global atlas (new, default) → Survey 01 · Forest Basin (existing regional map, unchanged) → location dossier → mission briefing. Presentation memory: a module variable in `AdventureMap.tsx` returns players to the survey they left after a dossier/briefing; it is not persisted and adds no storage keys. Back from the survey returns to the Global atlas; Back from the Global atlas returns Home.
Continents: selectable (map and index), clear state, reset view, zoom/pan, no missions offered. The Forest Basin is a separate record ("Fictional · geographic placement unconfirmed"), not plotted.
## 4. Files
New: `atlas/GlobalAtlas.tsx`, `atlas/WorldSheet.tsx`, `atlas/continents.ts`, `atlas/worldGeo.ts` (generated), `scripts/build-atlas-geo.mjs`, `scripts/.ne-version`. Modified: `AdventureMap.tsx` (wrapper + `BasinSurvey` rename, header back/trail), `atlas/atlas.css`, `UI_DESIGN_SYSTEM.md` §17, `ASSET_ATTRIBUTIONS.md` §8.
**Integration-sensitive:** `AdventureMap`'s default export now opens the Global atlas first; its props are unchanged and `App.tsx` is untouched. Any screen that navigates to `'map'` lands on the Global atlas (or on the survey the player last viewed). `Current expedition` is still one click from the first screen.
## 5. Validation (real 2D app, real data; `gatest.mjs`)
`tsc -b`, lint, build pass. Passed: Global atlas shown first; 7 continent paths and 7 index rows; each continent reads "Not yet surveyed" and offers no mission; index and keyboard (Enter) selection, toggle-off, clear; zoom, reset, keyboard zoom/pan; no horizontal overflow at 1280, 390, 320; touch tap selects; reduced motion removes transitions; Global → Basin → Global; Current expedition → dossier → briefing (Start Mission button present, not pressed); no page errors. Existing progression is untouched: location lock states still come from the unchanged `locations` data.
Not tested: real devices; the 3D game views (not modified); gameplay launch from the briefing. No performance claims made.
## 6. Codex integration requirements
1. Approved real-world placement (or an explicit "never placed" decision) for any future expedition; until then nothing is plotted on Earth.
2. Continent/region content schema and ids before any continent is marked surveyed; `CONTINENTS[].expeditions` is the single switch.
3. Confirm that mounting the Global atlas as the first stop of the `'map'` screen is acceptable for flows that expect the Forest Basin (briefing "back", puzzle "Adventure Map" button). If the survey should reopen directly, wire `rememberedLevel` or an App prop.
4. Optional: 1:50m data or relief rasters if a higher-fidelity atlas is wanted (needs fresh provenance verification).
5. Locations 4–6 remain unplotted (unchanged).

## 7. Map navigation behaviour changes (for Codex)
- `AdventureMap` (screen `'map'`) now opens the **Global atlas** first. The former survey is `BasinSurvey`, reached via "Open the Forest Basin". Props and `App.tsx` are unchanged.
- Back in the survey → Global atlas (previously Home). Back in the Global atlas → Home.
- A module-level variable `rememberedLevel` (not persisted, no storage keys) returns the player to the survey they last viewed when `'map'` is re-entered (for example after a dossier or briefing); Home resets it to the Global atlas.
- "Current expedition" and "Resume exploring" on the Global atlas call the same `onSelectLocation` / `onNavigate('world')` handlers as before.
- No coordinates were added for any expedition; the Forest Basin has no latitude, longitude or country anywhere in the code.
