# TIDELINE Phase 3 — The Silent Meridian

**Technical and narrative design review · 11 December 2026**

**Reviewed baseline** — `afe0a83` with the accepted Phase 2 stabilization changes in the working tree. This review used source inspection, an earlier Cloudspire browser capture, historical QA reports, and read-only probes of the terrain and story logic. The placement, interaction design and performance targets below are proposals for implementation and testing.

## 1. Design decision

Place an optional, short optics expedition at the existing **Celestial Observatory**. After the Aqueduct, the player can follow a Journal lead to a survey instrument on the upper terrace. Two records use the same survey mark for different destinations. Aligning two mirrors reveals the reference mark on a stored chart and explains which bearing the Observatory crew used.

Retain the original panoramic visit. Give the survey instrument its own close-range interaction. Reveal the chart in a shallow cabinet built into the instrument, then let the player deliberately record it. The cabinet replaces the earlier proposal for a walkable recess, keeping the first expedition within the existing terrace and avoiding a new room, passage or walkable collider.

**Player outcome:** understand how reflection preserves the angle about the surface normal, recover one piece of evidence, and leave with a better account of the Aqualith survey. The Silent Reservoir remains the Chapter 3 objective.

## 2. Existing site and world placement

| Item | Verified in the current source |
|---|---|
| Site | The Observatory is an outdoor Cloudspire Ridge landmark at world X/Z `(0, −244)`. The nominal terrain plateau is 16.5 m. Direct evaluation of the terrain function returned **16.72 m** at the anchor. Use the same terrain function and local transforms as the landmark. `WorldCoords.ts`, `worldRegions.ts`, `AncientRuins.tsx`. |
| Approach | The Cloudspire switchback runs via Bridge of Winds, Skyfall and Hollow Peak, then approaches through `(16, −238)` before the Observatory anchor. The Crown is 18 m farther north at `(0, −262)`. Preserve both through routes and the upper terrace's existing grade. `WorldCoords.ts`. |
| Terrace | A fixed circular Rapier deck with a radius of about 9.6 m, six collidable columns around radius 7.8 m, a recycled stone basin, and two central decorative torus rings. The rings already read as an armillary and have no authored puzzle state. Put the new instrument on a clear inboard part of the deck, away from the ring, columns and route. Approve its transform by walking the terrace with the capsule and checking both travel directions. `AncientRuins.tsx`. |
| Existing visit | `viewpoint_celestial_observatory` has a 12 m trigger radius, a cinematic and `codex_celestial_observatory`. Proximity records the discovery. Inspect plays the panorama. Existing viewpoint selection takes the first matching entry, and the 10.5 m Crown zone can overlap this zone. A new station should query its own short range and have an explicit priority. `ForestWorld3D.tsx`, `cinematicData.ts`. |
| Wayfinding | The interactive map and minimap already draw the Observatory landmark. The interactive map has a separate list for discovered viewpoint diamonds and currently omits this particular ID. Use the existing landmark pin and a short Journal lead. A second pin, automatic waypoint, or fog reveal is unnecessary for the first slice. `InteractiveWorldMap.tsx`, `MiniMap.tsx`. |
| Renderer scope | The site's X/Z projects to legacy grid `(1200, −542.86)`. Cloudspire belongs to the expanded 3D world and has no playable site in the 2D grid. The optional expedition should launch only in 3D. Preserve the save position format and existing renderer behavior. `WorldCoords.ts`, `TopDownForestWorld.tsx`. |

The earlier [Cloudspire capture](../tideline-audit/screenshots/cloudspire.png) shows the region and the Observatory prompt at the expected coordinate, with the camera facing the hillside. It does not confirm instrument placement, camera clearance or present-day performance. Phase 6 Stage 4C QA describes the terrace and panorama. Confirm a candidate station location on the current build before accepting a fixed transform. [Historical stage QA](PHASE6_STAGE4C_QA_RESULTS.md)

## 3. Interaction and puzzle design

### Player flow

1. After Chapter 2 completion, the existing Observatory discovery or a nearby field note points to the surveying instrument. A player arriving early can still explore and use the panorama. They see a neutral station label without the chart or its clues.
2. Close to the station, **Inspect survey instrument** opens a small, dismissible panel. The player can read the two survey marks and compare the record that cites the armillary reference. Provide a top-down diagram synchronized with the in-world device.
3. Select mirror A or B and rotate it one detent clockwise or counterclockwise. Show the outgoing beam segment immediately, with text and icons such as **Mirror B reached** and **Receiver lit**. One player can complete the puzzle with keyboard or touch. No timer, weather condition, collectible prerequisite beyond the story gate, or need to aim the camera precisely.
4. Escape or **Back** closes the panel and restores focus and movement. **Reset alignment** restores the starting angles before recording, with clear feedback. Leaving the terrace or reloading preserves angles already saved. Pause gameplay controls while the panel is active using the existing modal-lock path. A later visit can reopen the chart after recording.

Place a real button for each action. One key press or pointer activation must dispatch one action. Respect 44–48 CSS pixel targets, subtitles/reduced motion preferences, high-contrast text, and non-color feedback. Mirror clues explain the normal and offer partial guidance. They should leave the player to determine the final angles.

### Optical model

Use a small, deterministic TypeScript evaluator for a horizontal instrument plane, independent of scene meshes, camera, Rapier and graphics quality. A ray begins at a fixed emitter with a fixed direction. Intersect finite mirror segments and a finite receiver using a consistent nearest-forward-hit rule. At a mirror, reflect the normalized incident direction **I** about the unit surface normal **N** with `R = I − 2(I·N)N`. Terminate a grazing or parallel hit, advance the origin by a small epsilon after reflection, and cap at two bounces. Draw exactly the returned segments. Include the board edge or authored blocker boundaries in the model if they visibly stop a ray.

Use two-sided mirrors in the first slice, with eight detents over a half-turn in 22.5° steps. Treat opposite normals as the same optical orientation. Verify the intended route is **emitter → mirror A → mirror B → receiver**, with no direct, one-bounce or reversed-order solution. At layout review, enumerate all 64 detent pairs and confirm a unique solution and at least one reachable first-success state where A lights B but B misses the receiver.

| Design fixture in board-local units | Position |
|---|---|
| Emitter, initially pointing along +u | `(−3, −1)` |
| Mirror A | `(−1, −1)` |
| Mirror B | `(−1, 2)` |
| Receiver | `(1, 4)` |

With normals measured from +u toward +v, A at 135° turns +u into +v. B at 157.5° turns +v toward the +u/+v diagonal and reaches the receiver. Both are representable by the detents. This example establishes that the mechanic fits the proposed input model. Finite hit tolerances, edge behavior, clue language and layout uniqueness still need the milestone tests. These are board coordinates and do not move the Observatory or change world coordinates.

### Integration with existing interaction and puzzle systems

- **Use the forest's interaction owner.** `PlayerController.tsx` dispatches keyboard interaction to `ForestWorld3D.tsx`. The current forest handler prioritizes a mission site, then a viewpoint. The touch virtual E path currently handles the mission site directly, while the viewpoint toast has its own click handler. Route the new button, keyboard and touch through the same station action with checks for active world, range, eligibility and modal/cinematic lock. When both Observatory actions are available, E and touch interact target the station and a separately labeled **Survey panorama** button keeps the cinematic accessible. Preserve normal Observatory and Crown behavior outside the station’s close range.
- **Use the existing puzzle presentation patterns.** `PuzzleBoard.tsx` supplies examples for hints, reset and a touch-scrollable panel, and the Aqueduct supplies a tested state-change and retention pattern. The water board and `puzzleLogic.ts` are tile-routing-specific. Use a compact optics panel driven by the optics evaluator. Keep the overworld mounted and use the forest's modal lock. No new numbered location, route, dungeon or separate scene is required.
- **Feedback and reveal share the optical result.** The evaluator should return the hit chain, beam segments and status. The UI may animate a mirror turning, but the next solved state is evaluated from its committed detent. Graphics settings, effects or prompt visibility cannot change the answer.

## 4. Reveal, Journal and save contract

| Player-visible state | Definition and action |
|---|---|
| Undiscovered | The existing panorama and Observatory entry are available independently of this expedition. Its new result is absent from Discoveries until recorded. A neutral expedition lead may appear after eligibility. |
| Aligning | The panel displays current angles and the traced beam. After an unsuccessful adjustment the shutter stays closed. Neither partial alignment nor proximity grants an entry. |
| Chart visible | The receiver lights, the shutter slides aside, and the fixed etched chart becomes visible in the cabinet. Use a brief motion with an immediate reduced-motion equivalent. Show **Record survey chart** in the panel and allow the same action when the instrument is reopened. Before recording, changing or resetting an angle may close the cabinet. |
| Recorded | A single action records the observation and gives an inline confirmation or a restrained discovery cue. The recorded chart stays readable at the station and in the Journal. Preserve the successful alignment or restore the open presentation from the recorded state on reload. |

**Physical presentation.** Keep the chart at the instrument rather than inside new traversable geometry. Use depth-tested beam strips or cylinders with unlit materials so the path reads with shadow, bloom or fog settings reduced. The top-down diagram provides the same path and textual status when the camera or lighting obscures the outdoor device. A fixed stone holder, an animated shallow shutter, and an etched plane are sufficient. Do not rely on rendered photons, computed shadows or visibility pixels to trigger discovery.

**Journal entry.** Use `CODEX_ENTRIES` and the existing **Discoveries** tab in `QuestJournal.tsx`, which reads `storyState.unlockedCodexIds`. Proposed entry ID `codex_silent_meridian_chart`, title **The Silent Meridian Survey Chart**, location **Cloudspire Ridge · Celestial Observatory**. The recorded entry shows a high-contrast thumbnail or inline schematic plus a written description. The player-facing text distinguishes (1) the physical mark observed, (2) the bearing inferred from the record, and (3) the still-unconfirmed destination. Link back to the Observatory via existing map navigation if the route is clear. Use Chapter 3 as optional discovery metadata. The Journal displays these cards by category and unlock ID, so this metadata does not grant or gate the chapter. Omit only the new chart card before recording, since the Journal otherwise renders a generic locked card for every entry. A stable discovery ID makes recording and replay idempotent without an XP grant, relic, Journal tab or inventory item.

**State and persistence.** Keep the existing `tideline_forest_save_v2` key and v4 reader. Propose an optional `silentMeridian` record holding validated integer detents A/B in 0–7. The presence of `codex_silent_meridian_chart` in the saved Codex list is the authoritative recorded state. For unrecorded entries, derive the open shutter from the validated angles. Missing or invalid angles fall back to authored defaults without disturbing existing saves or an already recorded chart. Transient camera, panel, focused control, beam geometry and animation progress stay out of saves. Save detents and Codex state through the App's existing debounced payload and page lifecycle flush. Verify immediate leave/reload after recording rather than assuming the debounce is sufficient. Test v1–v4 fixtures. A downgrade to the current build may discard the optional station angles on its next save because App constructs a new payload from known fields. Document and test this case if downgrade support is expected. The first slice adds no new `activeScreen` and stores no new player position.

The 2D forest currently renders a Journal without passing the shared story state. The first slice should advertise the lead and record in the 3D Journal. If cross-renderer Codex visibility is required for this release, define it as a separately tested requirement rather than implying that 2D supports the Observatory.

## 5. Chapter 3 continuity and narrative review

- **Current mainline.** Chapter 2's Sigil memory, *The Rivers Beneath*, points south to the **Silent Reservoir beneath the Forgotten Ruins**. Aqueduct reward handling unlocks the third location, and the surface-return story event makes Chapter 3 available. Existing-save reconciliation can also infer the unlock from Aqueduct progress. **Heart of the Primeval Cistern** is already the Chapter 3 title and Reservoir quest. The Reservoir has a general water board and no dedicated Chapter 3 interior in the reviewed source. `App.tsx`, `storyManager.ts`, `storyData.ts`, `questData.ts`.
- **Optional timing.** Make the optics station available after Chapter 2 is completed and Chapter 3 is available or further along. Use chapter availability/completion and keep prior Observatory discovery valid. The current chapter pointer is not a reliable eligibility predicate. A pre-Aqueduct visit, replay, or refusal to visit the Observatory never changes access to the Reservoir. The chart may corroborate that the Aqualith surveys mapped the valley's engineering network. It should point toward a distinct survey site or an unresolved bearing, leaving the Reservoir clue, reward and significance intact. Observatory architecture and rainfall observation already fit this framing.
- **Confirmed story side effect.** The Observatory currently calls `ancient_site_discovered` on approach and on inspection. A read-only probe drove the existing Chapter 2 events to an available Chapter 3, then submitted that event with the existing Observatory Codex ID. The entry unlocked and Chapter 3 stayed available, but `currentChapterId` moved from `chapter_2` to `chapter_1`. In the implementation, give the Observatory discovery and chart claim chapter-neutral outcomes that unlock their own Codex IDs. Preserve the original viewpoint discovery and panorama. Avoid routing this expedition through `completeQuest` or broad chapter migration logic. Regression checks should compare chapter and quest states to the same starting save through reload.
- **Observed fact vs interpretation.** Show what the player sees on the chart before stating what it suggests. The equal-angle rule is factual optics. The chart, survey crew and destination are fictional Aqualith history. An ambiguous destination is a clue, leaving confirmation to later story content. Be consistent with the master plan's source and cultural boundaries.

## 6. Reuse, risks and performance gates

| System or asset | Reuse and constraint |
|---|---|
| Observatory, columns, basin and armillary | Reuse the existing cluster and mossy stone material. The two existing torus rings remain part of the landscape. Use small procedural mirror holders and shutter geometry plus original chart lettering. Consider the existing column, basin, and stone textures only if they fit the scale. Follow `ASSET_ATTRIBUTIONS.md` for provenance. |
| Three.js/R3F lighting | `AncientRuins.tsx` keeps a four-slot nearby point-light pool, with local culling and shadow transitions. `ForestAtmosphere.tsx` makes bloom and AO preset-dependent. Use an unlit beam, emissive receiver and chart cues. Keep the pool size fixed and check the new objects against the parent’s blanket near-landmark shadow traversal. |
| Reflection precedent | `ForestWater.tsx` uses GLSL `reflect`, perturbed normals, Fresnel and a preset-dependent tint for appearance. This demonstrates visual reflection. Use the pure optics evaluator for gameplay. No planar reflection camera, render target, cube-map refresh, physics body per moving mirror, or additional postprocessing is needed. |
| Renderer and assets | Reuse the existing Canvas, asset cache and terrain anchor. Limit the render work to the Observatory's visible area and dispose of local geometry/materials on unmount. Reuse buffers and recompute the ray only on changed angles, with minimal animation work for the reveal. |
| Progress and feedback | Reuse the map landmark, Journal/Codex, save payload, settings, and existing discovery sound only if it is a restrained cue. Avoid duplicating quest or reward paths. |

| Risk | Gate before accepting the implementation |
|---|---|
| Prompt collision or wrong action | Validate the station and viewpoint priority from both trail directions, the proximity boundary, and the nearby Crown overlap. Ensure the app cannot open two overlays at once. Test keyboard, in-world button and touch E against one action path. |
| Geometry obstruction or poor camera angle | Walk around the station, past the central rings, between existing columns and toward the Crown. Verify the explorer cannot become trapped behind the cabinet and the chart remains reachable. Preserve the existing landform and viewpoint coverage. |
| Inconsistent optics or confusing feedback | Enumerate detents, reject degenerate and wrong-order paths, and verify visual segments against the rule evaluator. Test on Low, in rain, and with reduced motion. Accept a labeled schematic and text statuses as equivalent feedback for color and motion. |
| Duplicate/lost survey entries or story regression | Test before Chapter 2, after return, with an already discovered Observatory, with partial alignment on reload, immediate reload after chart claim, re-entry and repeated recording. Check XP, relics, the Reservoir quest, chapter states, and existing Aqueduct saves. |
| Increased rendering cost | Propose a Low-preset budget of at most **12 incremental main-view draws** near the station, **zero new passes, shadow-casting puzzle objects or active lights**, and no station draws once culled. Compare warmed same-camera, same-preset runs with and without the feature. Record CPU/GPU frame time where measurable, p95/p99, long-frame count and draw calls. Measure on representative hardware before accepting a frame-time budget. |

Phase 6 Stage 5 historical results report 40 FPS for a Cloudspire Medium run on integrated graphics and 10–15 FPS 1% lows across the six-region suite. They do not measure this proposal or the accepted Phase 2 build. Use the existing frame metrics and Low preset for a like-for-like comparison. Check the profiler's draw-count semantics under postprocessing before applying a budget beyond Low. [Historical performance evidence](PHASE6_STAGE5_QA_RESULTS.md)

## 7. Implementation milestones and acceptance tests

| Milestone | Work | Acceptance evidence |
|---|---|---|
| **M0 — Design and placement** | Approve the optional story gate, chart copy, cabinet reveal and retained panorama. Mark a candidate station footprint and sketch the main approach, column clearance and view. Verify the 3D-only scope and Journal behavior. | Baseline walkthrough from Hollow Peak through the terrace to the Crown, including a repeat visit and panorama. The selected footprint fits existing walkable terrain, camera clearance and interaction range. Creator approves wording and physical scope. |
| **M1 — Optics slice** | Implement the local detent state, pure tracing and status, plus labeled two-mirror controls, reset and diagram. Keep the water solver untouched. | Unit tests for normalized reflection, finite hit/miss and tangency, epsilon, bounce limit, nearest blocker, route order and all 64 states. Test reset, exact solution, A-only partial feedback, and keyboard/tap parity. |
| **M2 — Site and reveal** | Integrate the station into the Observatory, route its interaction, add lightweight beam geometry, receiver, shutter and etched chart. Handle close and focus restoration. | Browser walkthrough opens the station rather than the panorama at close range, preserves the panorama at its own prompt, and completes the optics route via keyboard and touch. Closed shutter for wrong paths, visible chart for correct path, readable on Low and reduced motion, plus unobstructed landmark traversal. |
| **M3 — Story and persistence** | Add chart content and a chapter-neutral unlock, persist validated angles, derive the permanent reveal from the recorded Codex ID. Keep existing Observatory catalog and Cinematic IDs. | Synthetic saves for fresh, legacy v1–v4 and invalid detents. Test Observatory on pre- and post-Aqueduct saves, partial alignment after reload, chart reveals but remains unrecorded, record once, immediate reload, repeat claim, and verify Journal art and text. Confirm Reservoir access, quest rewards, chapter state and Aqueduct checkpoint data match the corresponding unchanged paths. |
| **M4 — Regression and device gate** | Validate the existing routes and the new expedition together. Profile the site open and closed and capture a short evidence run. | `npm run build`, `./node_modules/.bin/tsc -b --force`, `npm run lint`, existing Node suites and new optics/save tests pass. Run `test-aqueduct-browser.mjs` plus the existing responsive suite and a new station browser journey. Check 360×640, 390×844, 768×1024, 1024×768, and 1440×900. Add physical-device validation for input and performance where available. Report emulation separately. |

**Estimate** — 5–9 developer days for one station, one board, one chart and one discovery entry, including testing. Art, scripting for future expeditions, multi-world travel, and a walkable interior would require separate estimates.

## Recommendation — READY WITH CHANGES

The current terrain, input, R3F rendering and Journal are sufficient for a small optics slice. Approve the revised brief with **a distinct, close-range optics action, a cabinet reveal on the existing terrace, a chapter-neutral chart entry and an optional post-Aqueduct gate**. Settle the exact footprint and chart wording at M0. These changes address the observed chapter-pointer side effect and prevent the new expedition from competing with the Silent Reservoir.

No implementation was started as part of this review.
