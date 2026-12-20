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
| Ivory paper | `--atlas-ivory-25/50/200/400` | Raised field (cards, inputs, plates), sheet surface, ruled bands, paper edge. The only paper family: the Journal, dossier, briefing, profile record, prompt slip, discovery notice and mechanism notes all use `--atlas-sheet-*`; the old ledger paper is retired |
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

## 7. Field HUD (Phase 5, as built)

The default layout:

* **Upper left:** the region name in engraved caps, the objective line, and stamina and vitality as thin
  rules.
* **Upper right:** one row of labelled instrument buttons: Journal, Map, Settings, Touch, and **Kit**, a
  disclosure for weather, sound and key hints. The renderer switch stays visible. Home is not in the kit:
  the old HUD "Sanctum" button only ever opened Pause, and Pause (always on screen) holds Return to Home.
* **Upper centre:** a compass line naming the nearest recorded site and its distance, with a needle whose
  bearing is taken only from the site's mapped coordinates. The needle does not ease between readings,
  so it never spins the long way round.
* **Lower centre:** key hints, grouped so a key never wraps away from its meaning, kept clear of Pause.
  Hidden on coarse pointers, where the keys mean nothing.

At 600 px and below, Settings, Touch and Kit become icons with their accessible names. Journal and Map
keep their words, and so does everything inside the kit.

Rank, XP and relic count live in one place, the expandable details. **Minimal HUD**, a device preference,
keeps the region, the objective line, prompts, Journal, Map, touch controls, the 2D/3D switch and Pause.
It reserves the space above Pause, so prompts never slide under it.

HUD panels use `--atlas-hud-bg` at 0.86 opacity. That keeps muted HUD text at or above 4.5:1 even over a
pale sky.

## 8. What this direction will not do

* Invent geography, measurements, translations, dates or materials.
* Change puzzle solutions, rewards or progression.
* Replace the procedural Home plate with unlicensed art.
* Restyle every legacy screen in one pass.
