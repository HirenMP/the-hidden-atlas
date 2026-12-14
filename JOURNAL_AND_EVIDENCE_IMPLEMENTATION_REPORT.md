# The Hidden Atlas — Creative Phase 3: Explorer Journal & Evidence Board

Branch: `design/creative-complete` (local only). **Uncommitted and unpushed, awaiting authorization.**

## 1. Branch consolidation

`design/creative-complete` was created from `design/atlas-navigation` (`34f3a14`) and `d6d45f4` (3D enhancement) was merged in. The merge was clean (no conflicts) and produced `4c79251`.

| Checkpoint | Evidence it is retained |
|---|---|
| Branding and Adventure Home (`0504e61`) | Common ancestor of both branches; `HomeScreen`, `AtlasBrand`, and `atlas-tokens.css` are present. The Home → Journal entry was exercised. |
| Atlas Navigation (`34f3a14`) | First parent of the merge. `src/components/atlas/` and the rewritten map, preview and briefing files are present. |
| 3D Visual Enhancement (`d6d45f4`) | Second parent. The four graphics files carry its changes, and the 3D scene still loads (see §7). |

`tsc -b`, `oxlint` and `npm run build` pass on the merged tree and on the final working tree. No branch or stash was deleted. `stash@{0}` (Atlas Phase 2) is still present.

## 2. What was inspected (reuse / refine / extend)

| System | Location | Verdict |
|---|---|---|
| Journal modal | `src/components/quest/QuestJournal.tsx` (same props, three mount points: `App.tsx` Home + Sanctuary, `TopDownForestWorld.tsx`, `ForestWorld3D.tsx`, and the two temples) | **REFINE**: rewritten internally. Props, entry points and the `J` hotkey are unchanged. |
| Codex data | `CODEX_ENTRIES` (52 entries: 33 discovery, 12 inscription, 2 relic, 5 history), `RELIC_MEMORIES`, `STORY_CHAPTERS` in `src/game/story/storyData.ts` | **REUSE**, read-only |
| Story state | `StoryProgressState.unlockedCodexIds / unlockedMemories / chapters / viewedCinematics` | **REUSE**, read-only |
| Quests | `Quest` / `QuestState` from `src/game/quests/` | **REUSE**, read-only |
| Survey chart | `SurveyChartImage` (Silent Meridian) | **REUSE** inside its record |
| Inventory presentation | No separate inventory UI exists. Relics appear only as codex "relic" entries and quest `rewards`. | n/a, nothing invented |
| Player-written notes, hypotheses, pinned evidence | **Do not exist** in the game or save format | **BLOCKED** (Codex), see §6 |

## 3. Explorer Journal

Sections: **Index, Missions (with history), Observations, Inscriptions, Relics, History, Evidence, Chronicle**, plus global **search**.

- **Index:** current directive, contents table with "n of m entered" and a ticked coverage ruler, and "Sites recorded" derived from the location text of entries the player has unlocked. Clicking a site searches for it.
- **Record pages:** catalogue card per unlocked entry. Fields: catalogue id, classification, title, location, expedition stage (chapter), provenance, existing description, existing historical significance, and the unlocked relic-memory clue with its replay button. Optional expedition-stage filter.
- **Missions:** filter (All / In progress / Available / History), list plus dossier, objectives with a ticked ruler and a written Done/Open state, track button, sentinel replay. Rewards and "recovered" notes show **only for completed missions**.
- **Chronicle:** the former "Story" tab. Chapter summaries with the existing cinematic replay buttons; locked chapters show only "Not yet recorded".
- **Search:** across unlocked records and visible missions; each hit opens and focuses the record.
- **Catalogue ids** (`HA-OBS-001`, `HA-INS-002`, ...) are presentation only. They come from an entry's position within its category in `CODEX_ENTRIES`. They are not stored and do not replace any existing id. Reordering `CODEX_ENTRIES` would renumber them.

Visual language follows `VISUAL_DIRECTION.md` §2: cool-cream ledger paper, leather cover, serif body, mono catalogue numbers, restrained rules, no glow, no animation beyond the native dialog.

## 4. Evidence Board (read-only)

Implemented as the **Evidence** section. It lists only records the player has collected.

| Class (master plan §4.4) | Source in game data | Status |
|---|---|---|
| A. Direct observations | Unlocked `discovery` entries | Implemented |
| B. Inscriptions and source claims | Unlocked `inscription` entries | Implemented |
| C. Confirmed relationships | (1) the one relationship that existing canon text states explicitly: *Seli's Crossing Return* confirms *Crossing Allocations* (quoted from the Return entry); (2) relic ↔ relic memory binding already in the data. Each row shows the establishing sentence and shows only when both ends are unlocked. | Implemented, narrow by design |
| D. Unresolved questions | Open objectives of visible, unfinished missions | Implemented |
| Known clues | Unlocked relic-memory clues | Implemented |
| E. Hypotheses | No such data exists | **Shown as none**, with an explanation. Nothing invented |
| F. Speculation | No such data exists | **Shown as none**, with an explanation. Nothing invented |

Every control on the board navigates to the underlying record or mission; there are no drag handles, pins or fake connectors. "Also recorded at <site>" links on record cards are a plain same-location grouping, labelled as such, and are not presented as confirmed relationships.

## 5. Relic and scientific records

Each record shows title, catalogue id, discovery location, existing description, existing significance text, classification, expedition stage, relic-memory clue where unlocked, and established connections. No dimensions, dates, cultural origins or scientific claims were added. The only diagram is the existing in-game survey chart, shown in its own record once recorded. Every card is labelled "Fictional — project canon", and a footer repeats it on the Index; no real-world material is presented.

## 6. Disclosure review and Codex integration notes

**Locked content:** locked codex entries are never rendered, searched or counted by title. Locked missions are not listed or searchable (their lore and rewards are never shown). The survey chart is excluded from totals until recorded, as before. **Counts are still shown**, e.g. "0 of 32", so a player can see how many entries exist. The old Journal listed every locked entry as a placeholder card, so this is no more revealing than before; remove the "of m" if you want a stricter rule.

**Not modified:** save architecture, storage keys, Web Locks, campaign progression, rewards, puzzle simulation, ending logic, discovery ids, or `App.tsx`. The old `.journal-*` rules in `Quest.css` are now unused by the Journal (`QuestTracker` still uses that file); they were left in place to avoid touching shared CSS.

**For Codex (needed for true player-created evidence, deferred):**
1. **Save schema.** Player-authored data needs a new, versioned, optional block inside the existing save, written through the existing v5 save-integrity path. Suggested shape: `journal: { notes: Note[]; links: EvidenceLink[]; hypotheses: Hypothesis[] }`, where `EvidenceLink = { id, fromCodexId, toCodexId, kind: 'supports'|'contradicts'|'relates', createdAt }`, and a `Hypothesis` holds `{ id, text, supportingCodexIds[], status: 'open'|'supported'|'refuted' }`. Any link must reference existing codex or quest ids, never new ids for existing content.
2. **Confirmation by the game.** "Confirmed relationship" should stay author-defined canon: add a `confirms` / `relatesTo` field to `CodexEntry` (or a canon-links table) in `storyData.ts` instead of the single `CANON_LINKS` entry in `journalData.ts`. Chapter 6 entries should add their links there.
3. **REQUIREMENT — stable display identifiers (owner-confirmed).** Catalogue ids (`HA-OBS-001` etc.) are currently derived from array position in `CODEX_ENTRIES` (`ORDINALS` in `journalData.ts`), so inserting or reordering entries (e.g. Chapter 6 content) renumbers existing records. Display identifiers must eventually be stable: add an explicit, never-reused `catalogueNo` to each `CodexEntry`, assign it once, and have `journalData.ts` read it instead of computing the ordinal. Until then, append new entries to the END of `CODEX_ENTRIES` and do not reorder. Discovery counts ("n of m") are deliberately retained for now (owner decision).
4. **Hypothesis/speculation classes** appear only when step 1 exists, plus a rule for who decides "speculation" (suggest: a hypothesis whose supporting entries are only claims).
5. **Chapter 6 content** will appear automatically as new `CODEX_ENTRIES` (`discovery`/`inscription`/`relic`/`history`); a new `STORY_CHAPTERS` id needs no change here. A new category would need a tab and a `KIND_BY_CATEGORY` entry.
6. **Persistence of UI state** (last tab, mission selection) is intentionally not stored.

## 6a. Known limitations

- The Evidence view has one canon relationship because that is all the current text states. It will look sparse until more links are authored.
- Observation records are not tied to map coordinates; the existing data has place names only.
- Emoji `symbol` glyphs from the data are shown greyscale; replacing them with drawn marks is a future art task.

## 7. Validation

Real-save checks use the actual app with an untouched initial save. Fixture checks use a temporary harness (deleted, not committed) that mounts the real `QuestJournal` with story and quest state built from the real data modules; it is **not** a real campaign save.

| Check | Mode | Result |
|---|---|---|
| `tsc -b`, `oxlint`, `npm run build` | real | PASS |
| Opens with `J` in gameplay (2D world) and closes with Escape | real save | PASS |
| Opens from Home (Sanctum → Journal) and Close returns to Home | real save | PASS |
| Opens over the 3D scene (Low preset) with `J`, closes with Escape, canvas intact, no page errors (software-rendered) | real save | PASS |
| Initial-save index and mission pages render with real data | real save | PASS (screenshots) |
| Empty/initial state: hints shown, no locked titles in inscriptions, relics or missions | real data, initial state | PASS |
| Rich state (60 entries, 2 memories, completed + active mission) renders all sections | fixture | PASS |
| Search, open-record focus, evidence → record jump | fixture | PASS |
| Established relationship quotes the stated sentence; hypotheses/speculation stated as none | fixture | PASS |
| Tab keyboard model (arrows, Home/End), visible 3px focus, typing `j` in search does not close, Escape clears search then closes | fixture + real | PASS |
| No horizontal overflow at 320, 390 and 820px on Index / Missions / Observations / Evidence | fixture | PASS |
| Mobile missions use a single pane with a "← All missions" control | fixture | PASS |
| `prefers-reduced-motion`: no dialog animation | fixture | PASS |

Bug found and fixed during validation: opening with `J` typed the letter into the auto-focused search field, so the next Escape only cleared it. Initial focus now goes to the notebook container.

Not done: lengthy campaign regressions, Ultra/Cinematic presets, screen-reader testing, real-device touch testing.

## 8. Files

- New: `src/components/journal/{journalData.ts, RecordCard.tsx, MissionsPage.tsx, EvidenceBoard.tsx, journal.css}`, `JOURNAL_AND_EVIDENCE_IMPLEMENTATION_REPORT.md`, `qa-artifacts/journal-and-evidence/` (22 PNGs, 2.7 MB).
- Modified: `src/components/quest/QuestJournal.tsx` (rewritten), `UI_DESIGN_SYSTEM.md` (§15).
- Screenshot names: `fixture-*` = fixture state; `real-*` = untouched initial save.
