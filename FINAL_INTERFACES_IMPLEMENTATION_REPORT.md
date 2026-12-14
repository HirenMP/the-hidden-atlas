# Final Interfaces, Discovery & Cinematic Presentation — Implementation Report (Phase 6)

Branch `design/creative-complete`, working tree on top of `482774a`. Uncommitted. No App.tsx, save, reward, story or 3D-environment code changed.

## 1. Audit and classification
| Interface | Status | Notes |
|---|---|---|
| SettingsModal | REFINE | Rebuilt markup/skin; same props, same preferences, same handlers |
| Graphics/audio preferences | REUSE | `saveGraphicsPreferences` and `saveAudioPreferences` untouched |
| Explorer Profile | REFINE | Only existing `HomeProgress` data |
| Pause menu | MISSING / BLOCKED | No pause exists in 2D or 3D (Escape only closes overlays; Physics `paused` follows `isActive`/cinematic). A pause screen would need App/simulation architecture (see §5) |
| Character customization | MISSING | No name, outfit, headwear or backpack data exists; `explorer_base.glb` is absent and was not retrieved |
| Discovery toast (`forest-discovery-toast`) | REFINE | CSS only; markup untouched (it lives inside the 3D world file) |
| Site dossier / reward preview (`MissionDossierDrawer`) | REFINE | Emoji icons replaced; "Rewards on completion" wording; fiction stamp |
| Puzzle completion | REUSE | Refined in Phase 4 |
| Quest reward / Journal update | REUSE | Journal refined in Phase 3; no separate reward screen exists |
| Relic-memory card | REFINE | Skin + "fiction" label; text and timing untouched |
| Cinematic overlay + subtitles | REFINE | Skin, labels; timing, camera, skip/pause logic untouched. **Replay exists**: the Journal offers "Replay opening cinematic" (prologue), the forest-return epilogue replay and relic-memory replay, wired through `onReplayCinematic` in the 3D world and both temples (restricted to `opening_prologue`, `forest_return_epilogue`, `aqueduct_return_epilogue`). Not changed by this phase; the in-cinematic overlay itself has Pause and Skip but no replay button |
| Loading badge | REFINE | Skin only; no percentage exists |
| Save-status screen (`SaveSessionGate`) | REFINE (CSS only) | Messages and Retry unchanged; Codex owns the logic |
| Dialog utilities (`useGameDialog`) | REUSE | |

## 2. What changed
New: `world/settings-atlas.css`, `world/discovery-atlas.css`, `game/cinematics/cinematic-atlas.css`. Modified: `SettingsModal.tsx`, `HomeScreen.tsx` + `.css` (profile, dialog centring), `MissionDossierDrawer.tsx` (labels, import), `WorldHUD.tsx` (CSS import), `CinematicOverlay.tsx` (labels, CSS import), `UI_DESIGN_SYSTEM.md` §18.
Integration-sensitive: (a) `applyReducedMotion` runs at import of `SettingsModal` and mirrors the existing `reducedMotion` pref to `<html data-reduce-motion>`; (b) the Settings dialog now labels itself via `aria-labelledby`; (c) cinematic buttons/labels lost glyph characters; (d) `SaveSessionGate` is styled via attribute selectors only, so Codex's file has no merge conflict.
Settings audio mute: the build has no mute switch and none was added; sliders at 0% silence a channel. **High-contrast mode was not implemented**: it needs a new persisted preference (new storage or an extended preferences schema), which was not authorised. Codex requirement below.

## 3. Validation
`tsc -b`, lint and build pass.
Real 2D app (Playwright, headless Chromium): Settings opens from Home at desktop and 390px; subtitle size, graphics preset and reduced-motion persist through the existing stores; `aria-pressed` states correct; reduce-motion sets/removes the root attribute; segmented targets ≥ 48px; Escape closes Settings and Profile and focus returns to a Home button; Profile shows no invented name; no horizontal overflow at 390px; the shared-save status screen appears in a second tab with its original message.
Real 3D game (SwiftShader): the Prologue cinematic overlay shows the title bar, subtitles (computed contrast 21:1) and labelled controls; Escape skips it; nothing remains capturing input afterwards.
**Fixture-based (injected markup using the real class names, not real game events):** discovery toast and site dossier screenshots (`*-FIXTURE.png`); their contrast (12.1:1, 9.5:1) is computed from styles.
Contrast numbers are computed with the WCAG formula, **not axe or any automated accessibility engine** (none installed). No real screen-reader, real-device or real-GPU testing; no performance claims. Not tested: the in-puzzle pause (does not exist), the existing Journal-based cinematic replay buttons (present but not exercised in this phase), Settings from inside the 3D world, and the real discovery toast and dossier in play.
**Verification follow-up (real, 2D/3D app):** the earlier placeholder slider check was replaced by a genuine test: focusing the Master volume slider and pressing ArrowLeft twice changed 0.85 → 0.75 and the stored audio preference matched; End and Home set 1 and 0 and persisted; Brightness ArrowRight changed 1.15 → 1.20 in the stored graphics preferences. The loading badge was captured from the real 3D app (`loading-badge-3d.png`, SwiftShader, desktop only; phone not captured).
**Test classification:** *real game*: Settings, Profile, save-status screen, slider/preference checks, 3D cinematic and loading badge. *Fixture (injected markup, not gameplay)*: `discovery-toast-FIXTURE.png`, `dossier-FIXTURE.png` and their contrast numbers. Real toast/dossier presentation in play remains unverified.
Bug caught: the per-button ✓ pseudo-content was being included in accessible names; fixed with empty alt text. A pre-existing defect also fixed: the profile dialog was pinned top-left with white heading text on paper.

## 4. Gaps and Codex requirements
1. **Pause:** specification. A pause overlay must (a) set a single `paused` flag that stops Rapier (`Physics paused`), movement, wildlife and timers, and blocks pointer-lock/input; (b) offer Resume, Journal, Map, Settings and Home only (no reset or restart); (c) show the existing save-status result without inventing saves; (d) Escape toggles it only when no other overlay is open. Needs App-level state and agreement with Chapter 6 flows.
2. **High-contrast and mute:** needs a persisted preference (extend the audio/UI preferences schema or add one storage key) approved by Codex.
3. **Customization:** needs player appearance data in the v5 save, a character model and approved assets before any UI.
4. **Cinematic replay:** existing = Journal replay buttons for the prologue, forest-return epilogue and relic memories (see §1). Missing = a replay entry for other cinematics (for example any added by Chapter 6), a replay control inside the Settings or pause screen, and a replay inside the cinematic overlay. Any addition must be story-state-safe.
5. **Discovery presentation:** a full discovery screen (title, location, evidence, significance, journal update, new leads, continue) needs a discovery content schema; today's toast carries only name and title.
6. **Save errors:** if the v5 recovery work adds new error kinds, extend `ISSUE_MESSAGE` and keep "Problem:/Status:" prefixes.
7. Remove the 3D file's decorative `✦` toast markup when convenient (hidden by CSS now).

## 5. Consolidated Codex requirements (accessibility, customization, pause)
**Accessibility:** (1) persisted high-contrast UI preference; (2) optional dedicated mute switch; (3) real screen-reader pass (NVDA/VoiceOver) of Settings, Profile, Journal, Atlas, puzzle board and cinematic subtitles; (4) a proper automated engine (for example axe) in CI; (5) decide whether `reducedMotion` should also gate 3D ambient animation; (6) caption/subtitle coverage review for all Chapter 6 cinematics; (7) apply `data-reduce-motion` consistently in all entry paths (currently set at module load of `SettingsModal`).
**Customization:** save fields for explorer name and appearance (outfit, headwear, backpack), an approved character model and assets (`explorer_base.glb` is absent and was not retrieved), a naming/validation rule, and then an interface using the Profile record.
**Pause:** see §4 item 1 (single paused flag stopping physics, movement, wildlife and timers; blocked input; only Resume, Journal, Map, Settings, Home; no reset or restart; truthful save status; Escape toggles only when no other overlay is open).
