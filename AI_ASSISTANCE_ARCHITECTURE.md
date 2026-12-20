# AI assistance architecture: the field notes

Premium programme Phase 12. Branch `design/premium-experience`.

## 1. What ships

**No AI model ships in this build.** The Journal gains a **Field notes** tab: an offline helper that runs
on fixed rules. It answers a small set of questions from data the player can already see in their own
Journal:

| Question | Answer drawn from |
|---|---|
| What is my current objective? | The active mission and its first unfinished step, as already shown in the HUD directive |
| What have I recorded lately? | `latestRecorded()`: the newest recorded entries, cited and inspectable |
| Which questions are still open? | `availableDeductions()` minus the deductions already verified: question text only |
| Which records should I reread? | The records the first open line of inquiry *requires*, all of them already recorded |
| A recorded entry by title or `HA-` catalogue number | That entry's location, first sentence, first open question and its "not recorded" statement |
| How do these field notes work? | The disclosure below |

The panel always says what is answering: the eyebrow reads **"Offline field notes · rules, not AI"** and the
disclosure reads: *"These are offline field notes: answers are put together by fixed rules from your own
Journal, on this device. No AI model and no network are involved, and your save never leaves the
browser."* No text calls these answers AI, live or otherwise.

## 2. Files

| File | Role |
|---|---|
| `src/game/assistant/fieldAssistant.ts` | Provider interface, the offline provider, intent matching. Pure; no React, no storage |
| `src/components/journal/FieldNotesPanel.tsx` | Notebook-style panel: suggested questions, a text field, an answer log, cited entries |
| `src/components/quest/QuestJournal.tsx` | Adds the `Field notes` tab; passes story, quests, active mission and investigation state |
| `src/components/journal/journal.css` | `.fn-*` styles on the Journal tokens |
| `test-field-assistant.mjs` | Node suite: 6 checks across five campaign states |
| `test-field-notes-browser.mjs` | Browser suite: 3 scenarios (disclosure, answers kept across an inspection and cleared on close, save integrity; spoiler safety; 390 px and reduced motion) |

## 3. Guarantees and how they are checked

| Guarantee | Mechanism | Check |
|---|---|---|
| **Read-only** | The provider receives `AssistantContext` (story, quests, active mission id, verified deduction ids) and returns a new answer object. It has no setter, storage handle or dispatcher. | Node §1: 131 questions × 5 states (fresh, Chapter 5 partial, completed, an active mission, every line verified) against a deep-frozen context; browser §1: the stored save is byte-identical after asking |
| **Deterministic** | No randomness, time or network. Matching is ordered keyword rules | Node §2 |
| **Spoiler-safe** | Records come only from `getRecordedRecords()`. A title or catalogue lookup searches recorded entries only. A locked catalogue number gets a fixed refusal that names nothing | Node §3: 25,021 locked-record checks; browser §2: 37 locked records in a partial campaign never named |
| **Never solves** | Lines of inquiry show their `question` only. The supported reading, conclusion and basis are never read by the provider. The nudge names the records a line *requires*, the same records the Inspector already links to that line; it never says which reading they support | Node §4: no supported reading or conclusion text in any answer |
| **Honest** | `mode: 'offline-rules'`, `source: 'offline-rules'` on every answer; disclosure shown permanently | Node §5; browser §1 |
| **Private** | Questions are matched in memory, capped at 200 characters, never stored. The log holds at most 6 exchanges and is dropped when the Journal closes | Browser §1: no request leaves the origin apart from the page's existing web-font stylesheet |
| **No progression effect** | Nothing awards XP, relics, records or deductions; quests and saves are untouched | Read-only checks above; full regression (premium Phase 18) |

## 4. Provider interface

```ts
interface AssistantProvider {
  id: string
  mode: 'offline-rules' | 'language-model'
  label: string        // shown in the panel
  disclosure: string   // shown in the panel, always
  ask(question: string, context: AssistantContext): AssistantAnswer
}
```

The panel depends only on this interface. Only `createOfflineProvider()` exists.

## 5. Conditions for any future model-backed provider (not built)

`'language-model'` is a reserved value. Nothing in this build calls a model, holds a key or contacts an AI
service. A model-backed provider would need an owner decision first, and would have to meet all of the
following:

1. **No keys in the client.** The provider calls a server the project controls; the server holds any key.
   The frontend never contains a credential.
2. **Explicit opt-in.** It is off by default, enabled per device, and its label and disclosure change to say
   a language model answers and where the request goes.
3. **Minimal payload.** It sends the question and the grounding excerpts the offline provider would cite,
   and only those. It never sends the save, the investigation notes, the player's hypotheses or anything
   personal.
4. **Same grounding and spoiler rules.** Its candidate answer is checked against the same recorded-only
   set. It falls back to the offline answer when the model cites anything outside that set, or when the
   service is unreachable.
5. **Same tests.** `test-field-assistant.mjs` sections 3–5 run against it with a recorded or stubbed
   transport. It must never become a required dependency: the game stays fully playable offline.

## 6. Independent review

Review G (premium Phase 13) ran an adversarial probe of 927,360 questions over every recording-progress
prefix, leave-one-out and single-record state, both quest sets, every active-mission id and three sets of
verified deductions. It found no cited unrecorded record, no locked catalogue number, description, reading,
conclusion or follow-up, no inquiry shown before it opened, and no claim to be AI. Its low findings (test
gaps, keyword misroutes for "are you a bot" and "open the gate") are fixed and covered by the Node suite.
It also noted that an active-mission id for a locked mission would be named. That matches the HUD tracker,
and the game refuses to set a locked mission active, so this is not a new exposure.

## 7. Limits

* The matching is keyword-based. A question it cannot place gets a fixed "did not match" reply and the
  suggested questions. It does not paraphrase or summarise beyond the first sentence of a recorded entry.
* The objective answer uses the same active-mission choice as the HUD (`getActiveQuest`). When no mission is
  active it points to the Map and the Missions section.
* The panel is English-only, like the rest of the game text.
* The Field notes tab ships in the Journal's chunk (about 15 KB of source). Lazy-loading it is a possible
  later optimisation; everything it imports is already loaded by the Journal.
