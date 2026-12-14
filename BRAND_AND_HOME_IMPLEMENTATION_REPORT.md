# Brand & Adventure Home — Implementation Report

> **Revision 2 (cinematic-realist refinement).** The first pass (illustrated atlas look: parchment card, large compass ring, flat SVG landscape) was revised on the owner's request. Sections marked **R2** supersede the earlier text. Direction: `VISUAL_DIRECTION.md`, `UI_DESIGN_SYSTEM.md` v0.2, `DECISION_LOG.md` D-004.

## R2. What changed
- **Scene:** the flat SVG landscape (`AtlasScene.tsx`) and its icon set were deleted. `CinematicScene.tsx` + `cinematicScene.ts` paint a seeded, procedural establishing shot once to a canvas (golden-hour sky with clouds, four hazed conifer ridges, a rim-lit ruined aqueduct, a lit river, dark foreground fern/rock framing) with CSS haze drift, faint light shafts, film grain and vignette. No image files, no licensing dependency, no render loop. It is a **temporary placeholder, not final-quality art**; it is still stylised and procedural, visibly short of the photographic/cinematic target. The required replacement (real key art or an engine render) is documented in `VISUAL_DIRECTION.md` §5.
- **Home UI:** the parchment notebook card, ring, ornaments and icons are gone. The menu is five numbered text rows on hairline lines over a dark vignette, an ember bar marks the primary action, a mono "Survey 01 · The Forest Basin" caption sits bottom-right, and the phone layout shows the plate above the menu. Copy changed to "Places the maps left out. Find out why."
- **Brand:** symbol and wordmark kept; wordmark now bone-coloured, symbol small in the header only. The compass is de-emphasised per the brief.
- **Tokens:** added film/field layer (`--atlas-film-black`, `--atlas-bone`, `--atlas-ember`, `--atlas-ledger`, `--atlas-canvas`, `--atlas-leather`, `--atlas-hairline`, `--atlas-font-mono`). The profile sheet became a cool ledger sheet.
- **Behaviour untouched:** same props and handlers as revision 1; no gameplay, save, navigation or puzzle code changed. Re-validated: `tsc -b`, `oxlint`, `vite build` pass; 20 Playwright checks pass (overflow at 4 sizes, 48px targets, dialogs open/close with Esc, Profile focus, navigation, no page errors, save key names unchanged, reduced motion disables haze animation); Tab visits all five entries with a 3px outline (the single earlier "FAIL" was a test-script focus-order flaw, re-checked separately).
- **Screenshots (R2):** `qa-artifacts/brand-and-home/cine-{350x440,390x844,768x1024,1440x900}.png` (new), `before-*.png` (original home), plus `focus-1440x900.png`. The revision-1 `after-*` images were removed because they show the superseded design.
- **Not done (by instruction):** no 3D environment changes; Three.js recommendations are documented only (`VISUAL_DIRECTION.md` §4).

---

Branch: `design/brand-and-home` (from `origin/work` @ `b42ba55`). **Nothing is committed, pushed or merged.** All changes are uncommitted in the working tree.

## 1. Creative direction and design decisions

**(R2)** The Hidden Atlas is presented as a grounded, cinematic expedition: a dusk establishing shot over the Forest Basin, a minimal numbered menu, and field-record typography. The Forest Basin is framed as "Survey 01" with the line "First of many. The rest of the atlas is not yet surveyed." — signalling a larger world **without** implying any other region is playable (no buttons or locked tiles for unbuilt content).

- **Brand mark.** Compass ring + star with an arched doorway at its centre (the hidden thing). Wordmark ATLAS is hand-drawn geometry whose A crossbars are doorway arches.
- **Fonts/assets.** System font stacks only; no network fonts; no raster art. The licence-uncertain *Forgotten Valley* image is no longer imported by the home (file left untouched).
- **Why not the old look.** The previous home was a photographic backdrop with neon-cyan buttons and an "≈" water glyph. The new one removes the water-only identity and the neon/glass language.
- **Placeholder removed.** The old Journal and Settings buttons only showed "Coming soon". They now open the real existing `QuestJournal` and `SettingsModal`.

## 2. Files changed

New: `src/styles/atlas-tokens.css`, `src/components/HomeScreen.css`, `src/components/brand/{AtlasBrand.tsx, CinematicScene.tsx, cinematicScene.ts, wordmarkPath.ts, brand.css}` (R2: `AtlasScene.tsx` and `AtlasIcons.tsx` removed), `VISUAL_DIRECTION.md`, `public/brand/hidden-atlas-{symbol,wordmark}.svg`, `UI_DESIGN_SYSTEM.md`, `DECISION_LOG.md`, this report, `qa-artifacts/brand-and-home/*.png`.

Modified: `src/components/HomeScreen.tsx` (rewritten), `src/components/GameHeader.tsx`, `src/App.tsx`, `src/main.tsx` (token import), `index.html` (title, description, theme-color), `public/favicon.svg` (was the Vite template logo), `PROJECT_MASTER_PLAN.md` (§1.1 name, title, §8.1, §14 Phase 2 line, §19), `ASSET_ATTRIBUTIONS.md` (heading only).

`src/App.tsx` diff is small and presentation-only: imports; three `useState`s for home overlays and graphics preferences; a derived `homeProgress` object; the `<HomeScreen …/>` call plus `QuestJournal`/`SettingsModal` mounted beside it; footer text.

## 3. Validation (run in this container, 14 Dec 2026)

| Check | Result |
|---|---|
| `npx tsc -b` | **Pass** (no errors) |
| `npm run lint` (oxlint) | **Pass** |
| `npm run build` | **Pass** (existing >500 kB chunk warning, pre-existing) |
| Playwright home checks (2D renderer, reached via the in-game "Sanctum" button) | Journal opens/closes with Esc; Settings opens/closes; Profile opens with focus inside and closes with Esc; Continue/Forest Basin Expedition navigate; no page errors; save key names unchanged by home actions; title is "The Hidden Atlas"; no "TIDELINE" text on the home |
| Horizontal overflow at 350×440, 390×844, 768×1024, 1440×900 | None |
| Touch targets | Menu rows 68–74px (≥ 48px) |
| Keyboard | Tab visits all five entries in order with a 3px outline |
| Reduced motion | Ring animation resolves to `none` |

Not done: campaign regression, 3D (WebGL) path, screen-reader testing, automated contrast audit, cross-browser (Chromium only). "Continue Adventure" → `world` and "Forest Basin Expedition" → `map` were checked only as far as the screen changing in the 2D renderer; the map screen was not visually inspected.

## 4. Screenshots

See R2 above (`cine-*` replaces `after-*`). Before shots were taken from the unmodified `work` home.

## 5. Existing features retained

Home still receives `onNavigate`; world, map, mission and puzzle flow, save gate, autosave, 2D/3D renderer switching, `QuestJournal`, `SettingsModal` and graphics-preference persistence are reused unchanged. Legacy CSS (`App.css`, `index.css`) is untouched; old home rules are now dead code but harmless.

## 6. Master plan §8 alignment

| § | Screen | Status | Notes |
|---|---|---|---|
| 8.1 | Adventure Home | **REFINE → done this task** | Branding, art, Continue, Journal, Profile, Settings wired. **New Expedition: MISSING** — see §7 |
| 8.2 | Global Adventure Map | **NOT VERIFIED** (`AdventureMap`, `InteractiveWorldMap` exist) | Forest-basin scale only; not reviewed |
| 8.3 | Explorer customization | **MISSING** | No name/appearance flow found; Profile sheet shows stats only |
| 8.4 | Location preview & briefing | **REFINE** | `LocationPreview`, `MissionBriefing` exist; legacy styling |
| 8.5 | Exploration gameplay | **REUSE** | `WorldHUD`, 2D/3D worlds; HUD uses neon/glass, needs a restyle |
| 8.6 | Puzzle gameplay | **REFINE** | Undo/Hint/Restart present in `PuzzleControls`; Pause not checked |
| 8.7 | Evidence Board | **MISSING / NOT VERIFIED** | No board seen; Journal has a codex |
| 8.8 | Discovery & rewards | **NOT VERIFIED** | Completion toast + cinematics exist |
| 8.9 | Explorer Journal | **EXTEND** | `QuestJournal` works; needs the notebook treatment of §9 |
| 8.10 | Pause, settings, profile | **EXTEND** | `SettingsModal` exists (audio/graphics); high-contrast and control prefs not seen; profile is new and minimal |
| 8.11 | Multiplayer lobby | **MISSING** (future by plan) | — |

## 7. Potential integration conflicts with Codex

1. **`src/App.tsx`** is the main collision risk. My edits sit at: the import block, the state block after `sanctuaryJournal`, just before `return (`, the `screen === 'home'` block, and the footer text. Re-apply by hand if Codex has changed those regions.
2. **No New Expedition.** `clearSave()` exists but nothing on `work` calls it, and no new-game confirmation or save-recovery UI was found on this branch (`SaveSessionGate` only shows a blocked/waiting preview). I did not invent one. Codex's v5 save work may add it; the home needs one more `MenuItem` wired to that flow, ideally with a confirmation dialog.
3. **Home is not the app's entry screen.** `App` starts at `world`; Home is reached only via the HUD "Sanctum" button, so "Continue Adventure" currently means "return to the world". Making Home the true front door means changing the initial `screen` state (and how `activeScreen` saves/restores), which is save/navigation territory I left alone.
4. `homeProgress` reads `storyState.currentChapterId` and `playerState`. If Codex renames those or changes chapter IDs, `HomeScreen` props need updating.
5. Home-opened Settings uses `rendererMode` and graphics prefs; its performance-metrics panel is passed `null`, so it shows no live metrics there.
6. Chapter 6 / ending content may add story chapters; `HomeScreen` shows whatever `STORY_CHAPTERS` yields for the current chapter.
7. Internal identifiers keep the TIDELINE name (D-001). In-world copy (HUD, story text, cinematics, temples) was **not** audited for the old name.

## 8. Known limitations

- Wordmark's "THE HIDDEN" line is live SVG text in a serif stack, so its glyphs vary by OS; ATLAS is drawn paths and is stable. Convert to outlines for a final logo.
- The caption line "Survey 01 · The Forest Basin" is static copy, not tied to data.
- (R2) The home plate is procedural and does not reach photographic realism; see `VISUAL_DIRECTION.md` §5–6.
- Entering Forest Basin lands on the legacy-styled map/HUD; the visual jump is expected until later tasks.
- 350×440 requires scrolling to reach the full menu.
- Scene artwork was reviewed only by eye in four screenshots; no art-director review has happened. The canvas is painted once at 1600×900 on mount (a short one-off cost, not measured here).
- `package.json` name and the `tideline_*` keys are unchanged by design.

## 9. Recommended next two UI assignments

1. **Expedition Map & Mission Briefing in the atlas language** (§8.2/8.4): restyle `AdventureMap`, `LocationPreview` and `MissionBriefing` as survey-chart plates using the region token layer; includes the "return to current mission" affordance. Highest value because it is the first screen after Home.
2. **Explorer Journal as a field notebook + Settings/Pause consolidation** (§8.9/8.10): apply the field-book treatment (UI_DESIGN_SYSTEM §9) to `QuestJournal`, add search/browse and confirmed-vs-theory styling, and add reduced-motion/high-contrast toggles in Settings. Pair with the New Expedition confirmation flow once Codex's save work lands.
