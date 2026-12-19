# Campaign Stabilization Report (Overnight Stage 2)

Branch `development/overnight-expedition-polish`, from `4dbb9e4`. Every result below was observed in this session
with the commands listed at the end. Browser results are software-rendered (SwiftShader); none qualify GPU hardware.

## Starting failures

`test-last-sanctuary-browser.mjs` failed five cases, identically on the branch and on `fc67162`: `basin`, `gallery`,
`gallery3d`, `world` and `faults`. The other nine cases passed. `basin` also failed on the bisect builds `c3047b8`,
`81cb34d` and `f94f496`, so bisection could not localize it. The cause was found by reading the code and with a
browser diagnostic instead.

## 2.1 `final_chapter` reads `available` where `in_progress` is expected (`basin`)

**Verdict: test defect, product correct.**

- Restoring the fixture in Node (`restoreCampaignProgress`) gives `final_chapter: 'in_progress'`. A Gallery checkpoint
  with records reconciles to that in `applySanctuaryProgress`.
- In the browser, the stored save keeps the fixture's `available` while Home is shown: Home never writes. After
  Continue, App's autosave writes the reconciled `in_progress` after its 300 ms debounce.
- The test read storage between those two moments.

The fix waits for the first write (a new `timestamp`) before treating storage as the game's state (`firstWrite` in
the suite). No progression assertion changed. Regression coverage in `test-last-sanctuary.mjs` checks that the
reconciliation gives `in_progress` for a Gallery checkpoint, `available` without one, and `completed` after the ending.

## 2.2 Gallery entrance and Sealed Core timeouts (`gallery`, `gallery3d`, `faults`, `world`)

Two separate causes.

1. **Stale expectation after Adventure Home (test).** A waiting tab that never left Home recovers its save on Home
   after **Retry loading save**. It does not resume play by itself. The Forbidden Threshold handoff suite already
   established this, independently: it clicks Continue after the retry (`test-forbidden-threshold-browser.mjs`
   line 445). `gallery` (line 685) and `faults` (line 491) expected the play prompt directly. A diagnostic showed
   the Home menu at that point, with the recovered Level 9 · 2550 XP profile. The suites now continue first, then
   assert the same prompt and checkpoint as before.
2. **E ignored right after the prompt appears (product).** In the 3D Sanctuary rooms, the player controller keeps
   the interact callback in a ref that a passive effect refreshes. That callback was bound to the station *render
   state*. So an E press after the prompt rendered, but before the effect ran, called the stale callback, which had
   no station. `world` failed on every earlier run, at the Sealed Core console after a reload. A diagnostic showed
   that a later E press did open the console.
   - `SanctuaryInterior.interact` now reads `stationRef`, which the position report sets in the same step that shows
     the prompt.
   - The button and E now always act on the station the prompt names.
   - After the fix, `world` and `gallery3d` passed on their first attempt.

## 2.3 Multi-tab scenario D intermittent replay timeout

**Not reproduced; no fix claimed.**

- A diagnostic copy dumped the board before release, and the page on failure.
- It ran `test-multitab-save-integrity-browser.mjs` four times on the preview. Scenario D passed 4 of 4.
- The earlier record was 2 of 3 passing.
- The root cause is not established. The diagnostic copy was deleted.
- The suite stays as it was, with no retry and no weakened wait.

## 2.4 Forest Journal "Replay relic memory"

**Defect.** The forest 3D Journal offered **Replay relic memory**, but the forest ignores relic-memory ids, so the
button closed the Journal and played nothing. The memory sequences' camera paths are authored in their temples'
coordinates (`cinematicData.ts`), so the forest cannot reuse them safely.

| Area | Change |
| --- | --- |
| Where replay is offered | `QuestJournal` takes `canReplayMemory`. The forest offers none. Sunken Gate offers `sanctum_relic_memory`. The Aqueduct offers `aqueduct_relic_memory`. |
| Text where replay can't play | Elsewhere the record reads "This memory replays inside the temple where it was recorded." |
| Home | Home's Journal never offered replay (it gets no handler), and still doesn't. |
| Replay is presentation only | Both temples now skip, on a Journal replay: the viewed-mark, the `temple_entered` story event, and the first-collection recovery card. Before this, an Aqueduct replay re-opened the "CHAPTER 2 RELIC RECOVERED … +500 XP" card. That card granted nothing, but it misstated the moment. |
| Tests (`test-discovery-3d-browser.mjs`) | Forest: no replay button, and the note is shown. Aqueduct: no recovery card after the replay, and the save is unchanged apart from its timestamp. |

## 2.5 Overlay and Escape audit

- **Covered elsewhere:**
  - Pause → Journal or Settings → Escape returns to Pause (expedition suite).
  - Journal and Investigation Escape (investigation and discovery suites).
  - Cinematic skip (discovery 3D).
  - Puzzle and console panels (Sanctuary suite).
- **Architecture:**
  - Native `<dialog>` elements cancel themselves.
  - App's Pause handler yields to any open modal (`topModalDialog`).
  - The cinematic overlay captures Escape for skip.
- **Defect found:** the in-play Atlas screen (M) ignored Escape.
  - Every other surface closes or steps back on it, and Home's browse Atlas already stepped back through its
    dialog's cancel.
  - `AdventureMap` now steps back one level: clear the selection → basin survey → whole atlas → field.
  - The handler is inert while any modal dialog is open, so Home browse and dossier dialogs keep their own handling.
- **New suite:** `test-overlay-escape-browser.mjs` checks four paths:
  - Home Journal and Settings close on Escape back to Home.
  - In play, the Journal (J) closes on Escape without pausing.
  - The Atlas (M) steps back basin → atlas → field without pausing.
  - With nothing open, Escape pauses and then resumes exactly once.

## Files changed

- Product:
  - `src/game/sanctuary/SanctuaryInterior.tsx`
  - `src/components/quest/QuestJournal.tsx`
  - `src/components/journal/RecordCard.tsx`
  - `src/components/journal/DiscoveryInspector.tsx`
  - `src/components/journal/journal.css`
  - `src/game/world/ForestWorld3D.tsx`
  - `src/game/temple/SunkenWaterGateTemple3D.tsx`
  - `src/game/temple/WhisperingAqueductTemple3D.tsx`
  - `src/components/AdventureMap.tsx`
- Tests:
  - `test-last-sanctuary-browser.mjs`
  - `test-last-sanctuary.mjs`
  - `test-discovery-3d-browser.mjs`
  - `test-overlay-escape-browser.mjs` (new)

No save-schema change: the key is still `tideline_forest_save_v2` and the version is still 6. Rewards, XP and
progression rules are untouched.

## Verification (this session)

- 15 of 15 Node suites pass.
- `tsc -p tsconfig.app.json` and `tsc -p tsconfig.node.json`, lint, `npm run build` and `git diff --check` are all clean.
- Last Sanctuary cases after the fixes, each passing on its first attempt:
  - `basin`, `gallery`, `faults`, `world` and `gallery3d`, run individually.
  - The full suite run is recorded in `OVERNIGHT_DEVELOPMENT_TRACKER.md`.
- `test-discovery-3d-browser.mjs` cases `forest` and `aqueduct` pass.
- `test-overlay-escape-browser.mjs` passes, on dev and on preview.

```bash
TIDELINE_TEST_URL=http://127.0.0.1:3382/ TIDELINE_DEV_URL=http://127.0.0.1:3381/ node test-last-sanctuary-browser.mjs
```
```bash
TIDELINE_TEST_URL=http://127.0.0.1:3382/ TIDELINE_DEV_URL=http://127.0.0.1:3381/ ONLY=forest,aqueduct node test-discovery-3d-browser.mjs
```
```bash
TIDELINE_TEST_URL=http://127.0.0.1:3382/ node test-overlay-escape-browser.mjs
```
