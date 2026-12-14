---
audience: Codex, developers, designers, writers, artists, testers,
  collaborators
last_updated: 14 December 2026
status: Project vision approved; implementation roadmap subject to
  repository audit
title: The Hidden Atlas --- Master Project Plan & Collaboration Brief
version: 1.0
---

# The Hidden Atlas --- Master Project Plan & Collaboration Brief

> **Naming update (14 December 2026):** the project, formerly known as
> TIDELINE, is now **The Hidden Atlas**. See §1.1 and `DECISION_LOG.md`
> (D-001). Remaining mentions of TIDELINE in this document are historical
> or refer to internal identifiers that deliberately keep the old name.

**Purpose of this document:** This is the durable, shared source of
truth for The Hidden Atlas project (formerly TIDELINE). It explains what we are building, why we
are building it, what the experience should feel like, how its systems
should work, how the existing codebase should evolve, and how Codex and
human collaborators must work together.

This document is intended to be: - supplied to Codex at the beginning of
a task and kept in project context; - shared with every current and
future collaborator; - used to evaluate design, engineering, narrative,
art, and product decisions; - updated as decisions are approved and
features are implemented and tested.

**Important:** This is a project plan, not evidence that every described
feature exists. The existing repository must be audited. Do not claim a
feature is implemented or tested merely because it appears in this
document.

------------------------------------------------------------------------

# 1. Project identity

## 1.1 Name

**APPROVED (14 December 2026): The Hidden Atlas.** The project was
previously titled **TIDELINE**, a working title chosen when the concept
centred on water systems. The approved direction is broader, so the name
changed. Earlier candidates (*Echoes of Earth*, *AEON: The Lost Worlds*,
*The Hidden Archive*, *Origins: Beyond the Unknown*) were not selected.

Rules for the rename (see `DECISION_LOG.md`, D-001):

-   Use **The Hidden Atlas** for every user-facing product label,
    browser title, header, favicon and current document.
-   **Do not rename internal identifiers.** Save keys (for example
    `tideline_forest_save_v2`), storage namespaces, Web Lock names,
    mission identifiers, the npm package name and similar persisted or
    internal values keep their existing names so existing saves keep
    working. Renaming them requires its own migration decision.
-   Historical reports (phase QA results, handoff notes, the
    `TIDELINE_COMPLETE_*` design documents) keep the TIDELINE name as a
    record of their time and are not rewritten.

## 1.2 High-level concept

TIDELINE is an illustrated, atmospheric adventure, exploration, puzzle,
and mystery game. The player follows fragments of an ancient discovery
across the Earth, travelling through distinct regions and investigating
forgotten places, unusual natural phenomena, historical mysteries,
ancient engineering, scientific principles, and cultural stories.

The player gradually discovers that seemingly unrelated places preserve
fragments of a much larger story. The player observes environments,
gathers evidence, forms hypotheses, experiments with mechanisms and
natural systems, solves puzzles, restores or activates forgotten
structures, and uncovers new parts of the mystery.

The game should feel like **a beautifully illustrated adventure book
brought to life**: full of wonder, discovery, atmosphere, and meaningful
interaction. It should be relaxing without being dull, intellectually
satisfying without being unfair, and suspenseful without relying on
constant horror.

## 1.3 The approved strategic change

The original concept focused heavily on restoring ancient water systems.
That mechanic remains valuable, and existing water-based puzzles should
be preserved where useful. However, the collaborators approved a much
broader global adventure direction.

**The game must not become only a water puzzle game.** Water is one
natural system and one family of puzzle mechanics among many. The world
and its mysteries can involve Earth, water, air, fire, life, light,
sound, energy, materials, technology, mathematics, and human knowledge.

The new direction expands the original concept; it does not
automatically invalidate all existing work. Preserve and evolve useful
code, art, environments, missions, puzzles, and progression systems
after auditing them.

## 1.4 Product goals

1.  Create a memorable world that players want to explore.
2.  Make curiosity and observation central to progression.
3.  Turn science, engineering, history, archaeology, mathematics, and
    cultural knowledge into interactive experiences.
4.  Deliver puzzles that are understandable, fair, varied, and
    satisfying.
5.  Build a coherent long-form mystery that connects locations without
    making every real-world mystery a proven supernatural event.
6.  Make the solo adventure complete and enjoyable.
7.  Design the architecture so cooperative multiplayer can be added
    later without making it a launch dependency.
8.  Deliver a polished, accessible, responsive experience, beginning
    with a manageable web release.
9.  Keep early development low-cost by using the existing stack and
    free/open-source tools where practical.
10. Maintain a codebase that future collaborators can understand and
    continue.

## 1.5 What success looks like

A successful first release should let a player: - begin an expedition
and understand the premise; - explore a visually distinctive location; -
inspect meaningful environmental clues; - complete a variety of
well-designed puzzles; - use discoveries in later parts of the
mission; - collect evidence and optional lore; - see a location change
in response to their actions; - save progress and return without losing
it; - understand what to do next without being over-directed; -
experience a satisfying chapter-level mystery reveal.

A large global map with many empty or shallow locations is not success.
A smaller number of polished, interconnected experiences is preferable.

------------------------------------------------------------------------

# 2. Creative vision and experience principles

## 2.1 Desired feeling

The emotional palette is: - wonder and curiosity; - mystery and quiet
suspense; - exploration and discovery; - ancient scale and human
traces; - scientific excitement; - occasional danger or uncertainty; -
calm moments between discoveries; - satisfaction from understanding how
something works.

Use tension deliberately. Not every location should be frightening.
Avoid turning the entire game into a horror experience.

## 2.2 Visual direction

The intended visual language combines: - richly illustrated
environments; - atmospheric 3D spaces and exploration; - illustrated 2D
interface elements; - ancient architecture and ruins; - organic forms
and natural textures; - expressive lighting, shadows, fog, weather, and
environmental effects; - distinctive regional palettes and
silhouettes; - meaningful environmental storytelling.

Avoid: - childish cartoon aesthetics; - generic mobile-game
presentation; - overly glossy or generic fantasy assets; -
hyper-realistic graphics that make production prohibitively expensive; -
excessive UI overlays; - visual effects that obscure puzzle
readability; - using colour as the only way to communicate game state.

The visual quality should come from art direction, composition,
lighting, material choices, animation, and environmental detail---not
simply from adding expensive effects.

## 2.3 Sound and music

Sound should reinforce place, discovery, and puzzle feedback: -
region-specific ambient soundscapes; - wind, water, wildlife, machinery,
caves, weather, and environmental acoustics; - restrained musical
themes; - distinct but non-intrusive interaction sounds; - clear
feedback for puzzle states and discoveries.

Music and sound effects must have independent controls. Avoid sudden
loud sounds as the default. Provide sensible audio defaults and respect
mute settings.

## 2.4 Story delivery

Storytelling should be layered and optional: - environmental clues; -
inscriptions and markings; - relics and artefacts; - maps and
diagrams; - short illustrated sequences; - field notes and journal
entries; - evidence-board connections; - occasional character encounters
or recorded accounts.

Players who want to focus on puzzles should not be forced to read long
passages. Players who love lore should have meaningful optional depth.

------------------------------------------------------------------------

# 3. World, geography, and scope

## 3.1 Global structure

The long-term world plan includes all seven continents: 1. Asia 2.
Africa 3. Europe 4. North America 5. South America 6. Antarctica 7.
Australia and Oceania

The game should feature multiple distinct regions and cultural contexts
over time. Do not treat a continent as one culture or one visual theme.

The world should be built incrementally. The first playable release does
not need to contain every continent. A focused first expedition with
strong quality is better than a rushed global checklist.

## 3.2 Navigation hierarchy

The planned navigation hierarchy is:

**Global Adventure Map → Continent → Region → Location → Mission →
Discovery**

The map is the long-term navigation hub. It should communicate: - where
the player can go; - what has been discovered; - which locations are
available or locked; - what clues or leads point toward new
destinations; - how regions relate geographically; - where the player
left off.

Use a readable illustrated map with paths, coastlines, terrain,
landmarks, ruins, and discovery markers. Support touch dragging and zoom
where appropriate. Map navigation should not become a confusing
substitute for exploration.

## 3.3 Candidate locations and mysteries

The following are possible research and world-design inspirations, not a
fixed launch checklist and not proof of extraordinary claims:

-   Bermuda Triangle;
-   Devil's Sea;
-   Atlantis;
-   El Dorado;
-   Nazca Lines;
-   Stonehenge;
-   Great Zimbabwe;
-   Angkor;
-   Egyptian and Nubian historical sites;
-   Hampi and Vijayanagara;
-   stepwells and ancient water systems;
-   Japanese historical and cultural traditions;
-   Persian qanats;
-   caves, underground structures, ancient mines, and engineered
    landscapes;
-   unusual geological, atmospheric, oceanic, and ecological phenomena.

Select locations because they support a compelling and respectful
playable experience---not merely because they are famous or sensational.

## 3.4 Fiction and reality

The overarching hidden archive, network, or ancient connection may be
fictional. Real places, people, histories, scientific principles, and
living traditions must be represented responsibly.

The narrative must distinguish: - documented history; - living sacred
tradition and oral heritage; - ancient literary accounts; - disputed
archaeological interpretations; - unverified modern claims; - explicitly
fictional game inventions.

Examples of important distinctions: - Atlantis is an ancient literary
account, not an archaeologically confirmed lost civilization. - The
Bermuda Triangle is a popular modern mystery; supernatural explanations
are not established evidence. - A myth or oral tradition should not be
rewritten as a factual archaeological report. - A fictional mechanism
inspired by an ancient engineering principle must not be presented as an
authentic artefact.

Do not conflate cultures, invent traditions and attribute them to real
communities, portray deities or sacred figures as generic monsters,
exploit restricted knowledge, or sensationalize real tragedies. For
sensitive subjects, use specialist or community consultation where
feasible.

## 3.5 Regional identity

Each region should have its own: - geography and natural systems; -
architecture and material language; - climate and atmosphere; - flora
and fauna; - soundscape; - historical and cultural context; - puzzle
families that make sense in that environment; - narrative questions and
evidence; - visual motifs and colour palette.

Avoid reskinning the same level repeatedly.

------------------------------------------------------------------------

# 4. Narrative architecture

## 4.1 Central mystery

The long-form story should raise questions such as: - Who created the
ancient network or archive? - Why do distant places preserve related
fragments? - Why were certain systems hidden, sealed, abandoned, or
forgotten? - Who maintained these systems? - What happened to the people
connected to them? - Why do records from different places contradict one
another? - Is the network dormant, damaged, active, or responding to the
player? - What does the player activate by connecting the discoveries?

These are narrative questions, not answers that must be fixed
immediately. Develop a coherent story bible before committing to major
reveals.

## 4.2 Narrative structure

Use a layered structure: - **Local mystery:** a location-specific
question that motivates exploration. - **Regional mystery:** how several
locations or clues relate. - **Global mystery:** the pattern connecting
distant regions. - **Personal discovery:** what the explorer learns
about their own role, choices, or inherited clues.

Each expedition should provide a satisfying local resolution while
opening a meaningful question about the larger mystery.

## 4.3 Suspense techniques

Possible techniques include: - an inscription that appears changed after
a mechanism activates; - a signal heard in a place that should be
unpowered; - a distant silhouette that disappears when approached; -
records that describe the same event differently; - a machine that
reacts to an object the player has just found; - a route that appears on
an old map only after a discovery; - traces suggesting someone recently
used a supposedly abandoned structure.

Use restraint. Do not rely on arbitrary jump scares or unexplained
supernatural events as the only source of suspense.

## 4.4 Evidence and theory

The player should be able to distinguish: - what they directly
observed; - what a source or inscription claims; - what is supported by
multiple clues; - what remains a hypothesis; - what is speculation or a
misleading interpretation.

The Evidence Board should allow players to connect relics, inscriptions,
maps, scientific observations, historical records, and accounts. Avoid
forcing one simplistic interpretation when ambiguity is intentional.

------------------------------------------------------------------------

# 5. Gameplay pillars and core loop

## 5.1 Gameplay pillars

1.  **Exploration:** move through spaces, find routes, inspect objects,
    and notice environmental details.
2.  **Observation:** identify patterns, anomalies, mechanisms,
    materials, and clues.
3.  **Experimentation:** form a hypothesis, manipulate variables, and
    test a mechanism or natural system.
4.  **Puzzle solving:** apply logic, spatial reasoning, scientific
    understanding, deduction, and creativity.
5.  **Discovery:** reveal history, unlock paths, recover relics, and
    understand connections.
6.  **Environmental change:** show the world responding to player
    actions.
7.  **Mystery:** connect local discoveries to the larger narrative.

## 5.2 Core gameplay loop

**Mystery → Observation → Hypothesis → Experiment → Discovery →
Application → New Mystery**

A typical mission: 1. Arrive at a location with a clear reason to
investigate. 2. Explore and identify points of interest. 3. Gather clues
and inspect the environment. 4. Understand the mission objective. 5.
Solve one or more connected puzzles. 6. Use discoveries to access a new
area or mechanism. 7. Trigger a meaningful environmental transformation
or reveal. 8. Collect the resulting evidence and optional lore. 9.
Update the Journal and map. 10. Leave the player with a clear next lead.

## 5.3 Gameplay constraints

-   No compulsory countdown timers.
-   No punishment for experimenting.
-   Undo where the mechanic allows it.
-   Contextual hints with graduated assistance.
-   Pause without losing progress.
-   Clear objectives and readable feedback.
-   Save progress safely.
-   Avoid unnecessary currencies, grind, or repetitive chores.
-   Do not add complexity merely to make a puzzle look difficult.
-   Every mechanic should be introduced, demonstrated, and then
    developed fairly.

------------------------------------------------------------------------

# 6. Puzzle and interaction systems

## 6.1 Modular puzzle families

The puzzle engine should support multiple mechanic families. These are
design categories, not a requirement that every puzzle contain science.

### Natural systems

-   **Water and fluid systems:** flow paths, pressure, tides, buoyancy,
    groundwater, hydraulic gates, currents.
-   **Earth and geology:** rock properties, erosion, strata, tectonic
    patterns, caves, fossils, minerals, soil.
-   **Air and atmosphere:** wind direction, pressure, weather, gases,
    sound transmission, aerodynamics.
-   **Fire, heat, and energy:** combustion concepts, heat transfer,
    thermal expansion, solar or geothermal energy, electricity, energy
    conversion.
-   **Life and ecology:** plant growth, ecosystems, photosynthesis,
    fungi, decomposition, pollination, biodiversity, animal adaptations.
-   **Light and optics:** reflection, refraction, shadows, lenses,
    prisms, light paths.
-   **Sound and vibration:** resonance, frequency, vibration, acoustics,
    echoes, material response.

### Materials and chemistry

-   acids and bases where safe and age-appropriate;
-   oxidation and corrosion;
-   solubility and crystallization;
-   mixtures and separation;
-   material properties and reactions;
-   heat and phase changes.

Use safe, abstracted representations. Do not instruct players to handle
real hazardous substances.

### Mathematics, computation, and engineering

-   geometry, symmetry, spatial reasoning;
-   number and pattern systems;
-   logic gates and circuits;
-   binary representation;
-   algorithms and sequencing;
-   encryption and code-breaking;
-   graph traversal and pathfinding;
-   mechanical linkages, gears, pulleys, levers;
-   robotics, automation, and control systems.

### Observation and deduction

-   compare visual evidence;
-   identify anomalies;
-   reconstruct sequences;
-   align maps or records;
-   distinguish reliable from unreliable claims;
-   connect clues across locations;
-   infer how a mechanism was used.

## 6.2 Puzzle quality rules

Every puzzle must have: - a clear player-facing objective; -
understandable inputs and controls; - readable states and feedback; - a
fair solution path; - a way to recover from experimentation; - a hint
path that helps without immediately spoiling; - a reason to exist in
that location; - a satisfying completion response.

Test puzzles with people who did not design them. If players cannot tell
what is interactive, what the goal is, or why an action failed, improve
the communication before increasing difficulty.

## 6.3 Existing water puzzle mechanics

Retain useful water-system mechanics such as: - rotating tiles to
connect channels; - routing water from source to destination; -
activating gates and mechanisms; - partial-flow and incorrect-connection
feedback; - explicit simulation when the player chooses to release the
water; - undo, hints, restart, pause, and save.

Do not turn every new puzzle into a variation of a pipe-connection
puzzle. Treat this as one reusable module in a broader puzzle framework.

## 6.4 Puzzle feedback

Show distinct states for: - disconnected or invalid connections; -
partial success; - valid configuration awaiting simulation; - active
experiment; - successful completion; - mechanism failure or unexpected
result.

Use shape, icon, motion, sound, and text---not colour alone.

------------------------------------------------------------------------

# 7. Exploration, progression, and rewards

## 7.1 Exploration

Exploration should support: - movement through compact, authored
spaces; - optional paths and hidden areas; - inspection of objects and
mechanisms; - environmental clues; - collectibles and relics; -
transitions between connected spaces; - character animation and readable
interaction prompts.

Avoid building a huge empty open world. Dense, authored spaces are more
feasible and more rewarding.

## 7.2 Progression

Progression should be driven primarily by discoveries and knowledge: -
complete a mission; - recover a relic or record; - understand a new
mechanic; - reveal a route or location; - unlock a new expedition; - add
evidence to the Journal; - see the world respond.

Completed locations should remain replayable where practical. Leaving a
mission must not silently reset puzzle or mission progress.

## 7.3 Rewards

The main reward is environmental transformation and new understanding: -
water systems flow; - plants bloom; - lights activate; - machinery
moves; - hidden rooms open; - weather or atmosphere changes; - relics
are revealed; - journal entries unlock; - new locations become visible.

Cosmetic rewards may be included, but avoid grind-based reward systems.

## 7.4 Explorer customization

Customization is optional and should be quick: - explorer name; -
appearance; - outfit; - backpack; - headwear.

Appearance must not affect gameplay or create pay-to-win differences.
Build only what the first release needs.

------------------------------------------------------------------------

# 8. Main screens and user experience

The following is the planned screen set. The audit must establish which
screens already exist and what state they are in.

## 8.1 Adventure Home

-   The Hidden Atlas branding and atmospheric illustration;
-   Continue Adventure;
-   New Expedition;
-   Journal;
-   Explorer Profile;
-   Settings.

The home screen should feel like entering an adventure, not opening an
administrative dashboard.

## 8.2 Global Adventure Map

-   illustrated global or regional map;
-   discoverable landmarks and paths;
-   locked and unlocked locations;
-   clue and discovery markers;
-   progress indicators;
-   drag and zoom;
-   clear location previews;
-   return-to-current-mission affordance.

The map is the central navigation hub.

## 8.3 Explorer customization

-   name and appearance choices;
-   outfit, backpack, headwear;
-   inclusive options;
-   optional and quick flow.

## 8.4 Location preview and mission briefing

-   location illustration;
-   short narrative hook;
-   mission objective;
-   optional context;
-   estimated complexity or difficulty label if useful;
-   Start Mission;
-   no time limit.

## 8.5 Exploration gameplay

-   readable 3D environment;
-   clear movement controls;
-   contextual interactions;
-   inspectable points of interest;
-   minimal HUD;
-   accessible pause and Journal access.

## 8.6 Puzzle gameplay

-   large, readable puzzle area;
-   source/destination or equivalent objective indicators;
-   clear controls;
-   Undo, Hint, Restart, Pause;
-   explicit action to run or release an experiment where appropriate;
-   state feedback;
-   touch and keyboard support.

## 8.7 Investigation and Evidence Board

-   collected evidence;
-   source and reliability context;
-   player-created or guided connections;
-   confirmed observations versus theories;
-   links back to relevant locations.

## 8.8 Discovery and rewards

-   clear success feedback;
-   environmental transformation;
-   relic or evidence reveal;
-   journal update;
-   new location or lead;
-   concise transition back to exploration or map.

## 8.9 Explorer Journal

The Journal should feel like a real field notebook: - sketches and
maps; - collected notes; - relic descriptions; - scientific
observations; - mission history; - clues and theories; - location index.

Keep story content optional and searchable or browsable as the
collection grows.

## 8.10 Pause, settings, and profile

-   Resume;
-   restart or return to map with clear save implications;
-   music and sound controls;
-   graphics settings where useful;
-   reduced motion;
-   high contrast;
-   control preferences;
-   save/progress feedback;
-   explorer profile.

Do not silently discard progress when leaving a mission.

## 8.11 Multiplayer lobby --- future

-   private room or invite code;
-   avatar presence;
-   clear host/session state;
-   ready state and return-to-solo behavior.

Do not build this before the solo loop is stable.

------------------------------------------------------------------------

# 9. Multiplayer strategy

## 9.1 Product decision

The desired long-term experience includes playing with friends using
individual avatars. However, **build solo-first**. The main story must
be fully playable alone. Multiplayer is a later capability, not a
blocker for the first playable release.

## 9.2 Future co-op design

Initial target: - begin with two players; - architecture should not
unnecessarily prevent four-player sessions later; - private room code or
invitation; - shared exploration; - see other players' avatars; -
inspect clues together; - operate shared mechanisms; - shared
discoveries and progression rules; - pings or gestures; - puzzles that
sometimes require communication or complementary information.

Asymmetric clue puzzles may be valuable, but must remain accessible and
not require voice chat.

## 9.3 Technical direction

Potential technologies to evaluate later include Node.js/TypeScript with
WebSockets and a framework such as Colyseus. This is a future
investigation, not an approved dependency or immediate implementation
requirement.

Before multiplayer implementation, define: - authority model; - session
lifecycle; - player identity and guest access; - synchronization
boundaries; - persistence and conflict resolution; - reconnect
behavior; - griefing and abuse controls; - hosting and operating cost; -
data privacy and security.

Voice chat is not part of the initial scope.

------------------------------------------------------------------------

# 10. Accessibility, responsiveness, and performance

## 10.1 Accessibility requirements

-   reduced-motion support;
-   high-contrast UI option;
-   readable font sizes;
-   touch targets generally at least 44--48 CSS pixels;
-   distinct symbols and shapes beyond colour;
-   keyboard support on desktop;
-   optional tutorials;
-   contextual hints;
-   no compulsory timed gameplay;
-   pause without losing progress;
-   independent music and sound controls;
-   avoid rapid flashing and unnecessarily intense visual effects.

Accessibility should be considered during design, not added only at the
end.

## 10.2 Responsive experience

Target: - **Small phones:** compact single-column UI, carefully sized
controls, minimal overlays. - **Large phones:** immersive full-width
experience. - **Tablets:** expanded map and puzzle board, more room for
journal/evidence panels. - **Desktop:** landscape-oriented layout with
expanded world view and keyboard/mouse controls.

Do not simply stretch the mobile UI. Reconsider composition and
interaction for each form factor.

## 10.3 Performance goals

Provisional targets to validate on representative devices: - aim for 60
FPS on capable devices; - provide a stable lower-quality path around 30
FPS on lower-end devices; - responsive input and touch feedback; -
compressed and appropriately sized assets; - adaptive quality
settings; - controlled draw calls, shadows, post-processing, and
physics; - stable memory use and no progressive degradation during a
session; - reliable save behavior.

The repository contains historical performance and QA documents. Treat
them as prior reports, not fresh measurements. Re-run relevant tests
before making current performance claims.

------------------------------------------------------------------------

# 11. Technical direction and current repository

## 11.1 Existing stack known from prior repository inspection

The existing project has been inspected previously and was reported to
use: - React and TypeScript; - Vite; - Three.js; - React Three Fiber; -
Drei; - Rapier physics; - React Three Postprocessing / Postprocessing.

Previously inspected package versions included React 19, Three.js 0.187,
React Three Fiber 9, Drei 10, Rapier 2, Vite 8, and TypeScript 7. These
versions are a historical snapshot; **Codex must inspect the current
package files and lockfile before relying on them.**

Do not replace the stack merely because another framework is
fashionable. Recommend changes only when the audit identifies a concrete
limitation and the benefit outweighs migration cost.

## 11.2 Existing systems known from prior repository inspection

The repository has previously been reported to contain: - a substantial
`App.tsx` and `App.css`; - `assets`, `components`, `data`, `game`, and
`types` directories; - a 3D world and explorer character; - home and map
screens; - Chapter 1 and Chapter 2 mission content; - puzzle systems; -
Journal/codex functionality; - save and progression systems; - extensive
phase, world-design, architecture, performance, and QA documentation.

Previously documented mission examples include: - Chapter 1: Sunken
Water Gate; - Chapter 2: Whispering Aqueduct, with underground chambers,
branches, a master control, and a relic.

Previously documented world regions include: - Verdant Woods; - Shadow
Thicket; - Forgotten Ruins; - Drowned Valley; - Abyssal Wilds; -
Cloudspire Ridge.

Some of these were documented as completed and others as placeholders at
the time of the earlier inspection. This must be checked against the
current branch. Do not assume all are currently complete or playable.

## 11.3 Known historical issue to re-check

A previous bug tracker reportedly noted an initial-load frame-rate spike
around a campsite on an AMD Radeon 740M. A previous user report also
described the 2D explorer spawning inside a campsite tent collider.
These are historical leads, not confirmed current defects. Reproduce and
verify before changing code.

## 11.4 Preserve existing work

The repository is not a blank project. The default approach is: 1.
inspect; 2. understand; 3. classify; 4. preserve; 5. extend; 6. refactor
only when justified; 7. replace only when the existing implementation is
unsuitable.

Important safeguards: - do not delete existing missions or regions
casually; - do not reset player saves; - do not change save schemas
without a migration plan; - preserve world coordinates and continuity
unless a deliberate migration is approved; - do not break existing
routes or progression; - do not install dependencies without a concrete
need; - do not rewrite large files merely to make them stylistically
cleaner; - do not remove documentation without checking whether it
contains useful decisions or test evidence.

## 11.5 Architecture qualities to aim for

Evolve toward modular systems with clear boundaries: - application shell
and navigation; - world/scene management; - player movement and
interaction; - mission and objective definitions; - puzzle framework and
mechanic modules; - discovery and evidence systems; - progression and
save services; - Journal/codex; - UI components and design tokens; -
audio and animation services; - accessibility preferences; - future
multiplayer boundary.

Prefer data-driven mission and puzzle definitions where it reduces
duplication. Avoid building a generic framework far beyond current
needs. Keep abstractions understandable to student and volunteer
collaborators.

------------------------------------------------------------------------

# 12. Saving, progression, and data integrity

Saving is a core product requirement.

The game should preserve: - explorer/customization choices; - current
expedition and location; - mission completion; - puzzle state when a
mission is left or paused; - collected relics and evidence; - Journal
entries; - unlocked locations; - accessibility and audio settings.

Requirements: - save at safe checkpoints and important state
transitions; - show clear save feedback where appropriate; - handle
reloads and browser restarts; - validate stored data; - provide
versioned save data and migrations when schemas change; - avoid silent
data loss; - handle corrupted or unavailable storage gracefully; - make
reset/delete actions explicit and confirmable; - distinguish a fresh
player from a returning player.

Do not implement cloud accounts or cross-device sync unless separately
approved. Local-first saving is appropriate for the early web version.

------------------------------------------------------------------------

# 13. Content production framework

Every mission should have a short, consistent design specification.

## 13.1 Mission design template

For each mission document: 1. Mission ID and title. 2. Continent,
region, and location. 3. Narrative hook. 4. What the player should feel.
5. Learning or discovery concepts, if any. 6. Main objective. 7.
Exploration route and key spaces. 8. Interactable objects. 9. Puzzle
sequence and dependencies. 10. Hints and accessibility alternatives. 11.
Evidence and optional lore. 12. Environmental transformation. 13.
Completion and failure/recovery states. 14. Save/checkpoint behavior.
15. Art, animation, and sound requirements. 16. Acceptance criteria and
test cases. 17. Historical/cultural/scientific source notes.

## 13.2 Puzzle specification template

For each puzzle: - mechanic family; - player-facing objective; - initial
state; - available actions; - rules and constraints; - expected
solution; - alternate valid solutions, if any; - feedback states; - hint
levels; - reset/undo behavior; - accessibility alternatives; - learning
concept, if relevant; - test cases and difficulty rationale.

## 13.3 Asset pipeline

For every third-party asset, record: - asset name and location; -
creator/source; - licence and attribution requirement; - modifications
made; - where it is used.

Prefer original, commissioned, or appropriately licensed assets. Do not
assume an image found online is free to use. Maintain an asset
attribution document.

------------------------------------------------------------------------

# 14. Development roadmap

This roadmap is deliberately phased. Each phase has a clear outcome and
a gate before the next phase. The existing implementation may already
satisfy parts of a phase; audit before rebuilding.

## Phase 0 --- Project alignment and source of truth

**Goal:** Ensure every collaborator and tool understands the same
approved direction.

Tasks: - keep this master plan in the repository; - identify the current
branch and commit; - collect existing design, architecture, mission, QA,
and bug documents; - identify unresolved decisions; - establish a
decision log and task board; - confirm project naming remains
provisional.

Exit criteria: - collaborators can explain the game's direction
consistently; - existing work and documentation are discoverable; -
unresolved decisions are explicitly listed.

## Phase 1 --- Full repository audit and transformation readiness

**Goal:** Understand what exists before modifying it.

Tasks: - inspect repository structure and current branch; - inspect
package scripts, dependencies, lockfile, build configuration; - trace
app entry points and navigation; - inspect 3D scene, character,
controls, interactions, camera, physics; - inspect missions, regions,
puzzle implementations, progression, Journal, saves; - inspect UI,
responsive behavior, accessibility, audio, animation, and assets; -
inspect documentation, known bugs, and prior QA reports; - run build and
lint where possible; - record exact commands, results, warnings, and
blockers; - classify systems as REUSE, EXTEND, REFACTOR, REPLACE, or
INVESTIGATE; - assess how strongly current code assumes a water-only
game; - propose a safe migration plan.

Deliverable: `PROJECT_TRANSFORMATION_AUDIT.md`

Rules: - audit first; - do not modify application source during the
audit; - documentation-only output is allowed; - do not claim a test
passed if it was not run; - separate current observations from
historical documentation.

Exit criteria: - current architecture is understood; - reusable systems
and risks are identified; - save and world compatibility risks are
documented; - the team approves the next implementation slice.

## Phase 2 --- Game identity and world bible

**Goal:** Translate the approved direction into a coherent creative
specification.

Tasks: - settle the game's one-sentence pitch and audience; - decide
~~whether TIDELINE remains the name~~ (resolved: **The Hidden Atlas**, D-001); - define the player fantasy and
tone; - write the central mystery and narrative rules; - define the
fictional archive/network without falsifying real history; - establish
continent/region planning principles; - choose the first expedition
based on production feasibility and narrative strength; - create a
cultural/scientific research protocol; - define terminology and canon; -
identify open questions.

Deliverables: - `GAME_VISION.md`; - `WORLD_BIBLE.md`; -
`NARRATIVE_BIBLE.md`; -
`RESEARCH_AND_CULTURAL_REPRESENTATION_GUIDE.md`; - `DECISION_LOG.md`.

Exit criteria: - collaborators agree on the core identity; - the first
expedition has a clear narrative and gameplay purpose; - real-world
research boundaries are understood.

## Phase 3 --- UX, art direction, and first-expedition design

**Goal:** Define a coherent playable journey before expanding the
codebase.

Tasks: - map the full player journey; - audit existing screens against
the planned screen set; - define navigation and state transitions; -
establish provisional design tokens and contrast requirements; - design
home, map, location preview, mission briefing, exploration HUD, puzzle,
Journal, discovery, pause, and settings; - define small-phone,
large-phone, tablet, and desktop layouts; - define interaction patterns
and touch targets; - establish visual references and asset needs; -
design the first expedition from arrival to final reveal; - create
mission and puzzle specifications.

Deliverables: - `UX_FLOW.md`; - `UI_DESIGN_SYSTEM.md`; -
`FIRST_EXPEDITION_DESIGN.md`; - wireframes or mockups; - asset list and
attribution plan.

Exit criteria: - the first expedition is understandable end to end; -
all required states and recovery paths are specified; - design is
feasible with the available team and budget.

## Phase 4 --- Technical architecture evolution

**Goal:** Adapt the existing application safely to the broader game.

Tasks: - define boundaries for scenes, missions, puzzles, progression,
Journal, evidence, and UI; - identify water-specific assumptions and
generalize only where needed; - retain the water puzzle as one mechanic
module; - define mission and puzzle data formats; - define save
versioning and migration strategy; - improve state ownership and
navigation if audit supports it; - establish error handling and
logging; - define asset loading and performance budgets; - document
responsive and accessibility implementation; - create test strategy.

Deliverables: - `TECHNICAL_ARCHITECTURE.md`; - `SAVE_DATA_SCHEMA.md`; -
`PUZZLE_FRAMEWORK.md`; - `TEST_STRATEGY.md`.

Exit criteria: - the first expedition can be built without fragile
cross-system dependencies; - existing player data and missions have a
safe compatibility plan; - architecture remains appropriately simple.

## Phase 5 --- First playable expedition

**Goal:** Build one polished, end-to-end expedition that proves the new
direction.

Suggested scope: - one carefully selected region and location; - a
compact explorable environment; - a strong local mystery; - multiple
connected interactions; - at least two or three distinct puzzle mechanic
experiences where feasible; - one meaningful use of existing water
mechanics if appropriate; - evidence collection and Journal update; -
one environmental transformation; - a chapter-level reveal that points
to the larger mystery; - reliable save and return behavior.

Tasks: - implement or adapt the expedition entry and navigation; -
implement the exploration route and interactions; - implement the
mission objectives; - implement puzzle mechanics and feedback; -
implement evidence and Journal integration; - implement discovery
sequence and progression; - add sound, animation, and environmental
response; - test on phone, tablet, and desktop layouts; - profile
representative hardware.

Exit criteria: - a new player can complete the expedition without
developer intervention; - puzzle goals and feedback are
understandable; - progress survives reload and leaving/returning; - the
experience meets agreed performance and accessibility baselines; - the
team approves the quality before adding more content.

## Phase 6 --- Content and world expansion

**Goal:** Expand quality-first into more regions and continents.

Tasks: - add regions with distinct environmental and cultural
identity; - introduce new puzzle families gradually; - develop regional
narrative arcs; - add optional lore and evidence; - improve map
discovery and progression; - reuse systems without making locations feel
repetitive; - maintain content, source, and asset documentation.

Exit criteria: - each added region has a distinct purpose and tested
gameplay; - content does not outpace polish and performance capacity.

## Phase 7 --- Co-op multiplayer investigation and prototype

**Goal:** Validate the technical and design feasibility of playing with
friends.

Tasks: - review multiplayer architecture options; - define session and
authority model; - prototype two-player movement and presence; - test
shared interactions and puzzle state; - test reconnect and
persistence; - estimate hosting, security, and moderation needs; -
decide whether and when to ship co-op.

Exit criteria: - multiplayer has a demonstrated benefit; - solo gameplay
remains complete; - cost and operational responsibilities are
understood.

## Phase 8 --- Release readiness

**Goal:** Deliver a stable, understandable, polished web release.

Tasks: - cross-browser and device testing; - accessibility review; -
performance profiling; - save migration and recovery testing; - asset
licence audit; - narrative and cultural review; - onboarding and
tutorial testing; - bug triage and regression testing; - deployment and
rollback plan; - credits, privacy, and support information as required.

Exit criteria: - no known release-blocking defects; - critical player
journey is tested; - deployment and recovery are documented; -
collaborators approve release.

------------------------------------------------------------------------

# 15. Working method for Codex

Codex is a development partner, not the product owner. The creator and
collaborators make final decisions.

## 15.1 Before every task

Codex must: 1. read this master plan; 2. inspect the current repository
state rather than assuming the plan is current; 3. read relevant
existing documentation and code; 4. identify the task's intended outcome
and acceptance criteria; 5. state assumptions and risks; 6. propose the
smallest safe implementation slice.

## 15.2 During implementation

Codex must: - preserve existing behavior unless the task explicitly
changes it; - work in small, reviewable increments; - avoid unrelated
refactors; - avoid unnecessary dependencies; - use the project's
existing conventions; - keep code modular and understandable; - handle
loading, error, empty, and recovery states; - consider mobile touch
input and desktop keyboard/mouse; - maintain accessibility and
performance; - preserve save compatibility; - update relevant
documentation; - avoid placeholder functionality presented as complete.

## 15.3 After implementation

Codex must: 1. run relevant tests, lint, and build commands where
possible; 2. report exact commands and outcomes; 3. identify tests not
run and why; 4. list changed files and explain why each changed; 5.
report known limitations and follow-up work; 6. update documentation and
task status; 7. never claim success without evidence.

## 15.4 Strict safeguards

Unless explicitly authorized: - do not delete files or existing
features; - do not reset or overwrite player saves; - do not make broad
visual redesigns unrelated to the task; - do not change the project
name; - do not add multiplayer; - do not add accounts, payments,
analytics, ads, or online services; - do not install or upgrade
packages; - do not make sweeping architecture changes; - do not rewrite
all of `App.tsx` or `App.css` merely for convenience; - do not fabricate
test results or research sources.

If a task requires one of these actions, explain why and ask for
approval before proceeding.

## 15.5 Task completion report format

Every Codex task should end with:

**Status:** PROPOSED / PLANNED / IN PROGRESS / IMPLEMENTED / TESTED /
BLOCKED

**Objective** - What the task was meant to achieve.

**Changes** - Files changed and concise description.

**Validation** - Exact commands run. - Build/lint/test results. - Manual
checks performed. - Devices or viewports checked, if applicable.

**Compatibility** - Save compatibility. - Existing mission and
navigation compatibility. - Browser/device implications.

**Known issues** - Remaining defects, limitations, and unverified
assumptions.

**Next recommended task** - One small, logical next step.

------------------------------------------------------------------------

# 16. Collaboration and decision-making

## 16.1 Roles

The creator is the final decision-maker. Collaborators may contribute to
creative direction, engineering, design, writing, research, testing, and
production. Responsibilities can be shared; do not assume that one
person is only a designer or only a developer.

Every task should have: - an owner or pair; - a clear deliverable; -
acceptance criteria; - dependencies; - a status; - a reviewer where
appropriate.

## 16.2 Decision statuses

Use these labels consistently:

-   **PROPOSED:** an idea under consideration.
-   **PLANNED:** accepted as a future task, not yet started.
-   **IN PROGRESS:** work has started.
-   **IMPLEMENTED:** code/content has been created, but may not be fully
    validated.
-   **TESTED:** validation has been performed and results recorded.
-   **APPROVED:** the creator/collaborators have accepted the decision
    or deliverable.

Do not confuse approval of a proposal with implementation of its
features.

## 16.3 Decision log

Maintain `DECISION_LOG.md` with: - date; - decision; - status; -
reason; - alternatives considered; - consequences; - person or group
approving it.

When a new decision conflicts with this plan, update the plan and
decision log rather than allowing contradictory instructions to
accumulate.

## 16.4 Communication

For substantial work, provide: - a short summary of the objective; - the
proposed approach; - risks and trade-offs; - a manageable task
breakdown; - implementation evidence; - open questions.

Avoid unnecessary jargon. Explain technical decisions so that a student
or new collaborator can continue the work.

------------------------------------------------------------------------

# 17. Testing and quality assurance

## 17.1 Test layers

-   **Unit tests:** puzzle rules, state transitions, save serialization,
    progression logic.
-   **Integration tests:** mission flow, puzzle-to-discovery, Journal
    updates, save/load.
-   **End-to-end tests:** new game, continue game, complete mission,
    leave and return, settings.
-   **Manual gameplay tests:** clarity, difficulty, pacing, exploration,
    delight, frustration.
-   **Responsive tests:** representative phone, tablet, and desktop
    viewports.
-   **Accessibility tests:** keyboard, contrast, reduced motion, target
    sizes, non-colour cues.
-   **Performance tests:** startup, scene transitions, sustained play,
    memory, lower-end devices.
-   **Regression tests:** existing chapters, maps, puzzles, and saves
    after changes.

## 17.2 Minimum acceptance checks for a mission

A mission is not complete until: - the player can enter and leave it
reliably; - objectives are clear; - all required interactions work; -
puzzles have tested solutions; - invalid actions provide useful
feedback; - hints and undo/retry behave correctly; - completion triggers
the intended discovery; - Journal and map update correctly; - save/load
preserves expected state; - there are no known critical blockers; -
performance is acceptable on the target test devices.

## 17.3 Evidence discipline

Keep separate: - automated test results; - manual test observations; -
historical QA reports; - assumptions; - unverified claims.

A report in the repository is not proof that the current code still
passes that test.

------------------------------------------------------------------------

# 18. Cost and production strategy

The initial objective is to build the game at very low cost.

Prefer: - the existing development stack; - local development; -
free/open-source tools; - original simple assets where possible; -
appropriately licensed free assets; - small authored environments; -
local save data for the first version; - no paid backend or multiplayer
hosting until justified.

Potential future costs include hosting, domains, storage, multiplayer
servers, commissioned art, audio, and external services. Do not
introduce recurring costs without explaining the need and obtaining
approval.

Build a small, polished vertical slice before committing to a large
content pipeline.

------------------------------------------------------------------------

# 19. Immediate next actions

The current known project state is:

-   **APPROVED:** broaden the project (then TIDELINE, now The Hidden Atlas) from a water-centric concept into a
    global adventure, exploration, science, technology, history,
    culture, and mystery game.
-   **APPROVED:** solo-first development, with co-op as a later goal.
-   **APPROVED:** preserve and evolve useful existing work rather than
    discarding it reflexively.
-   **PROPOSED / UNDECIDED:** final game name.
-   **PLANNED:** full repository audit and transformation-readiness
    report.
-   **NOT YET VERIFIED:** current implementation status, build health,
    current branch/commit, exact save behavior, and which documented
    regions/missions are currently playable.
-   **NOT YET IMPLEMENTED BY THIS PLAN:** the expanded global game
    systems and first expedition under the new direction.

Recommended immediate sequence: 1. Add this file to the repository as
`PROJECT_MASTER_PLAN.md`. 2. Ask Codex to read it and perform the
read-only audit described in Phase 1. 3. Review
`PROJECT_TRANSFORMATION_AUDIT.md` with the collaborators. 4. Approve the
first expedition and the world/narrative direction. 5. Design the first
expedition fully before making broad architecture changes. 6. Implement
one small vertical slice and test it before expanding.

------------------------------------------------------------------------

# 20. Project north star

When a design or engineering decision is difficult, ask:

1.  Does this make exploration more meaningful?
2.  Does it reward curiosity or understanding?
3.  Does it fit the identity of this particular world and location?
4.  Is it clear and fair to the player?
5.  Does it strengthen the mystery without misrepresenting real history
    or science?
6.  Can the team build and maintain it?
7.  Does it preserve the quality of the existing game?
8.  Is it worth the production and performance cost?

If the answer is mostly no, simplify or reject the idea.

**The goal is not to build the biggest game possible. The goal is to
build a distinctive, beautiful, intelligent adventure that players
remember---and to build it carefully enough that the project can grow
without losing its identity.**
