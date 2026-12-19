# Accessibility and Usability Report (Overnight Stage 5)

Scope and honesty: every check here runs in headless Chromium.

- **No screen reader** (NVDA, JAWS, VoiceOver, TalkBack) was run, so this report makes no screen-reader claim.
- No physical touch device and no Safari or Firefox were used.
- Forced colours were tested by emulation only.

## Implemented

1. **Persistent high contrast (master plan §10.1; handover D4).**
   - **Control:** Settings → Accessibility → *High contrast*.
   - **Storage:** the existing device-preference store (`tideline_audio_prefs_v1`, sanitized to a strict boolean), next to *Reduce motion*. The campaign save key and version 6 are untouched.
   - **How it applies:** at startup and on change, `<html data-contrast="high">` is set. This drives a token block in `src/styles/atlas-tokens.css`:
     - brighter primary and secondary text on night, paper and ledger;
     - 2 px and 3 px lines;
     - opaque night surfaces;
     - a 3 px focus outline.
   - **In play:** the Sanctuary HUD, the action prompts, the dialogue toasts and the control hints become opaque. A first version also made the full-width HUD layout rows opaque; the screenshot review caught that, and it was corrected (`docs/screenshots/overnight/play-high-contrast-first-attempt.jpg`).
   - The system `prefers-contrast: more` block that already existed is kept.
2. **Touch targets.**
   - At 390 × 844 with touch emulation, the audit found three 20 × 20 px in-play controls: *Expand HUD Details*, the minimap's *Open full map* and *Minimize Mini-Map*.
   - Under `pointer: coarse` they now have 44 × 44 px targets. The desktop look is unchanged.
   - The minimap's ⤢ button had only a `title`. It now has an accessible name.
3. **Escape and overlays** (Stage 2): the in-play Atlas now steps back on Escape, consistent with every other overlay.

## Verified (`test-accessibility-browser.mjs`, new)

- **High contrast:** applies at once, survives a reload, writes no campaign save, and turns off cleanly.
- **Keyboard:** Tab reaches every numbered Home menu item in order. Each stop has a focus outline of at least 2 px. Enter opens the Journal and Escape closes it.
- **Touch at 390 × 844:** Home, Pause and the in-play HUD have no visible control under 44 × 44 px.
- **Forced colours (emulated):** Home renders its menu with no page error, and the primary action is at least 44 px tall.

Existing suites already cover:

- Keyboard play of every puzzle board (Last Sanctuary, discovery and investigation suites).
- Journal and investigation keyboard flows.
- Reduced motion in cinematics and the ending (`EndingBook` and `CinematicOverlay` honour both the stored preference and the system setting).

## Audio and captions

- Every narrative line is on-screen text: cinematics have subtitles, contextual dialogue banners have a size setting, and the ending book is text. Sound carries no information that is not also shown.
- No dialogue was added or changed.

## Not verified / remaining

- **Screen readers:** not tested. The dialogs are native `<dialog>` elements with labels, and the puzzle tiles have labels, but announcement quality is unverified.
- **High-contrast coverage:** the legacy neon-styled HUD panels keep their own colours. Only the token-driven surfaces and the listed overlays change. A full high-contrast pass over the legacy HUD belongs with the HUD redesign.
- **Overlap:** at 1280 × 720 the floating *Pause* button overlaps the end of the bottom key-hint row (the "Shift" hint). Recorded for the HUD pass.
