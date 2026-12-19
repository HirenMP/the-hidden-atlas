# The Hidden Atlas · Discovery and archaeological experience

Development design · branch `design/discovery-experience` from `fc67162`. Governs how a recorded find is presented, inspected and reviewed. It adds presentation only: no campaign, reward, geography, story or save-schema change. Results and limits are in DISCOVERY_IMPLEMENTATION_REPORT.md.

## 1. Purpose

A recorded find should answer, in this order:

1. what was found;
2. where, when the record establishes it;
3. what can be observed;
4. why it matters;
5. what supports the reading;
6. what remains unknown;
7. how it connects to the expedition.

The game already records 58 codex entries, the Sanctuary Gallery notes, the Crossing Record and the Silent Meridian chart. Before this work, a find showed as a Journal card at most, and nothing marked it at the moment of recording. This design keeps every existing trigger and reward. It adds a non-modal notice when something is recorded and an inspection page inside the Journal.

## 2. Principles

- **Canon only.** Every sentence shown is an exact substring of the record's own description or significance, or of the Gallery note, inspection, Crossing Record, roster or survey chart it comes from. The presentation reorganises canon; it never adds to it. `test-discovery.mjs` checks all 117 statements and every inspection item.
- **No invented specifics.** Nothing adds measurements, dates, translations, materials, coordinates or real-world claims. Numbers appear only where the record already has them (for example 315°, 21/14/9). A class has one plain "Not recorded" line for what the expedition never established.
- **Fiction is labelled.** Each inspection's provenance reads "Fictional — project canon. Not real-world archaeology." Forest Basin history is never presented as documented archaeology.
- **No reconstruction.** The only drawing is the existing in-game survey chart, captioned "In-game drawing… Not a photograph or a reconstruction." No model, texture, photograph or artwork was added.
- **Concealment.** Only recorded entries reach the model. A locked record's title, text and inspection detail are never rendered: not in the notice, the inspection, the latest-entries list or the comparison links.
- **Inspection grants nothing.** Opening, re-opening, stepping through features, pinning and replaying a memory leave XP, relics, quests, story and save content unchanged.
- **Play is never trapped.** Notices are non-modal. They wait while a modal panel or a cinematic is showing. Inspecting suspends the game exactly as Pause does, and closing returns to play.

## 3. Five classes

Four classes follow the codex category. The fifth is an audited subset of field observations.

| Class | Source | Inspection step | Count |
|---|---|---|---|
| Field observation | `discovery` category | Field notes | 29 |
| Inscription | `inscription` category (Gallery notes excepted) | Read the inscription | 12 |
| Artefact and relic | `relic` category | Examine recorded features | 2 |
| Historical account | `history` category, plus the Crossing Record | Read the account | 6 |
| Scientific and engineering observation | 9 named records whose text records an instrument, measurement or engineered feature: southern lead, root feed, emergency spill, survey chart and the five Gallery records | Readings and features | 9 |

The Gallery records stay filed under Inscriptions in the Journal and keep their evidence type on the board (`KIND_BY_CATEGORY` is unchanged). Only the presentation class differs.

## 4. Major and routine

A record is **major** only if it ends a mission, recovers a relic or carries the campaign's open question. There are seven:

- the Verdant Sluice Talisman;
- the Prism of Still Waters;
- the Southern Overflow (Silent Reservoir result);
- the Warden Transit Order (Sentinel Bypass result);
- the Closing Order;
- the Crossing Record;
- the Silent Meridian Survey Chart (the unresolved 315° bearing).

| | Routine | Major |
|---|---|---|
| Notice eyebrow | "Recorded in the Journal · ‹class›" | "Major discovery · ‹class›" |
| Notice rule | single 4 px left rule | double left rule, double top rule |
| Lifetime | 8 s of game time; held while hovered or focused | stays until the player chooses Inspect or Later |
| Inspection header | "Routine record" | "Major discovery" plus a one-line reason |

When several records arrive together, the notice leads with a major record. It reads "and N more records entered", and "N more waiting" when other notices are queued. Nothing animates beyond a 220 ms fade-in, and only when the system allows motion.

## 5. Sequence

**Observation → Inspection → Interpretation → Journal record → Further investigation.** Each step is a numbered section of one inspection page.

1. **Observation.** The first statement, under its tier label. Inscriptions and accounts read "Stated by the inscription" or "Stated by the account", because they are sources, not observations.
2. **Inspection.** A lens steps through the record's own sentences or features ("Feature 2 of 3", Previous/Next, plus a list of every item). Where canon has it, the step also shows:
   - the carved mark (Gallery records);
   - the context line (inscription heading);
   - the ward roster (Crossing Allocations);
   - the survey chart drawing.

   It ends with the class's "Not recorded" line.
3. **Interpretation.** The remaining statements, each in its tier, then open questions marked "Unresolved" or "Open question as recorded".
4. **Journal record.** States that re-opening never repeats a reward. It also offers:
   - the relic memory with Replay, where the record has one;
   - "Compare with…" links to canon connections, with both texts and the stated basis;
   - same-site records.
5. **Further investigation.**
   - The Workbench pin toggle (the same session pins as the board; at most six).
   - "Open the workbench".
   - Lines of inquiry that use this record: only those available to the player, each labelled "Your deduction · verified" or "Open line of inquiry · not yet tested".
   - The player's own hypotheses and proposals that cite it, labelled as theirs.

## 6. Reasoning tiers

| Tier | Label | Rule style |
|---|---|---|
| observed | Directly observed | solid |
| stated | Stated by the source (or a specific label) | dashed |
| canon | Campaign history · fictional canon | dotted |
| explanation | Supported explanation | double |
| hypothesis | Hypothesis · not established | italic text, dashed |
| open question | Unresolved / Open question as recorded | heavy rule |

The label is always written; line style is a second cue, never the only one. Assignments with their own wording:

- **Crossing Record.**
  - Observed: what the explorer sees (the roots drinking, the reed float, the dry bronze bands).
  - Stated, "Recorded by the wardens": the cracked return, the last flow sent to the crossing, Seli's receipt of every listed group, the sealing under Nera's order.
  - Hypothesis, "The explorer's own inference": the explorer's own reading of where the silence begins.
  - Unresolved: "I do not know where the people went from there."
- **Survey chart.**
  - Observed: the chart's own description.
  - Supported explanation, "Supported by the chart": "The fixed north reference…".
  - Hypothesis, "Possibility recorded · not established": "The northwest bearing may lead…".
  - Unresolved: "Its destination remains unknown."

  The 315° bearing is never canon and never verified as a destination.
- **Gallery records.** The detail is observed. The lesson is a supported explanation, except the cap, whose lesson is kept as campaign canon.
- **The Great Silence and The Rivers Beneath.** Their stated unknowns are shown as open questions *as recorded*. The game does not answer them.

## 7. Journal and Evidence Board

- Every record card has an **Inspect** button (`Inspect: ‹title›`). The Index lists the five latest entries, taken from the story's append order.
- Inspection is a page inside the Journal's existing native dialog. It reuses that dialog's modality, Escape order and focus behaviour:
  - focus moves to the record title;
  - "← Back to ‹section›" returns focus to the card's Inspect button.
- "Open the workbench" and "Open lines of inquiry" switch to the Evidence tab. Nothing is auto-verified: a deduction shows as verified only if the player already tested it.
- Pins are the board's own session pins. Adding one from an inspection is the same action as on the shelf.

## 8. Moments of discovery

- `DiscoveryNotice` watches `unlockedCodexIds` for entries added during this session. Entries present when the expedition loaded are never announced.
- It shows only while play is active: not during Home, Pause, the ending page, an inspection, a cinematic or any open modal (`topModalDialog()`). It polls every 300 ms while something is queued.
- **Inspect** opens one App-level Journal on that record and suspends the game clock (`frozen` includes `inspecting`). **J** or **Escape** closes it and play resumes. **Later** or **Dismiss** removes the notice; the record stays in the Journal.
- A visually hidden polite status line announces "Recorded in the Journal: ‹title›[ and N more]." The visible slip never takes focus.

## 9. Escape precedence fix

Defect (documented in INVESTIGATION_QUALIFICATION_REPORT.md as open): when focus had left a modal Journal and rested on the page body, App's document-level Escape handler did not see a dialog ancestor and opened Pause over the Journal.

Fix (`src/App.tsx`, one line): the handler also checks `topModalDialog()` and leaves Escape to that dialog. The existing exception for P on a puzzle board is kept. Nothing else in the key handling changed.

A related finding shaped §8. Chromium groups two modal dialogs opened from one user activation under one close request, so a single Escape closes both. Opening the Pause menu and the Journal from one click therefore left the game paused with no visible menu. The notice now opens a single Journal on its own, and no Pause sheet is involved.

## 10. Relic memory corrections

- `CinematicOverlay` showed the Talisman's memory card in every relic cinematic, including the Prism's. It now shows the memory that belongs to the playing cinematic, and none if it has no memory.
- The Journal matched memories by exact relic title. The Prism's codex title, "Aqualith Current Sigil (Prism of Still Waters)", differs from its memory's relic name, so the Prism's memory never appeared. The match is now explicit: the title equals the relic name, or includes it in parentheses.

## 11. Visual language

See UI_DESIGN_SYSTEM.md §15.2. The design uses the existing ledger paper, ink rules, mono catalogue numbers and 44 px targets. No new tokens, images or rendering passes.

## 12. Save and lifecycle

- Save version stays 6. No new persistent field.
- The notice's seen and queue state, the open inspection, the lens position and the comparison toggles all live only in memory.
- Pins remain session-only, as on the board.
- All save ownership, replacement, recovery, old-client refusal, note persistence and checkpoint behaviour is untouched.
