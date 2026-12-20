# The Hidden Atlas — UI Design System (v0.2, cinematic-realist revision)

Status: implemented for the Adventure Home only; other screens still use legacy neon/glass styles. Art direction lives in **`VISUAL_DIRECTION.md`**; this document turns it into UI rules. Tokens: `src/styles/atlas-tokens.css`.

**v0.2 change:** v0.1 pursued an illustrated-atlas look (parchment, ornamental compass, flat vector landscape). The direction is now **grounded cinematic realism** — a real explorer investigating real kinds of places. Parchment, ornament and glow are retired as defaults. See `DECISION_LOG.md` D-004.

## 1. Brand identity (kept)

- **Symbol** (`public/brand/hidden-atlas-symbol.svg`, `AtlasSymbol`): compass ring with an arched doorway in the star. Used **small and sparingly** (header lockup, favicon, app icon). It must not be repeated as decoration, enlarged into backgrounds, or animated.
- **Wordmark** (`hidden-atlas-wordmark.svg`, `AtlasWordmark`): "THE HIDDEN" over hand-drawn ATLAS whose A crossbars are doorway arches. On dark scenes it is set in **bone** (`--atlas-bone`), not brass.
- **Lockup** (`AtlasLockup`): symbol (brass) + tracked small caps (bone).
- **Voice:** restrained, observant, factual with a thread of mystery. Field-note phrasing ("Survey 01 · The Forest Basin"). No exclamation marks, no fantasy diction.

## 2. Colour

Photographic palette first; paper tokens only for documents the player holds.

| Group | Tokens | Use |
|---|---|---|
| Film | `--atlas-film-black #050b0b`, `--atlas-ink-900…600` | Backgrounds, letterboxing, shadows (never pure #000) |
| Light | `--atlas-bone #ece3cc`, `--atlas-ember #d49a55` | Titles; the single warm accent (lantern on stone) |
| Field | `--atlas-ledger #e4e1d4`, `--atlas-canvas #b5a888`, `--atlas-leather #3b2a1e` | Survey ledger paper, canvas, notebook covers |
| Metal/mineral | `--atlas-brass-300/500/700`, `--atlas-verdigris`, `--atlas-rust` | Instruments, small accents |
| Legacy paper | `--atlas-paper-*` | **Avoid** except aged documents that earn it; never as a menu surface |

Rules: one warm accent per screen; no neon, no glow beyond what a real light source would cast; grade towards teal shadows / amber highlights; desaturate foliage greens relative to raw assets. Contrast: bone on film-black ≈ 15:1; muted-on-night ≈ 7:1; ledger text ≈ 13:1; muted-on-ledger ≈ 6.5:1 (estimated from the palette, not machine-audited).

**Region layer:** `--atlas-region-*` overrides per `[data-region]` (light colour, haze, ridge tints). Each region supplies its own *light and materials* (see VISUAL_DIRECTION §3), not a recolour of the same scene.

## 3. Typography

System fonts only for now (no network fonts, no licensing risk).
- Display/body: `--atlas-font-display` (Iowan Old Style → Palatino → Georgia). Titles, entries, reading.
- Label: `--atlas-font-label` (system sans), tracked caps, ≥ 12px.
- **Field text:** `--atlas-font-mono` for captions, coordinates, catalogue numbers — the typewriter-and-stamp voice of expedition records.
- Hierarchy: wordmark (SVG) › title/lead (serif, italic taglines) › entry titles (serif 1.2–1.45rem) › details (small serif) › captions (mono 12px). Keep line length ≤ 70ch.
- Future: consider an OFL typewriter face and a legible hand for the player's own notes; verify licences before bundling.

## 4. Spacing and layout

4px scale (`--atlas-space-1…8`). Cinematic composition: the **scene is the layout** — a wide plate with the horizon on a third, UI hugging one edge so the image breathes. Menu left, caption bottom-right on desktop; plate on top ~60% with the menu below on phones. Gutters `clamp(16px, 4vw, 72px)`. Max content width 1500px.

## 5. Buttons and interaction states

- **Menu entry (`.atlas-entry`)**: plain text row on a hairline ledger line — index (mono), serif title, one-line detail. No card, no pill, no gradient fill.
- **Primary** is signalled by a 2px ember bar and larger title, not by a bright button. One per screen.
- States: hover = faint bone wash + bar + 4px nudge (pointer only); active = stronger wash; **focus-visible = 3px `--atlas-focus` outline with inset offset** (verified at all five entries); disabled = 55% opacity + visible reason (none present on Home; unavailable features are omitted, not faked).
- Touch targets ≥ 48px (Home rows measured 68–74px).

## 6. Iconography

Photographic/real-object metaphors over pictograms. The Home uses **no icons** (numbered rows instead). When icons are needed (HUD, map keys): thin-line, instrument-panel style, `currentColor`, never emoji, never colour-only; maps may use survey conventions (triangulation stations, contour ticks). The v0.1 icon set was removed as decorative.

## 7. Panels and navigation

- Prefer **no panel**: text over the scene on a dark vignette. Add a panel only when content needs a surface.
- **Ledger sheet** (`dialog.atlas-sheet`): cool, flat survey-ledger paper with faint rules and a dark top rule, for records the player "holds" (profile). Use native `<dialog>` via `useGameDialog`.
- **Night panels:** `rgba(5,11,11,.82+)`; no backdrop blur as decoration.
- Navigation names its destination; Back is explicit.

## 8. Map design principles

Realistic cartography: survey sheets and field-sketch maps, not game minimaps. Real contour lines, hachures, scale bars and grid references; hand-inked annotations; fold creases and coffee/field wear only subtly. Unsurveyed ground is blank paper with a faint "unsurveyed" note, not a padlock. Discovered vs undiscovered differ by line weight and annotation, not colour alone. Photographs can be pinned to sites. Pan/zoom must have keyboard parity. Always offer "return to current objective".

## 9. Explorer Journal principles

A physical field book: leather or canvas cover, ruled or gridded pages, ink and pencil entries, pasted photographs with caption numbers, measured sketches and scientific diagrams, specimen/rubbing pages, stamps. Confirmed observations vs theories: ink vs pencil plus a text tag. Browsable and searchable; story content never blocks play. Avoid yellow "parchment"; use cool ledger and cream book paper with believable grain.

## 10. Puzzle interface principles

Readability beats atmosphere. Puzzles should feel like **real mechanisms and instruments** (Myst-style): brass, stone, wood, water, gears, lenses — each telling the player something. Board areas are high-contrast, large, and uncluttered; objective markers by shape and label; controls (Undo/Hint/Restart/Pause) always visible ≥ 48px and keyboard-operable; feedback via motion, sound and text, never colour alone; no timers unless a puzzle requires one; no glow-to-solve cues stronger than a real lamp.

## 11. Animation and motion

Cinematic, slow, physical: haze drift 80–110s, entrance rise 900ms, fades 1.6s, interaction 140–260ms. Ambient motion is CSS-only on cheap layers; the scene plate is painted once (no render loop). `prefers-reduced-motion` disables all of it (verified). Camera/handheld motion belongs to cinematics only and must be skippable.

## 12. Responsive layouts

≤ 760px: plate fills the top 62%, content flows below on film-black; > 760px: plate full-bleed, content left. Checked at 350×440, 390×844, 768×1024, 1440×900. Short viewports scroll; never rely on 100vh for content.

## 13. Accessibility requirements

Semantic landmarks (one `h1`, labelled `nav`, lists, `dl`, native `dialog`); full keyboard operation with visible focus; AA contrast with extra lift under `prefers-contrast: more`; ≥ 48px targets; reduced motion honoured; decorative layers `aria-hidden`; state never colour-only; film grain and vignette are decorative and low-opacity. **Known gaps:** contrast not machine-audited; no screen-reader pass. An in-game high-contrast preference exists (§19).

## 14. Implemented: survey map, location dossier, mission briefing (v0.2.1)

First applied in `src/components/atlas/` (see `ATLAS_NAVIGATION_IMPLEMENTATION_REPORT.md`). Patterns to reuse for future surveys:
- **Survey sheet:** cool ledger-paper ground, hillshade + contours (1 unit, heavier every fifth) drawn from the project's own terrain function, dashed region boundaries, unsurveyed regions as hatched blank paper. Locked locations get **no marker**; they appear only in the index as "Not yet reached".
- **State by shape, not colour:** current = dashed outer ring, available = ring + dot, completed = filled disc + tick, unavailable = dashed hollow circle (index only).
- **Dossier/briefing pages:** flat ledger sheet (not parchment) on the dark desk; record tables with mono field names; "FICTION · PROJECT CANON" stamp on every record (`RecordBasis` in `atlasData.ts`, master plan §3.4); blank "not yet surveyed" plate when no illustration or position exists.
- **Navigation trail:** `AtlasHeader` shows The Hidden Atlas › Survey › Region › Location › Mission; only existing levels are shown.

## 15. Implemented: Explorer's Journal and evidence view (v0.3)

First applied in `src/components/journal/` and `src/components/quest/QuestJournal.tsx` (see `JOURNAL_AND_EVIDENCE_IMPLEMENTATION_REPORT.md`). Reusable patterns:

- **Field notebook shell:** leather cover (`--atlas-leather`) with a wider left edge for the binding, flat cool-cream ledger pages (`--atlas-ledger`), 2px ink rule under the header, index tabs down the left edge. No parchment, no ornamental borders, no glow. Mobile: one page, tabs become a horizontal strip.
- **Catalogue card:** mono catalogue id (`HA-INS-003`), tracked-caps classification tag, serif title, a `Location / Expedition stage / Provenance` field table, then existing description and "recorded significance". Provenance always reads "Fictional — project canon".
- **Evidence class by shape, not colour:** observation = solid rule, source claim = dashed, artefact = double, historical account = dotted. The same border style is repeated on the tag, and the class name is always written out.
- **Measured scale:** objective progress and index coverage are drawn as ticked rulers derived from real counts. The text count is always present beside them.
- **Evidence view rules:** group only by classes the data supports; show the sentence that establishes a link; state plainly when a class has no data. Canon content is never authored by the board; the player's own notes are kept in separate, labelled tiers (§15.1).
- **Dialog behaviour:** native `<dialog>` via `useGameDialog`; initial focus on the notebook (not the search field, so a J keypress is never typed into it); `J` is ignored while typing; Escape clears a search first, then closes.
- **Tokens added:** none. New classes are scoped under `.hj-*` in `src/components/journal/journal.css`.

### 15.1 Investigation board (Evidence tab)

Added with save v6. See `INVESTIGATION_SYSTEM_DESIGN.md`. Components: `EvidenceBoard.tsx` (views + case file), `InvestigationWorkbench.tsx`, `InquiryPanel.tsx`, `investigationUi.ts`. State comes from `InvestigationContext` (`src/game/investigation/investigationContext.ts`), whose default is read-only.

- **Three views** in a `.hj-seg` segmented control (`aria-pressed`, 44 px): Workbench, Lines of inquiry, Case file. A save-status line sits under it and a polite `role="status"` notice line under that.
- **Save status is derived from storage.** "Your notes are saved with this expedition." appears only while the stored notes match the screen (after any confirmed write, notes or gameplay). Otherwise "Not saved…" stays until a later write stores the same notes. A slot changed by another writer always reads "Not saved".
- **Edits apply to the latest notes.** Components pass an updater to `commit`, never a render-time copy, so two actions in one task cannot overwrite each other.
- **Provenance by line style:**

  | Tier | Line style | Label |
  |---|---|---|
  | Stated by the records | solid left rule | written label |
  | Player's own (proposal, hypothesis, speculation, section E/F rule) | dashed left rule, italic dashed tag | written label |
  | Verified deduction (also the verified inquiry card) | double left rule | written label |

  The label is always written; colour is never the only cue.
- **Shelf:**
  - each row has the same type rule as catalogue cards;
  - an *On table* toggle (`.hj-wb__pin`, "+ On table" / "✓ On table", filled when pressed). Its accessible name is constant, "On table: ‹title›", and `aria-pressed` carries the state;
  - search plus a type `<select>`, both in `.hj-filter`.
- **Comparison cards** (`.hj-wb__card`) reuse the catalogue-card paper and type rule, at up to six per table in an auto-fill grid with a 220 px minimum.
- **Inquiry cards** (`.hj-inq`): a serif question, a status tag, readings as full-width radio rows (`.hj-inq__reading`, ≥ 48 px, checked row outlined), the primary *Test this reading*, and feedback with a dashed rule when the result is not supported. A verified card shows the conclusion, then "Where the records say so" (italic quote + mono catalogue number + record link), then a **Still open** `.hj-note`.
- **Text fields:** `.hj-field` label over a notebook-paper textarea with a visible character count ("n of max characters"), linked by `aria-describedby`. Escape with a draft leaves the field and keeps the text; Escape in the shelf search clears it.
- **Focus after replacement:** when an action removes or swaps the focused control, focus moves to a stable target: the Connect or Comparison-table heading (`tabindex="-1"`), the hypothesis field after recording, *Confirm delete* → *Keep* → *Delete*, the row's *Revise* after editing, the section heading after deletion, and the conclusion after a verified test. Swapped button groups are keyed so a removed button is never silently reused for a different action.
- **Separators** (— and ⟶) are `aria-hidden`; their meaning ("and", "confirms") is visually hidden text (`.hj-sr`), never `aria-label` on a generic element.
- **Small actions:** `.hj-btn--small` (44 px) for row actions. Deletion is two-step (*Delete* → *Confirm delete* / *Keep*). Inline record links inside sentences are at least 24 px tall (WCAG 2.5.8 inline exception).
- **Responsive:** at ≤ 860 px the workbench stacks (shelf above table) and the shelf list caps at 40 vh. Mobile keeps the single-page notebook.
- **Forced colours:** pressed pins and checked readings get a `CanvasText` outline. No animation is used, so reduced motion needs no extra rule.
- **Tokens added:** none.

### 15.2 Discovery notice and record inspection

See `DISCOVERY_EXPERIENCE_DESIGN.md`. Components: `src/components/DiscoveryNotice.tsx` (+ `.css`) and `src/components/journal/DiscoveryInspector.tsx`; styles under `.dx-*` in `journal.css`. The model is `src/game/discovery/discovery.ts`, derived and never persisted.

- **Notice slip** (`aside.dx-notice`):
  - a fixed, top-centre ledger-paper slip, `min(26rem, 100vw − 24px)` wide;
  - ink border, single 4 px left rule for routine records; double left and top rules for majors (`.dx-notice--major`);
  - a tracked-caps eyebrow ("Recorded in the Journal · ‹class›" / "Major discovery · ‹class›"), then the mono catalogue number and serif title;
  - two 44 px buttons, *Inspect* (filled) and *Dismiss* / *Later*.

  It is non-modal and never takes focus. It waits while a modal dialog or a cinematic is showing. A visually hidden polite status (`.dx-sr`) announces the title. The 220 ms fade-in runs only under `prefers-reduced-motion: no-preference`. No icons, glow, confetti or counters.
- **Inspection page** (`article.dx`, inside the Journal dialog):
  - a *← Back to ‹section›* button;
  - a header with the catalogue number, class tag, "Major discovery" (double underline) or "Routine record", the title (`h2`, receives focus), the major reason in italic, and a field table: Recorded at / Compiled from, Expedition stage, Journal section, Provenance "Fictional — project canon. Not real-world archaeology.";
  - five numbered steps (circled numeral + tracked caps): Observation, Inspection, Interpretation, Journal record, Further investigation.
- **Reasoning tiers by rule, always labelled:**

  | Tier | Rule |
  |---|---|
  | Directly observed | solid left rule |
  | Stated by the source | dashed |
  | Campaign history · fictional canon | dotted |
  | Supported explanation | double |
  | Hypothesis · not established | dashed, italic text |
  | Open question | heavy rule |

- **Lens** (`.dx-lens`):
  - a framed paper panel with a mono position line ("Feature 2 of 3", `aria-live="polite"`) and the current item in serif;
  - *Previous* / *Next* (44 px, disabled at the ends);
  - a list of every item as 44 px buttons with `aria-current`.

  Inscription lines keep the dashed "stated" rule.
- **Figures:**
  - the survey chart reuses the in-game canvas drawing, captioned as an in-game drawing, not a photograph or reconstruction;
  - the ward roster is a plain table (`table.dx-roster`).
- **Comparison:** "Compare with ‹title›" toggles (`aria-expanded`) open a two-column grid of both texts and the stated basis. It is one column at ≤ 760 px.
- **Card action:** every record card gains *Inspect* (`Inspect: ‹title›`). Back returns focus to it.
- **Index:** "Latest entries" lists the five most recently recorded entries (append order) as 44 px title buttons with their class written beside them.
- **Forced colours:** the slip uses `CanvasText` / `ButtonText` borders; the current lens item gets a `CanvasText` outline. Tier rules survive because they are border styles, not colours.
- **Tokens added:** none.

---

## 16. Gameplay interface: mechanisms, puzzle state and exploration HUD

Presentation only. No puzzle simulation, save, progression or world data is touched.

### 16.1 Mechanism visual language (`src/components/mechanism/`)
- **Generic primitives** (water-agnostic, reusable by later puzzle families): `MechanismPanel`, `MechanismKey` (legend), `FieldNote` (`hint` dotted, `blocked` solid, `restored` double border), `MechanismActions`. Scoped tokens `--mech-*` live in `mechanism.css`.
- **Materials:** weathered stone slabs, a dark bedrock board in a stone table frame, carved channel grooves, brass collars/lugs for turning parts, slate-teal water (`#4a7a80`). No glow, no cartoon water, no timers, no decorative particles.
- **Interactive vs static** is carried by shape, not colour: turning parts stand proud with a brass collar, four lugs and a ↻ mark; fixed and source/outlet parts are sunk into the stone and are `disabled`.

### 16.2 Puzzle state vocabulary (never colour alone)
| State | Cue |
|---|---|
| Turns | brass collar + lugs + ↻ mark, `tile-movable` |
| Fixed in stone | sunk slab, boss mark, `disabled` |
| Spring (source) | basin with ripples, label "carrying water" when wet |
| Outlet gate | arch |
| Water flowing | teal fill + dashed flow line + chevrons showing direction |
| Water stops | brass cap bar on the dry side of the last wet channel (shown after a failed release only) |
| Restored | ledger-paper card headed "Mechanism restored" |

Each tile has a descriptive `aria-label` (kind, open sides, turn direction, wet/dry, row/column). A persistent `role="status"` region announces hints and blocked releases. Arrow keys move focus between turnable parts; Enter/Space rotate. Focus ring 3px. Controls ≥ 48px. Tile rotation animation is disabled under `prefers-reduced-motion`.

`puzzleFlow.ts#analyseFlow` derives flow direction and dead ends from the existing `simulateWater` result. It never decides success.

### 16.3 Exploration HUD (`world/hud-atlas.css`)
Scoped under `.world-hud-container`. Film-black translucent panels, hairline bone borders, 3px ember left rule, serif titles, mono coordinates, flat vitals (labelled), no glow or pulse. Interaction prompt is a ledger slip with a double top rule. All controls keep their keys (J, M, Escape unchanged). Diagnostics (FPS overlay, renderer notice) stay available. Quest tracker header no longer nests a button inside `role="button"`; the toggle is a real button with `aria-expanded`, and the title is a real button that opens the Journal.

### 16.4 In-world map rules
Chrome uses the atlas skin; canvas drawing, coordinates and filters are unchanged. The chart carries a permanent note: it is a schematic of explored ground, not a survey-accurate plan of the 3D world. Only locations already in game data are plotted; Locations 4–6 are not invented.

---

## 17. Global atlas and navigation hierarchy

Hierarchy: **Global atlas → Continent → Region → Location → Mission → Discovery** (master plan §3.2, §8.2). Today the Global atlas, one fictional expedition (Survey 01), its regions, locations and missions are real; continents are orientation only.

- **Rendering decision:** a lightweight 2D SVG world sheet (Equal Earth projection), not a WebGL globe. Reasons: no new dependency, no WebGL requirement to reach the expedition, no GPU resources to dispose, trivially accessible, and the continents carry no content that benefits from rotation. The chunk (`WorldSheet`) is lazy-loaded; the initial bundle is unchanged apart from a few kilobytes of UI.
- **Geography:** Natural Earth 1:110m only (see `ASSET_ATTRIBUTIONS.md` §8). Never hand-drawn or generated. Continent outlines only: no national boundaries, no territorial styling.
- **Honesty rules:** a continent with no expedition says "Not yet surveyed" and offers no action. No percentages, counts of empty locations or fake markers. The Forest Basin is a separate record ("Fictional · geographic placement unconfirmed") and is never plotted.
- **Palette:** ocean `#1c3b45`, land tinted per continent in muted natural tones, film-black frame, ember used only for emphasis. Names are always written; selection is shown by brightening the chosen continent, dimming the rest, labelling and the dossier note, never colour alone.
- **Interaction:** pointer drag, wheel, +/− buttons, keyboard (arrows pan, + − zoom, 0 reset), Reset button, accessible continent index with `aria-pressed`, selectable continent paths (Enter/Space), "← Whole atlas" clears selection. Focus ring 3px; touch targets ≥ 48px; reduced motion removes transitions.
- **Return paths:** Home → Global atlas → "Current expedition" opens the location dossier in one step; "Open the Forest Basin" opens the regional survey; Back from the survey returns to the Global atlas; "Resume exploring" returns to the field.
- **Extending:** add a continent expedition by putting its id in `CONTINENTS[].expeditions` and supplying real content; the index then reads "N charted". Add the expedition record next to `FOREST_BASIN_RECORD`; do not reuse the fictional one.

---

## 18. Final interfaces: settings, record, discovery, cinematic, status

- **Settings** (`world/SettingsModal.tsx`, `settings-atlas.css`): three labelled sections, Display and graphics / Audio / Accessibility. Controls are native inputs (checkbox, range) or `aria-pressed` segmented buttons (48px, selected state shown by fill, bottom rule and a decorative ✓ with empty alt text). Only existing preferences appear; nothing is decorative. Close is a visible button; Escape and `G` close.
- **Reduce motion:** one stored preference (existing audio-preferences blob, `reducedMotion`) drives (a) the existing 3D cinematic and survey-cabinet behaviour and (b) `:root[data-reduce-motion]`, which stops CSS animation/transition in shared UI. It does not freeze 3D scene animation; the help text says so. The OS `prefers-reduced-motion` setting is honoured independently by each stylesheet.
- **Explorer record:** a ledger-paper personnel record listing only data that exists (assignment, level, XP, sites restored, relics). Missing data is stated ("Not recorded in this build"), never invented.
- **Discovery:** toast and site dossier use the ledger-slip language (double top rule, serif title, mono label, stamp "Fiction · project canon"). No icons, glow, confetti or currency.
- **Cinematic:** title in serif small caps with ember eyebrow and hairlines; subtitles on a solid black plate (computed contrast 21:1); controls 44px, labelled with their keys ("Pause [P]", "Skip [Esc]"); letterbox only inside the cinematic overlay.
- **Status screens:** loading badge and shared-save screen use plain-language, truthful text prefixed "Status:" / "Problem:" so state never relies on colour; no fabricated progress.
- **Native `<dialog>` note:** a global margin reset pinned non-overlay dialogs top-left; `dialog.atlas-sheet` now sets `margin: auto`.

## Expedition lifecycle

After storage and pending presentation checks, the Adventure Home primary action is Start Expedition for an empty slot or Continue Adventure for a returning explorer. Keep replacement last and confined to Home. Show the current chapter and rewards, export, safe Cancel and an explicit replacement verb. Never style a destructive action as the default.

The pause sheet uses atlas ink, brass borders, paper text and 44 px minimum action height. The field has a visible Pause button and mechanism panels include their own reachable control inside the native modal. Use P to pause a board without closing it. Escape belongs to the top sheet or cinematic before gameplay. Resume, Journal, map, Settings and Home preserve the mounted expedition. The atlas opened here is a reference view with dossier and briefing navigation. Mission launch remains available through existing gameplay navigation. Explain the distinction between same-tab continuation and durable reload checkpoints. No success message until a write succeeds.

## 19. Overnight additions: high contrast, touch targets, scene loading

- **High contrast** is a device preference (Settings → Accessibility → "High contrast"), stored as `highContrast` in the existing accessibility preferences blob (`tideline_audio_prefs_v1`), never in the save. It sets `:root[data-contrast='high']`, which overrides tokens in `src/styles/atlas-tokens.css`: muted text `#f1ead6`, text on night `#fffaf0`, stronger hairlines, near-opaque night surfaces (0.97), 2 px and 3 px rules, and a 3 px `:focus-visible` outline. Only small text-bearing overlays become opaque (Sanctuary HUD and action, dialogue toast, prompt, controls hint). Full-width bars stay translucent, because an opaque band over the scene read as a broken layout. It complements, and does not replace, `prefers-contrast: more` and forced colours.
- **Touch targets:** under `@media (pointer: coarse)` the minimap and HUD collapse toggles are at least 44 × 44 px. Icon-only buttons carry an accessible name (for example "Open full expedition map").
- **Scene loading:** 3D scenes load on demand. While one loads, show the plain status "Preparing the 3D scene…" (`.scene-chunk-loading`, centred small caps on the night surface, `role="status"`). Never show a blank canvas or invented progress.
- **Escape in the atlas:** with no dialog open, Escape steps back one atlas level (basin → global → field). A selected site in the basin survey is cleared first.

## 20. Premium pass: field instruments, journal rows, field notes

Branch `design/premium-experience`. The identity is set out in PREMIUM_VISUAL_DIRECTION.md: an
illustrated expedition journal. This pass changes the interface layer only; D-004 still governs scenes.

- **Tokens.** `src/styles/atlas-tokens.css` adds a semantic layer of primitives (ivory, charcoal, slate,
  bronze, stone, forest, mineral, amber, earth) and roles: `--atlas-sheet-*`, `--atlas-hud-*`,
  `--atlas-mark-*`, type roles, `--atlas-control-h` (44 px) and motion durations (press 110 ms, reveal
  220 ms, notice 320 ms, scene 600 ms). Every motion token is zero under reduced motion. High contrast
  overrides the HUD and sheet roles too. `--atlas-hud-bg` is opaque enough (0.86) for muted text to stay at
  or above 4.5:1 over pale scenery.
- **One paper family.** Every paper surface (Journal, dossier, briefing, profile record, prompt slip,
  discovery notice, mechanism notes, atlas folio) uses `--atlas-sheet-*`: `bg` ivory-50, `band` for tabs,
  `field` (ivory-25) for cards and inputs, `rule-mid` for Journal rules. `--atlas-ledger`,
  `--atlas-text-*-on-ledger` and `--atlas-shadow-paper` are retired; earlier sections that say "ledger"
  now mean this sheet paper. Ink 13.8:1, muted 6.7:1 on the sheet (5.8:1 on the band).
- **Icons.** Field icons are original thin-line SVG (`HudIcon.tsx`): 18 px, `currentColor`, always
  `aria-hidden`, and always paired with words or an accessible name. Emoji are not used as icons anywhere in
  the HUD or temple HUDs.
- **Instrument buttons.** Words, then the key as a small `kbd`. Toggles use `aria-pressed`; the field kit
  uses `aria-expanded` and `aria-controls`. Below 600 px, secondary instruments fall back to icons, while
  Journal, Map and the kit contents keep their words. Under forced colours an active toggle gets a
  Highlight outline.
- **Sheet focus.** On dark sheets (Home menu, Pause): a 2 px bronze rule plus the entry's own mark. High
  contrast restores the 3 px focus colour. On paper: `--hj-focus`.
- **Journal rows.** Catalogue numbers sit on the title line (index) or span the row above it (evidence
  workbench); they never wrap into stacked mono lines.
- **Field notes.** An offline helper on a Journal tab, labelled "rules, not AI". Answers are a notebook log
  (`role="log"`), cite recorded entries as inspectable links, survive tab changes and are cleared when the
  Journal closes. See AI_ASSISTANCE_ARCHITECTURE.md.
- **Minimal HUD.** A device preference (`minimalHud` in `tideline_audio_prefs_v1`, never in the save),
  mirrored to `:root[data-hud='minimal']`.
