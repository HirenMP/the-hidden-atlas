# The Hidden Atlas · Investigation system design

Advanced Investigation and Interactive Evidence Board · Development only · Branch `design/investigation-system` (from `integration/hidden-atlas` at `81cb34d`)

PROJECT_MASTER_PLAN.md §4.4 governs. This document describes what was built. INVESTIGATION_IMPLEMENTATION_REPORT.md records verification and limits.

## 1. Purpose

The Evidence tab was a read-only summary. It is now a working board that follows the discovery loop:

| Loop step | Where it happens |
|---|---|
| Mystery | A **line of inquiry** asks a question the player's records can settle, or show to be open. |
| Observation | The **shelf** lists only recorded evidence, searchable and filterable by evidence type. |
| Hypothesis | The player places records on the **comparison table**, proposes **connections** and writes **hypotheses** that cite them. |
| Experiment | The player picks a **reading** and **tests** it against the records on the table. |
| Discovery | A supported reading with the right citations becomes a **verified deduction**, shown with verbatim quotes and catalogue numbers. |
| Application | Verified deductions join the case file beside the canon relationships. Nothing else changes: no XP, relics, quests or story state. |
| New mystery | Each verified deduction ends with **Still open**: what the same records do not say. |

The board is optional. Skipping it blocks nothing, and it never changes the campaign.

## 2. Evidence model

### 2.1 Records

Records are the existing codex entries. Their ids and the 58 frozen catalogue numbers (`catalogue.ts`) are reused unchanged. The four evidence types come from `KIND_BY_CATEGORY`:

| Type | Codex category | Line style |
|---|---|---|
| Field observation | discovery | solid |
| Inscription · source claim | inscription | dashed |
| Artefact record | relic | double |
| Historical account | history | dotted |

### 2.2 Provenance tiers

Every statement on the board belongs to exactly one tier. The tier is always written out and repeated by line style, never by colour alone.

| Tier | Source | Label | Rule |
|---|---|---|---|
| Record | Game data | catalogue number + type | Shown only once recorded. |
| Stated relationship | `CANON_LINKS` in `journalData.ts` | "Stated by the records" | Only when both ends are recorded. Always shows the exact sentence and the record that states it. |
| Verified deduction | `DEDUCTIONS` in `investigation.ts` + player test | "Your deduction · verified" or "Verified · unresolved" | Conclusion and quotes are fixed canon text. Only shown while every required record is recorded. |
| Proposed connection | Player | "Your proposal · not established" | Never merged with stated relationships. |
| Hypothesis | Player, citing ≥1 recorded record | "Your hypothesis · unverified" | Can be revised, set aside, re-cited or deleted. Status is only *open* or *set aside*; there is no "proven" state. |
| Speculation | Player, citing nothing | "Your speculation · no records cited" | Same controls as hypotheses. |

A player's reading is never presented as fact. The only way to reach "verified" is to test one of the fixed readings against the records.

### 2.3 Stated relationships added

Each added link states its own basis, and a Node test checks the basis is verbatim text of the stating record.

| Link | Stated in | Basis |
|---|---|---|
| Crossing Allocations ↔ Seli's Crossing Return (existing) | HA-INS-002 | "The matched seals confirm that all three groups listed in the departure allocations reached the high crossing." |
| Reading the Flood Marks ↔ The Last Closing Order | HA-HIS-001 | "The surviving measurements help explain Nera’s decision to leave the fractured return capped." |
| Central return ↔ The Last Closing Order | HA-INS-016 | "Two bronze bands bridge it, stamped with the seal on Nera’s closing order." |
| Central return ↔ Seli's Crossing Return | HA-INS-016 | "Seli counted all three ward seals at the high crossing." |

## 3. Lines of inquiry

Five questions, all drawn from Chapters 4–6 and the Observatory. No event, person or testimony was added. Each conclusion restates what the cited records already say. The ending is unchanged.

| Id | Question | Requires (must be recorded and cited) | Supported reading | Outcome |
|---|---|---|---|---|
| `crossing_arrivals` | Did every group assigned to the high crossing arrive? | HA-INS-001, HA-INS-002 | All three wards returned their seals at the high crossing | Established |
| `bypass_holds` | Did the wardens have to reopen the damaged return to keep water moving? | HA-INS-004, HA-OBS-003 | The bypass held and the sump took the excess | Established |
| `return_sealed` | Why was the central return kept shut? | HA-INS-003, HA-HIS-001 | Shifting stone had damaged it | Established |
| `safe_outlets` | What did the wardens leave running when they sealed the core? | HA-INS-003, HA-INS-017 | The three safe outlets together, the return left shut | Established |
| `meridian_bearing` | Where does the 315° survey line lead? | HA-OBS-020 | The records do not say | **Unresolved** |

The 315° bearing can only be verified as unresolved. Its other readings (the Skyfall Gauge, or a named destination) are rejected with the chart's own words: the endpoint is blank.

### 3.1 Testing

`testDeduction(deduction, reading, cited, recorded)` returns one of:

- **unavailable**: a required record is not recorded. The UI never reaches this, because the question is concealed.
- **not supported**: the reading is wrong. The feedback quotes or paraphrases only records the question already requires.
- **not yet shown**: the reading is right, but the table does not cite every required record. The feedback names what is missing by its role, for example "the record that shows where the excess water went", never by a hidden title.
- **verified**: the deduction is recorded once and saved.

Cited evidence is whatever is on the comparison table. Wrong attempts are not stored and carry no penalty.

### 3.2 Concealment

- The shelf, its search, the comparison table, connection and hypothesis forms, `aria-label`s and inquiry list read only `getRecordedRecords(story)`.
- A question appears only when every required record is recorded. Hidden questions appear only as a bare count ("3 further lines of inquiry open as you record more evidence"). This matches the existing category totals.
- Stored notes that mention a record the player has not recorded (only possible in hand-edited data) are omitted from display.

## 4. Interface

The Evidence tab has three views in a segmented control with `aria-pressed`. The view and the table persist while the Journal stays mounted.

1. **Workbench.** On the left is the shelf: search, a type filter and one row per recorded record. Each row has a *Place on table* toggle (`aria-pressed`, name includes the title). On the right:
   - **Comparison table.** Up to six cards side by side, each with its description, significance, *Open record* and *Remove*.
   - **Between the records on the table.** Stated relationships and the player's own proposals, labelled apart.
   - **Connect two records.** Shown when exactly two records are on the table. If the text already states the link, it says so and offers nothing. If the player already proposed it, *Edit note* and *Remove*. Otherwise an optional note (240 characters) and *Propose connection*.
   - **Write a hypothesis.** Up to 480 characters. It cites the records on the table; with none, it is kept as speculation.
2. **Lines of inquiry.** One card per open question. The readings are a radio group. A line lists the cited evidence, with a link back to the workbench. *Test this reading* reports the result in a polite live region. A verified card shows the conclusion, then "Where the records say so" (quote, catalogue number, record link), then **Still open**.
3. **Case file.** The original sections A–D and Known clues, with verified deductions added to C (established) and D (unresolved). The original placeholder sections E and F now hold the player's work:
   - E: hypotheses and proposed connections;
   - F: speculation.

   Each item has *Revise*, *Set aside/Reopen*, *Cite table records* and a two-step *Delete*.

### Input and access

- **No dragging.** Everything is a button, radio, select or text field.
- **Keyboard.**
  - Native tab order.
  - Space/Enter on toggles.
  - `J` and the world keys are ignored inside text fields (existing guards).
  - Escape in a draft field with text leaves the field and keeps the draft. The next Escape closes the Journal.
  - Escape in the shelf search clears it first.
- **Touch.** At 760 px and below the workbench stacks. Pin buttons, segmented views and reading rows are at least 40 px tall. Verified at 390 px with no horizontal overflow.
- **Screen readers.**
  - The save status sits under the view switcher.
  - A polite status line announces every outcome.
  - Feedback for each question is announced in that question's card.
- **Reduced motion and forced colours.** There are no animations. Pressed pins and checked readings get a `CanvasText` outline in forced-colours mode.
- **No WebGL dependence.** The board is DOM only and was verified in the 2D renderer.

## 5. Persistence: save v6

### 5.1 Schema

The key is still `tideline_forest_save_v2`. `SAVE_VERSION` becomes **6**. There is one new optional top-level field, omitted when empty:

```ts
investigation?: {
  version: 1
  links: { a: string; b: string; note: string }[]          // a < b, unique pair, note ≤ 240
  hypotheses: { id: number; text: string; cites: string[]; status: 'open' | 'set_aside' }[]
  deductions: DeductionId[]                                 // explicit ids from DEDUCTIONS
}
```

Limits:

- 40 links;
- 24 hypotheses;
- 480 characters per hypothesis;
- 6 citations, each distinct.

`normalizeInvestigation` sorts links, hypotheses and deductions and fixes key order, so equal notes always serialise to identical bytes.

### 5.2 Validation (`readInvestigation`, called from `decode`)

| Input | Result |
|---|---|
| Field present on a v1–v5 envelope | unsupported (no older writer produced it) |
| Not an object; wrong types; `version` < 1 or not an integer; self link; duplicate pair (either order); duplicate hypothesis id or citation; blank or over-long text; over the limits | **invalid** |
| `version` > 1; unknown key at any level; unknown record id, deduction id or status | **unsupported** |

Rejected saves follow the existing recovery gate unchanged. The bytes are never rewritten.

### 5.3 Migration and older clients

- **v1–v5 to v6** uses the existing lock-held migration, `{...raw, version: 6}`. No investigation field is added; it appears only after the first note.
- **A v5 (or v4) reader sees v6** as `version > SAVE_VERSION`, so `unsupported`. It opens read-only recovery and never writes. This was tested with the real v5 and v4 source trees.

### 5.4 Writes

- **Notes are written immediately** by `SaveSession.writeInvestigation(value)`. This patches only the `investigation` field onto the envelope this writer last stored, through the same compare-and-replace `writeSnapshot`. Position, puzzles and every other field stay as stored, which makes it safe from Home and Pause.
- **Regular autosaves** also carry the notes, because `createSavePayload` includes `toSaved(investigation)`.
- **When it returns false**, nothing is written. This happens:
  - without ownership (released writer or old generation);
  - on a fresh slot with no checkpoint yet;
  - when storage refuses the write.

  The change stays in the tab and the board says "Not saved".
- **Editable only when** there is a loaded save or a started expedition. The read-only observer preview has no Journal at all.

## 6. Non-goals and constraints kept

- No XP, level, relic, quest, story-state or ending changes.
- No new missions, rewards or prerequisites. `living_water` and the sealed return are untouched.
- No changes to physics, rendering presets, geography or assets.
- No new dependency and no WebGL requirement.
- The comparison table is not saved. It is a working surface.
