# Forest Basin Campaign completion report

Chapter 6, Milestone 3 · The Great Silence and final ending

## Starting point and preservation

HirenMP/tideline, branch `work`, `/workspace/tideline-work`, HEAD `b42ba55e2b4713570eba4c212299b71bb5c05d15`. The index was empty of changes. Initial `git status --short` follows. The two previous milestones were already local. Their route, puzzle, reports and tests remain in the working tree.

```text
 M src/App.tsx
 M src/components/puzzle/Puzzle.css
 M src/components/puzzle/PuzzleBoard.tsx
 M src/components/puzzle/PuzzleTile.tsx
 M src/components/world/SanctuaryPanel.tsx
 M src/data/locations.ts
 M src/game/sanctuary/SanctuaryInterior.tsx
 M src/game/sanctuary/sanctuaryLayout.ts
 M src/game/sanctuary/sanctuaryProgress.ts
 M src/game/story/campaignProgress.ts
 M src/game/story/storyData.ts
 M test-last-sanctuary-browser.mjs
 M test-last-sanctuary.mjs
?? BASIN_CONVERGENCE_IMPLEMENTATION_REPORT.md
?? CONVERGENCE_GALLERY_IMPLEMENTATION_REPORT.md
?? src/game/sanctuary/basin.ts
?? src/game/sanctuary/convergence.ts
?? test-basin-convergence.mjs
```

No staging, commits, merges, pushes, history operations or asset replacements. All changes remain local. No global expansion.

### Documents consulted

- CODEX_NEW_CHAT_HANDOFF.md, PROJECT_MASTER_PLAN.md, TIDELINE_COMPLETE_GAME_ROADMAP.md and TIDELINE_COMPLETE_CAMPAIGN_DESIGN.md
- FORBIDDEN_THRESHOLD_IMPLEMENTATION_REPORT.md, LAST_SANCTUARY_IMPLEMENTATION_REPORT.md, CONVERGENCE_GALLERY_IMPLEMENTATION_REPORT.md and BASIN_CONVERGENCE_IMPLEMENTATION_REPORT.md
- CAMPAIGN_FINAL_AUDIT.md, MULTITAB_SAVE_INTEGRITY_REPORT.md and SAVE_HANDOFF_FAILURE_RECOVERY_REPORT.md
- ASSET_ATTRIBUTIONS.md, package manifests, installed notices and upstream evidence below

### Milestone 3 files

| Files | Work |
|---|---|
| `src/App.tsx`, `src/components/world/SanctuaryPanel.tsx`, `src/components/SaveSessionGate.tsx` | Release, durable handoff, resume and return to camp |
| `src/game/ending/ending.ts`, `EndingBook.tsx`, `Camp.tsx`, `Credits.tsx`, `Ending.css` in the same directory | New proof checks, narrative, walk, illustration, controls and credits |
| `src/game/sanctuary/sanctuaryProgress.ts`, `src/game/story/campaignProgress.ts`, `src/game/story/storyData.ts` | Restore and validate outcome, crossing entry and site |
| `src/game/quests/questData.ts`, `questTypes.ts`, `questManager.ts` in the same directory | Final quest, no reward and protection against generic completion |
| `src/components/quest/QuestJournal.tsx`, `src/game/audioSynth.ts` | Archive and procedural stream cue |
| `test-last-sanctuary.mjs`, `test-last-sanctuary-browser.mjs`, `test-phase2.mjs` | Proof, save versions, UI, failure injection and quest count |
| `public/tideline-notices.txt`, `FOREST_BASIN_CAMPAIGN_COMPLETION_REPORT.md` | New runtime notices and this report |

## Implemented ending

The solved release shows three supplied outlets and offers **Read the crossing record**. The explorer can also close the board. The root beds, spillway and lower channel carry water while the fractured central return stays sealed. The account distinguishes observations from Seli’s crossing register and Nera’s closing order. The explorer interprets the silence as the end of staffed records. The listed groups reached the high crossing. Their later journeys remain unknown. There is no return to the city or reconstruction. Silent Meridian stays optional and its 315° northwest destination remains unresolved.

The dry high passage leads back to the Verdant Woods. The player walks left beside the stream to the tent or reads the stationary version. The short illustrated walk reuses forest drawing, campsite collision and movement code. Both renderers share a canvas interlude and the same React dialog and saved progression. Morning at camp pairs Seli’s words with the explorer’s reply. Placing the record beside the map gives the crystal a single pulse. The ending uses an SVG sunrise, a synthesized stream and the existing chapter theme.

The completion page offers continued exploration, credits and replay. The Journal keeps the crossing account alongside earlier evidence. Story provides repeat access after returning to play. Replays bypass progression writes.

### Save contract and recovery

- Release validates the actual rotated board and evidence. The session owner writes the solved board, chapter, quest, final site, crossing entry and `sanctuary.ending = {version: 1, outcome: "living_water", presentation: "epilogue_pending"}` together before displaying success. The nested version is independent of the v1–4 save envelope.
- A verified older solve with no ending can resume and save the record. It cannot silently claim a terminal reward. Missing proof, invalid outcome or phase, and unsupported completion flags fail validation without overwriting storage.
- Reading or skipping the epilogue goes to `credits_pending`. Finishing or skipping the credits goes to `seen`. Choosing exploration from either saved pending phase also records `seen` and places the player near camp outside the threshold route. Reload resumes at phase boundaries. Walk coordinates, individual pages and credit scroll position are transient.
- Failed writes preserve the old checkpoint and expose retry. A failed read during ownership transfer keeps the replacement tab gated. The ending uses the existing exclusive session and latest committed payload. Repeated transitions cannot issue another site, record or reward.

### Progression snapshot

| Property | Verified clean campaign fixture |
|---|---|
| Chapter and quest | Final Chapter complete, `quest_basin_convergence` completed, one `site_basin_convergence` |
| Outcome | `living_water` |
| Level and XP | Level 9, 2,550 XP, **0 XP added** |
| Inventory | Unchanged relic list, **no inventory reward** |
| Journal | All five Gallery discoveries plus one Crossing Record |
| Return and Meridian | Sealed central return, destination unresolved |

### Accessibility

Native modal dialog, focused heading on page changes, keyboard controls, WASD or arrow movement, touch direction pad, stationary reading, descriptive artwork labels and visible sound captions. Credits support manual scrolling, pause, resume and skip. Reduced motion follows system or game preferences and suppresses automatic scrolling and the animated pulse. Short screens scroll vertically. Audio follows game settings.

## Credits and asset-attribution audit

TIDELINE Project is the project credit. Git attribution and owner approval support Hiren M P and karthikrs23 as repository contributors only. No individual job titles, QA, accessibility, sound or artwork assignments are approved. Generic Git identities are omitted. Testing methods are described without personal attribution.

**Distribution hold.** The existing build copies public files and bundles Forgotten Valley. The build was local for validation only. Do not publish this output pending rights review. The register’s blanket clearance is insufficient. No new restricted assets were fetched. Credits contain evidence-backed acknowledgements only. The detailed inventory below maps each file to a status, source, evidence and obligations through these keys.

| Key | Source, evidence and rights review |
|---|---|
| P | Six GLBs carry embedded copyright naming [Poly Haven Pine Forest](https://polyhaven.com/collections/pine_forest), CC0-1.0 and the conversion, cropping around Montaigle and compression for Babylon Lite. CC0 permits modification and redistribution without mandatory credit. Voluntary collection credit only. Confirm the original collection and conversion chain before publication. |
| H | Poly Haven candidate from register, folder, glTF or node names. Individual artist and exact download or conversion unconfirmed. The register claims CC0, which would require no credit. Verify each linked source and rights to modify and redistribute before use. HDR via pmndrs/market-assets per register. Canopy LOD and young tree identification relies on node names. |
| Q | Exact Git blob match to [Quaternius showcase](https://github.com/trebeljahr/quaternius-showcase/tree/main/public/glb). Its [model license table](https://github.com/trebeljahr/quaternius-showcase/blob/main/LICENSES.md) identifies Quaternius, pack URLs and CC0-1.0, distinct from showcase code MIT. CC0 allows modification and redistribution without attribution. Voluntary credit. Reconfirm original pack versions with owner before release. |
| R | Stork. Conflicting evidence below. No grant assumed. |
| U | No reliable creator or license in the available evidence. Obtain source, author, attribution text, permission for edits and redistribution before release. No rights inferred. |
| B | Binomial Basis Universal. SHA-256 matches installed Three.js examples/jsm/libs/basis counterparts. [Apache-2.0](https://github.com/BinomialLLC/basis_universal/blob/master/LICENSE) permits edits and redistribution with license, retained applicable notices and marking changes. Retain Three.js MIT notice too. |
| T | Local test captures from root and qa-artifacts. No separate artist verified. Outside runtime. Underlying art restrictions still apply before sharing. |
| N | Aggregated notices. Preserve all copyright and license text with distribution. |

### Conflicts and unresolved records

- **Rome Stork** matches [Three.js Stork.glb](https://github.com/mrdoob/three.js/blob/dev/examples/models/gltf/Stork.glb) blob `59855b028844fae32ee76b0aee58a5d72bae4883`. The GLB identifies an exporter, no artist. The register says Apache-2.0 / MIT. The [original ROME repository](https://github.com/dataarts/3-dreams-of-black) includes `deploy/asset_viewer/files/models/animals/stork.js`. Its [README](https://github.com/dataarts/3-dreams-of-black/blob/master/README.md) names Apache-2.0. Its [model notice](https://github.com/dataarts/3-dreams-of-black/blob/master/deploy/files/models/LICENSE.txt) explicitly describes 3D assets and textures under Creative Commons Attribution-NonCommercial-ShareAlike 3.0 Unported. No interpretation selected. Owner must establish authorship, exact conversion lineage, applicable terms, attribution wording, commercial permission, modification and any share-alike or redistribution conditions.
- **Forgotten Valley** first appears in `08f369f` in the repository. No artist or applicable license established. Obtain provenance and written terms. No originality claim. Impostors, favicon and symbol sheet likewise need provenance and any applicable brand permissions.
- **Explorer** `public/assets/models/explorer_base.glb` is absent. The register references Three.js Soldier and Adobe Mixamo with raw redistribution restrictions. Owner must establish lawful access and packaging terms. No retrieval, replacement or rights assumption.
- Direct attempts to reach Rome’s site, Poly Haven and Quaternius pages were denied (HTTP 403). The upstream repository notices and matching files above are evidence, not publication clearance. No unsupported credits were inserted.

### Software, fonts and sound

- Runtime notices are linked from Credits. Installed package licenses and notices were collected alongside supplemental upstream evidence. Preserve MIT copyright and permission notices, Apache-2.0 terms and applicable notices, zlib origin and modification restrictions, and individual transitive notices in `public/tideline-notices.txt`.
- React, React DOM, Three.js, [Fiber](https://github.com/pmndrs/react-three-fiber), Drei, React Three Postprocessing, [maath](https://github.com/pmndrs/maath) and [React Three Rapier 2.2.0](https://github.com/pmndrs/react-three-rapier/blob/@react-three/rapier@2.2.0/LICENSE) use MIT. The register groups the last wrapper with the Apache-2.0 Dimforge runtime. The versioned wrapper license is MIT. Postprocessing uses zlib. stats-gl 2.4.2 declares MIT in its README but a standalone author notice was unavailable. Confirm its exact notice before shipping.
- `src/index.css` requests Google Fonts. [Inter](https://github.com/google/fonts/blob/main/ofl/inter/OFL.txt) © 2020 The Inter Project Authors, [Outfit](https://github.com/google/fonts/blob/main/ofl/outfit/OFL.txt) © 2021 The Outfit Project Authors and [JetBrains Mono](https://github.com/google/fonts/blob/main/ofl/jetbrainsmono/OFL.txt) © 2020 The JetBrains Mono Project Authors. SIL OFL 1.1 notices included. Keep copyright and license with redistributed fonts, observe reserved names for modifications and do not sell fonts alone. No local font binaries added.
- `src/game/audioSynth.ts` generates sound in Web Audio. No external recording identified. The ending uses project drawing code and inline SVG in `src/game/ending/Camp.tsx`. The register also identifies procedural map, water and landmark geometry. This does not clear the underlying third-party resources.

### File inventory

| File | Key | Source or evidence |
|---|---|---|
| `public/assets/env/forest_slope_1k.hdr` | H | [forest_slope](https://polyhaven.com/a/forest_slope) |
| `public/assets/impostors/impostor_broadleaf.png` | U | Tree sprite, verify inputs and generation history |
| `public/assets/impostors/impostor_fir.png` | U | Tree sprite, verify inputs and generation history |
| `public/assets/impostors/impostor_oak.png` | U | Tree sprite, verify inputs and generation history |
| `public/assets/impostors/impostor_pine.png` | U | Tree sprite, verify inputs and generation history |
| `public/assets/models/camp/backpack.glb` | Q | [public/glb/survival_pack/Backpack.glb](https://quaternius.com/packs/survival.html) |
| `public/assets/models/camp/bonfire.glb` | Q | [public/glb/survival_pack/Bonfire.glb](https://quaternius.com/packs/survival.html) |
| `public/assets/models/camp/tent.glb` | Q | [public/glb/survival_pack/Tent.glb](https://quaternius.com/packs/survival.html) |
| `public/assets/models/camp/wood_log.glb` | Q | [public/glb/survival_pack/WoodLog.glb](https://quaternius.com/packs/survival.html) |
| `public/assets/models/forest/broadleaf_canopy.glb` | H | [pachira_aquatica_01](https://polyhaven.com/a/pachira_aquatica_01) |
| `public/assets/models/forest/broadleaf_canopy_lod.glb` | H | [pachira_aquatica_01](https://polyhaven.com/a/pachira_aquatica_01) |
| `public/assets/models/forest/broadleaf_oak_hero.glb` | H | [island_tree_02](https://polyhaven.com/a/island_tree_02) |
| `public/assets/models/forest/broadleaf_oak_lod.glb` | H | [island_tree_02](https://polyhaven.com/a/island_tree_02) |
| `public/assets/models/forest/broadleaf_young.glb` | H | [pachira_aquatica_01](https://polyhaven.com/a/pachira_aquatica_01) |
| `public/assets/models/forest/plant_broadleaf.glb` | H | [calathea_orbifolia_01](https://polyhaven.com/a/calathea_orbifolia_01) |
| `public/assets/models/forest/plant_nettle.glb` | H | [nettle_plant](https://polyhaven.com/a/nettle_plant) |
| `public/assets/models/forest/rocks_moss.glb` | P | Embedded Pine Forest notice |
| `public/assets/models/forest/root_cluster_01.glb` | H | [root_cluster_01](https://polyhaven.com/a/root_cluster_01) |
| `public/assets/models/forest/ruins_montaigle.glb` | P | Embedded Pine Forest notice |
| `public/assets/models/forest/saplings.glb` | P | Embedded Pine Forest notice |
| `public/assets/models/forest/shrub_dense_01.glb` | H | [shrub_01](https://polyhaven.com/a/shrub_01) |
| `public/assets/models/forest/shrub_dense_02.glb` | H | [shrub_02](https://polyhaven.com/a/shrub_02) |
| `public/assets/models/forest/shrub_dense_03.glb` | H | [shrub_01](https://polyhaven.com/a/shrub_01) |
| `public/assets/models/forest/tree_stump_01.glb` | H | [tree_stump_01](https://polyhaven.com/a/tree_stump_01) |
| `public/assets/models/forest/trees_fir.glb` | P | Embedded Pine Forest notice |
| `public/assets/models/forest/trees_pine.glb` | P | Embedded Pine Forest notice |
| `public/assets/models/forest/undergrowth.glb` | P | Embedded Pine Forest notice |
| `public/assets/models/props/stone_fire_pit/stone_fire_pit.bin` | H | [stone_fire_pit](https://polyhaven.com/a/stone_fire_pit) |
| `public/assets/models/props/stone_fire_pit/stone_fire_pit_1k.gltf` | H | [stone_fire_pit](https://polyhaven.com/a/stone_fire_pit) |
| `public/assets/models/props/stone_fire_pit/textures/stone_fire_pit_arm_1k.jpg` | H | [stone_fire_pit](https://polyhaven.com/a/stone_fire_pit) |
| `public/assets/models/props/stone_fire_pit/textures/stone_fire_pit_diff_1k.jpg` | H | [stone_fire_pit](https://polyhaven.com/a/stone_fire_pit) |
| `public/assets/models/props/stone_fire_pit/textures/stone_fire_pit_nor_gl_1k.jpg` | H | [stone_fire_pit](https://polyhaven.com/a/stone_fire_pit) |
| `public/assets/models/props/wooden_lantern_01/textures/wooden_lantern_01_arm_1k.jpg` | H | [wooden_lantern_01](https://polyhaven.com/a/wooden_lantern_01) |
| `public/assets/models/props/wooden_lantern_01/textures/wooden_lantern_01_diff_1k.jpg` | H | [wooden_lantern_01](https://polyhaven.com/a/wooden_lantern_01) |
| `public/assets/models/props/wooden_lantern_01/textures/wooden_lantern_01_glass_arm_1k.jpg` | H | [wooden_lantern_01](https://polyhaven.com/a/wooden_lantern_01) |
| `public/assets/models/props/wooden_lantern_01/textures/wooden_lantern_01_glass_diff_1k.jpg` | H | [wooden_lantern_01](https://polyhaven.com/a/wooden_lantern_01) |
| `public/assets/models/props/wooden_lantern_01/textures/wooden_lantern_01_glass_nor_gl_1k.jpg` | H | [wooden_lantern_01](https://polyhaven.com/a/wooden_lantern_01) |
| `public/assets/models/props/wooden_lantern_01/textures/wooden_lantern_01_nor_gl_1k.jpg` | H | [wooden_lantern_01](https://polyhaven.com/a/wooden_lantern_01) |
| `public/assets/models/props/wooden_lantern_01/wooden_lantern_01.bin` | H | [wooden_lantern_01](https://polyhaven.com/a/wooden_lantern_01) |
| `public/assets/models/props/wooden_lantern_01/wooden_lantern_01_1k.gltf` | H | [wooden_lantern_01](https://polyhaven.com/a/wooden_lantern_01) |
| `public/assets/models/ruins/arch.glb` | Q | [public/glb/modular_dungeon_1/Arch.glb](https://quaternius.com/packs/modulardungeon.html) |
| `public/assets/models/ruins/bridge.glb` | Q | [public/glb/platformer_game_pack/Bridge_Modular.glb](https://quaternius.com/packs/ultimateplatformer.html) |
| `public/assets/models/ruins/bridge_center.glb` | Q | [public/glb/platformer_game_pack/Bridge_Modular_Center.glb](https://quaternius.com/packs/ultimateplatformer.html) |
| `public/assets/models/ruins/cave_entrance.glb` | Q | [public/glb/modular_dungeon_pack/Entrance2.glb](https://quaternius.com/packs/medievaldungeon.html) |
| `public/assets/models/ruins/column.glb` | Q | [public/glb/modular_dungeon_pack/Column.glb](https://quaternius.com/packs/medievaldungeon.html) |
| `public/assets/models/ruins/column_broken.glb` | Q | [public/glb/modular_dungeon_pack/Column_Broken.glb](https://quaternius.com/packs/medievaldungeon.html) |
| `public/assets/models/ruins/crystal_relic.glb` | Q | [public/glb/rpg_items_pack/Crystal1.glb](https://quaternius.com/packs/ultimaterpg.html) |
| `public/assets/models/ruins/stairs.glb` | Q | [public/glb/modular_dungeon_pack/Stairs.glb](https://quaternius.com/packs/medievaldungeon.html) |
| `public/assets/models/ruins/stone_basin.glb` | Q | [public/glb/medieval_village_pack/Well.glb](https://quaternius.com/packs/medievalvillage.html) |
| `public/assets/models/ruins/stone_wall.glb` | Q | [public/glb/modular_dungeon_pack/ModularStoneWall.glb](https://quaternius.com/packs/medievaldungeon.html) |
| `public/assets/models/wildlife/deer.glb` | Q | [public/glb/animals_pack/Deer.glb](https://quaternius.com/packs/ultimateanimatedanimals.html) |
| `public/assets/models/wildlife/fox.glb` | Q | [public/glb/animals_pack/Fox.glb](https://quaternius.com/packs/ultimateanimatedanimals.html) |
| `public/assets/models/wildlife/stork.glb` | R | Three.js and ROME, see conflict above |
| `public/assets/textures/bark_brown_01/AO.jpg` | H | [bark_brown_01](https://polyhaven.com/a/bark_brown_01) |
| `public/assets/textures/bark_brown_01/Diffuse.jpg` | H | [bark_brown_01](https://polyhaven.com/a/bark_brown_01) |
| `public/assets/textures/bark_brown_01/Rough.jpg` | H | [bark_brown_01](https://polyhaven.com/a/bark_brown_01) |
| `public/assets/textures/bark_brown_01/nor_gl.jpg` | H | [bark_brown_01](https://polyhaven.com/a/bark_brown_01) |
| `public/assets/textures/brick_moss_001/AO.jpg` | H | [brick_moss_001](https://polyhaven.com/a/brick_moss_001) |
| `public/assets/textures/brick_moss_001/Diffuse.jpg` | H | [brick_moss_001](https://polyhaven.com/a/brick_moss_001) |
| `public/assets/textures/brick_moss_001/Rough.jpg` | H | [brick_moss_001](https://polyhaven.com/a/brick_moss_001) |
| `public/assets/textures/brick_moss_001/nor_gl.jpg` | H | [brick_moss_001](https://polyhaven.com/a/brick_moss_001) |
| `public/assets/textures/brown_mud_leaves_01/AO.jpg` | H | [brown_mud_leaves_01](https://polyhaven.com/a/brown_mud_leaves_01) |
| `public/assets/textures/brown_mud_leaves_01/Diffuse.jpg` | H | [brown_mud_leaves_01](https://polyhaven.com/a/brown_mud_leaves_01) |
| `public/assets/textures/brown_mud_leaves_01/Displacement.jpg` | H | [brown_mud_leaves_01](https://polyhaven.com/a/brown_mud_leaves_01) |
| `public/assets/textures/brown_mud_leaves_01/Rough.jpg` | H | [brown_mud_leaves_01](https://polyhaven.com/a/brown_mud_leaves_01) |
| `public/assets/textures/brown_mud_leaves_01/nor_gl.jpg` | H | [brown_mud_leaves_01](https://polyhaven.com/a/brown_mud_leaves_01) |
| `public/assets/textures/dirt_floor/AO.jpg` | H | [dirt_floor](https://polyhaven.com/a/dirt_floor) |
| `public/assets/textures/dirt_floor/Diffuse.jpg` | H | [dirt_floor](https://polyhaven.com/a/dirt_floor) |
| `public/assets/textures/dirt_floor/Rough.jpg` | H | [dirt_floor](https://polyhaven.com/a/dirt_floor) |
| `public/assets/textures/dirt_floor/nor_gl.jpg` | H | [dirt_floor](https://polyhaven.com/a/dirt_floor) |
| `public/assets/textures/forest_ground_04/AO.jpg` | H | [forest_ground_04](https://polyhaven.com/a/forest_ground_04) |
| `public/assets/textures/forest_ground_04/Diffuse.jpg` | H | [forest_ground_04](https://polyhaven.com/a/forest_ground_04) |
| `public/assets/textures/forest_ground_04/Displacement.jpg` | H | [forest_ground_04](https://polyhaven.com/a/forest_ground_04) |
| `public/assets/textures/forest_ground_04/Rough.jpg` | H | [forest_ground_04](https://polyhaven.com/a/forest_ground_04) |
| `public/assets/textures/forest_ground_04/nor_gl.jpg` | H | [forest_ground_04](https://polyhaven.com/a/forest_ground_04) |
| `public/assets/textures/forest_leaves_04/AO.jpg` | H | [forest_leaves_04](https://polyhaven.com/a/forest_leaves_04) |
| `public/assets/textures/forest_leaves_04/Diffuse.jpg` | H | [forest_leaves_04](https://polyhaven.com/a/forest_leaves_04) |
| `public/assets/textures/forest_leaves_04/Rough.jpg` | H | [forest_leaves_04](https://polyhaven.com/a/forest_leaves_04) |
| `public/assets/textures/forest_leaves_04/nor_gl.jpg` | H | [forest_leaves_04](https://polyhaven.com/a/forest_leaves_04) |
| `public/assets/textures/leafy_grass/AO.jpg` | H | [leafy_grass](https://polyhaven.com/a/leafy_grass) |
| `public/assets/textures/leafy_grass/Diffuse.jpg` | H | [leafy_grass](https://polyhaven.com/a/leafy_grass) |
| `public/assets/textures/leafy_grass/Mask.jpg` | H | [leafy_grass](https://polyhaven.com/a/leafy_grass) |
| `public/assets/textures/leafy_grass/Rough.jpg` | H | [leafy_grass](https://polyhaven.com/a/leafy_grass) |
| `public/assets/textures/leafy_grass/nor_gl.jpg` | H | [leafy_grass](https://polyhaven.com/a/leafy_grass) |
| `public/assets/textures/rocky_trail/AO.jpg` | H | [rocky_trail](https://polyhaven.com/a/rocky_trail) |
| `public/assets/textures/rocky_trail/Diffuse.jpg` | H | [rocky_trail](https://polyhaven.com/a/rocky_trail) |
| `public/assets/textures/rocky_trail/Displacement.jpg` | H | [rocky_trail](https://polyhaven.com/a/rocky_trail) |
| `public/assets/textures/rocky_trail/Rough.jpg` | H | [rocky_trail](https://polyhaven.com/a/rocky_trail) |
| `public/assets/textures/rocky_trail/nor_gl.jpg` | H | [rocky_trail](https://polyhaven.com/a/rocky_trail) |
| `public/assets/textures/rustic_stone_wall/AO.jpg` | H | [rustic_stone_wall](https://polyhaven.com/a/rustic_stone_wall) |
| `public/assets/textures/rustic_stone_wall/Diffuse.jpg` | H | [rustic_stone_wall](https://polyhaven.com/a/rustic_stone_wall) |
| `public/assets/textures/rustic_stone_wall/Rough.jpg` | H | [rustic_stone_wall](https://polyhaven.com/a/rustic_stone_wall) |
| `public/assets/textures/rustic_stone_wall/nor_gl.jpg` | H | [rustic_stone_wall](https://polyhaven.com/a/rustic_stone_wall) |
| `public/basis/basis_transcoder.js` | B | Three.js copy, SHA-256 8478b5b6d6b74e7d3082b89f6417321d8d1dc0307f2b30d4484bb11b441696a1 |
| `public/basis/basis_transcoder.wasm` | B | Three.js copy, SHA-256 6cf17dc889352c42e9acf8897107978d127005fe3386c36a0e3845e27967630a |
| `public/favicon.svg` | U | Local SVG, no independent notice established |
| `public/icons.svg` | U | Local SVG, no independent notice established |
| `public/tideline-notices.txt` | N | See software and font notices above |
| `src/assets/environments/forgotten-valley.png` | U | Unknown artist, see Forgotten Valley above |
| `final-screen.png` | T | Repository QA image |
| `qa-artifacts/phase4/test-g-01-forest-temple-entrance.png` | T | Repository QA image |
| `qa-artifacts/phase4/test-g-02-temple-entrance-landing.png` | T | Repository QA image |
| `qa-artifacts/phase4/test-g-03-temple-inscription.png` | T | Repository QA image |
| `qa-artifacts/phase4/test-g-04-temple-hydraulic-console.png` | T | Repository QA image |
| `qa-artifacts/phase4/test-g-05-temple-water-restored.png` | T | Repository QA image |
| `qa-artifacts/phase4/test-g-06-inner-sanctum-relic.png` | T | Repository QA image |
| `qa-artifacts/phase4/test-g-06a-inner-sanctum-view.png` | T | Repository QA image |
| `qa-artifacts/phase4/test-g-07-return-to-forest.png` | T | Repository QA image |
| `qa-artifacts/phase4/test-g-08-journal-completed.png` | T | Repository QA image |
| `qa-artifacts/phase4/test-g-FAILURE.png` | T | Repository QA image |
| `qa-artifacts/phase5/test-h-01-opening-cinematic-scene1.png` | T | Repository QA image |
| `qa-artifacts/phase5/test-h-02-opening-expedition-notes.png` | T | Repository QA image |
| `qa-artifacts/phase5/test-h-03-journal-codex-story.png` | T | Repository QA image |
| `qa-artifacts/phase5/test-h-04-temple-entrance-cinematic.png` | T | Repository QA image |
| `qa-artifacts/phase5/test-h-05-temple-restoration-cinematic.png` | T | Repository QA image |
| `qa-artifacts/phase5/test-h-06-relic-memory-cinematic.png` | T | Repository QA image |
| `qa-artifacts/phase5/test-h-07-forest-return-epilogue.png` | T | Repository QA image |
| `qa-artifacts/phase5/test-h-08-journal-inscriptions.png` | T | Repository QA image |
| `qa-artifacts/phase6-stage2/stage2-01-showcase-grove.png` | T | Repository QA image |
| `qa-artifacts/phase6-stage2/stage2-02-drowned-overlook.png` | T | Repository QA image |
| `qa-artifacts/phase6-stage2/stage2-03-viewpoint-cinematic.png` | T | Repository QA image |
| `qa-artifacts/phase6-stage2/stage2-FAILURE.png` | T | Repository QA image |
| `test-screen-final.png` | T | Repository QA image |
| `test-screen.png` | T | Repository QA image |
| `test-screen2.png` | T | Repository QA image |
| `test-screen3.png` | T | Repository QA image |

## Verification

### Static checks, build and Node

All commands below exited 0 from the working directory. Vite reported the large chunk warning (main JS about 4.5 MB before gzip). The Node solver exhaustively covers 16,384 Basin layouts including two valid solutions. Sanctuary tests cover v1–4, missing proof, false claims, duplicates, phase transitions and preservation of inventory.

```bash
export npm_config_cache=/workspace/scratch/tideline-npm
node test-basin-convergence.mjs
node test-campaign-continuity.mjs
node test-forbidden-threshold.mjs
node test-last-sanctuary.mjs
node test-phase1.mjs
node test-phase2-stabilization.mjs
node test-phase2.mjs
node test-phase3.mjs
node test-silent-meridian.mjs
npm run lint
npx tsc -p tsconfig.app.json --noEmit --incremental false
npx tsc -p tsconfig.node.json --noEmit --incremental false
npm run build
git diff --check
```

### Chromium

Development and local preview servers in separate processes. The commands for mixed suites select only the listed 2D or fallback portions without changing the test files or relaxing assertions.

```bash
npm run dev -- --host 0.0.0.0 --port 3051 --strictPort
npm run preview -- --host 0.0.0.0 --port 3052 --strictPort
export TIDELINE_DEV_URL=http://127.0.0.1:3051/
export TIDELINE_TEST_URL=http://127.0.0.1:3052/
node test-forbidden-threshold-browser.mjs fresh connector faults
node test-last-sanctuary-browser.mjs early direct faults flat
node test-last-sanctuary-browser.mjs galleryTouch gallery basin
node test-multitab-save-integrity-browser.mjs
node test-save-handoff-recovery-browser.mjs
bash -o pipefail -c "sed \"s/\\['3d', '2d'\\]/['2d']/\" test-campaign-continuity-browser.mjs | node --input-type=module"
bash -o pipefail -c "(head -n 82 test-responsive-browser.mjs; tail -n 3 test-responsive-browser.mjs) | node --input-type=module"
bash -o pipefail -c "(head -n 194 test-reliable-launch-browser.mjs; tail -n 3 test-reliable-launch-browser.mjs) | node --input-type=module"
node test-last-sanctuary-browser.mjs ending skipEnding
```

Additional 2D pre-Aqueduct lock and disabled-WebGL checks passed (exit 0).

```bash
set -o pipefail
sed -n '1,142p;209,222p;244,251p;285,287p' test-reliable-launch-browser.mjs | node --input-type=module
```

### Coverage and limitations

- **Implemented and verified in 2D** — Chapter 4 connector, Chapter 5 handoff, Gallery route and station reloads, Basin release and retry, owner transfer with read failure, and recovery of a valid earlier solve. Tests use both real input journeys and saved checkpoints. They do not represent one uninterrupted playthrough.
- **Presentation tests** exercise a 350 × 440 touch viewport, focused keyboard activation, moving to camp, stationary reading, reload on the path and at camp, failed phase writes, resume, skip, credit pause and restart, desktop automatic scrolling, replay, Journal and free exploration after reload. The normal and reduced-motion checks use Chromium. Five narrow screenshots were captured for spot checks.
- **Implemented with incomplete verification** — the shared 3D handoff compiles. No licensed explorer model is present, so live 3D entry, movement, renderer switching, GPU visuals and full 3D-dependent Aqueduct, Silent Meridian, Chapter 4–6, continuity, launch and responsive browser paths remain unverified. No physical touch device, screen reader or listening session was available. Touch was emulated. No cross-browser certification.
- **Blocked by owner information** — publication clearance for the art described above, any additional individual credits and the outstanding package notice. The credits screen can run without those approvals.
- **Not implemented** — separate 3D cinematics, a new game reset, wider world expansion, an explanation for the Meridian destination or additional rewards.
- **Issues addressed during verification** — the first Journal replay test matched both Story and Civilization History. Exact tab matching fixed the selector. Early lint feedback on a ref mutation and mixed component exports was resolved using scrollTo and the existing camp constant in App. The final pulse was limited to record placement. No assertion was disabled to obtain a pass.

### Final run results

All nine Chromium commands in the main block exited 0 after the last application changes. Server lines are setup. The additional pre-Aqueduct invocation also exited 0.

| Invocation | Result |
|---|---|
| Chapter 4 fresh, connector, faults | Passed |
| Chapter 5 early, direct, faults, flat | Passed |
| Gallery touch, Gallery and Basin | Passed |
| Multi-tab integrity | Passed |
| Save handoff recovery | Passed |
| Campaign continuity, 2D subset | Passed |
| Responsive placement, 2D subset | Passed |
| Reliable launch, 2D and WebGL fallback subset | Passed |
| Ending and skipEnding | Passed |

The inventory covers all 99 files under public and src/assets plus 27 repository captures. `cmp public/tideline-notices.txt dist/tideline-notices.txt` exited 0. Final `git status --short --branch -uall` showed 20 modified tracked files and 12 untracked files including the prior milestones. `git diff --cached --exit-code` and `git diff --check` exited 0. HEAD unchanged.
