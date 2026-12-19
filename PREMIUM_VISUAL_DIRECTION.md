# Premium visual direction — "an illustrated expedition journal brought to life"

Status: working direction for `design/premium-experience`. Companion to VISUAL_DIRECTION.md (owner
decision D-004) and UI_DESIGN_SYSTEM.md. Where they differ, D-004 governs the **scenes** and this document
governs the **interface layer**.

## 1. Identity

The explorer carries three kinds of object, and every interface is one of them:

| Object | Interface | Material | Voice |
|---|---|---|---|
| **The field journal** | Journal, Evidence board, record inspection, dossier, briefing, assistant notebook | Ivory paper, iron-gall ink, pencil rules, bronze stamps | Observed, dated, catalogued |
| **The instruments** | Field HUD, compass, objective line, prompts | Charcoal body, bone engraving, bronze bezel | Terse, factual, never alarmed |
| **The survey sheets** | Atlas, basin survey, mini-map | Ivory sheet, contour ink, mineral-blue water | Surveyed or blank, nothing in between |

The scene stays grounded and cinematic (D-004). The interface reads as real things laid over it. Nothing
in the interface pretends to be technology the explorer could not carry: no sonar, no energy readings, no
holograms.

## 2. Principles learned from the references (study only; nothing copied)

* **Field notebooks and naturalists' journals:** one focal element per page; numbered captions; the
  difference between observation and interpretation is visible on the page.
* **Survey and ordnance sheets:** hierarchy by line weight and lettering, not colour; blank ground is honest.
* **Museum catalogue cards:** catalogue number, title, provenance line, in that order and always aligned.
* **Restrained adventure-game HUDs** (the D-004 reference set, for principle only): the HUD steps back
  during exploration and comes forward when something can be done; the world is the main information
  surface; nothing on screen is decorative.

Nothing from any reference enters the repository: no layouts traced, no icons, no type, no textures.

## 3. Palette

These are the semantic tokens in `src/styles/atlas-tokens.css`. Contrast ratios were computed from the hex
values; they have not been checked with an external audit tool.

| Family | Tokens | Role |
|---|---|---|
| Ivory paper | `--atlas-ivory-50/200/400` | Sheet surface, ruled bands, paper edge |
| Charcoal and slate | `--atlas-charcoal-900/700`, `--atlas-slate-700/500/300` | Instrument bodies, HUD, night surfaces |
| Ink | `--atlas-ink` (13.8:1 on ivory), `--atlas-ink-muted` (6.7:1) | Reading text on sheets |
| Bronze | `--atlas-bronze-700/500/300` | Instrument bezels, stamps, catalogue marks |
| Stone | `--atlas-stone-500/300` | Inactive, archival, secondary lines |
| Forest green | `--atlas-forest-600/300` | Completed, restored (always with a word) |
| Mineral blue | `--atlas-mineral-600/300` | Water, survey information (always with a word) |
| Amber | `--atlas-amber-500` | The single warm accent: primary bar, current objective |
| Earth | `--atlas-earth-600` | Caution on paper (always with a word) |

Rules:

* One amber mark per view.
* State is never colour alone.
* No gradients used as decoration, no glow, no glass blur, no neon, no pill buttons, no card grids.
* The legacy `--neon-*` and `--cyber-*` variables are not used by new work.

## 4. Typography

The type stays system-only: no network fonts and no licensing risk.

* Display serif for titles and entry names.
* Mono for catalogue numbers, coordinates and captions.
* Tracked sans caps for eyebrows.
* Reading text in the serif at 1rem/1.6.
* Line length at most 70ch.

## 5. Components

* **Buttons:** at least 44 px tall. A quiet outline on night surfaces and a ruled outline on paper. The
  primary action is marked by a 3 px amber bar on its leading edge, never by a filled block. Press: an
  inset of 1 px over `--atlas-motion-press`.
* **Tabs:** text tabs on a rule. The selected tab has an ink underline and `aria-selected`; no pills.
* **Dialogs:** a paper sheet for documents and a charcoal panel for instruments. Native `<dialog>`, a
  visible Close, and Escape.
* **Empty states:** say what is missing and how it gets filled (`.atlas-empty-state`).
* **Loading states:** say what is loading (`.atlas-loading-state`). Never show a bare spinner or invented
  progress.
* **Icons:** original thin-line SVG drawn for this project (`currentColor`, 1.5 px stroke on a 24 px grid).
  Every icon has a text label or an accessible name. No emoji.

## 6. Motion

Motion is short and physical, using the `--atlas-motion-*` tokens:

* press 110 ms;
* reveal 220 ms;
* notices 320 ms;
* scene fades 600 ms.

Every token collapses to 0 under `prefers-reduced-motion` or the in-game Reduce motion setting. Nothing
loops for attention. Nothing moves while the player reads.

## 7. Field HUD (Phase 5)

The default layout:

* **Upper left:** the region name in engraved caps, the objective line, and stamina and vitality as thin
  rules.
* **Upper right:** a single row of labelled instrument buttons (Journal, Map, Settings, Touch) plus a
  "Field kit" disclosure for weather, sound, key hints and Home. The renderer switch stays visible.
* **Upper centre:** a compass line naming the nearest recorded site, with a bearing taken only from
  verified game coordinates.
* **Lower centre:** contextual key hints, which keep clear of the Pause control.

Rank, XP and relic count live in one place, the expandable details. **Minimal HUD**, a device preference,
keeps only the region, the objective line, prompts, Pause, Journal and Map.

## 8. What this direction will not do

* Invent geography, measurements, translations, dates or materials.
* Change puzzle solutions, rewards or progression.
* Replace the procedural Home plate with unlicensed art.
* Restyle every legacy screen in one pass.
