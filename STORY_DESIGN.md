# TIDELINE — THE LOST CIVILIZATION
**Tagline:** *Every river remembers.*  
**Narrative Architecture & Story Design Document (Phase 5)**

---

## 1. Premise & Core Mystery

Millennia ago, the **Aqualiths** built a network of subterranean temples, aqueducts, and pressure cisterns beneath an ancient primeval forest. Instead of clearing the wilderness, they harmonized their stonework with living water—routing mountain meltwater through carved underground channels to sustain both their sanctuaries and the colossal forest canopy.

During an era remembered only in fragments as **The Great Silence**, the Aqualiths vanished without signs of warfare or siege, sealing their deepest sanctuary from within. Centuries later, an explorer carrying a resonant **Aquifer Crystal** enters the Verdant Woods to trace the dormant water network and uncover what happened.

> **Chapter 1 Narrative Restraint:** Only the Prologue and Chapter 1 are fully revealed in Phase 5. The deeper cause of the Great Silence and the sealed sanctuary remain deliberately mysterious.

---

## 2. Chapter Structure

| Chapter | Title | Subtitle | Phase 5 Status |
|---|---|---|---|
| **Prologue** | Into the Unknown | The Aquifer Crystal Awakens | **Implemented** |
| **Chapter 1** | The Awakening of the Sluice | The Sunken Water Gate | **Implemented** |
| **Chapter 2** | Whispers Across the Chasm | The Whispering Aqueduct | Prepared (Locked → Available after Ch. 1) |
| **Chapter 3** | Heart of the Primeval Cistern | The Silent Reservoir | Prepared (Locked) |
| **Chapter 4** | Beyond the Forbidden Forest | Uncharted Tributaries | Prepared (Locked) |
| **Chapter 5** | The Last Sanctuary | The Sealed Core | Prepared (Locked) |
| **Final Chapter** | The Return of the Tide | Convergence of the Basin | Prepared (Locked) |

---

## 3. Story Progression Engine (`src/game/story/`)

- **`storyTypes.ts`:** Strongly typed `ChapterId`, `ChapterState` (`locked | available | started | in_progress | completed`), `StoryEventId`, `CodexCategory`, `RelicMemory`, `ContextualDialogue`, and `StoryProgressState`.
- **`storyManager.ts`:** Idempotent reducer (`triggerStoryEvent`) ensuring one-time events (`intro_cinematic_completed`, `first_crystal_activation`, `ancient_site_discovered`, `archaeological_inscription_read`, `temple_entered`, `hydraulic_mechanism_activated`, `water_puzzle_solved`, `gate_opened`, `relic_collected`, `returned_to_forest`) never duplicate rewards or re-trigger automatically.
- **`storyPersistence.ts` & `saveManager.ts`:** Preserves `SAVE_KEY = 'tideline_forest_save_v2'`, upgrades schema cleanly to `SAVE_VERSION = 3`, and reconciles legacy Phase 4 (`version: 2`) saves via `reconcileStoryWithPhase4Progress()` so completed Phase 4 expeditions hydrate Chapter 1 as `completed` without forcing intro replay.

---

## 4. Archaeological Codex & Relic Memories

Extended `QuestJournal.tsx` into the **Explorer's Ancient Journal** with 6 top-level sections:
1. **Quests** (all existing filters & mission tracking preserved)
2. **Story** (7-chapter progression + Replay Cinematic controls)
3. **Discoveries** (Aquifer Crystal, Sunken Water Gate, Twin Sluice Channels)
4. **Inscriptions** (Vestibule *Chronicles of the High Tide Sluice*, Colonnade *Seal of Hydrostatic Equilibrium*, Sanctum *Sanctuary of the Verdant Sluice*)
5. **Relics** (*Verdant Sluice Talisman* + **Echo of the First Current** Relic Memory + Replay button)
6. **Civilization History** (*Founding of the Aqualiths*, *Importance of Living Water*, *The Great Silence*)

Undiscovered entries remain masked (`Unknown Record — Uncharted Aqualith Entry`) until unlocked through exploration.
