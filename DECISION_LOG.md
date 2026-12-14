# Decision Log

Maintained per `PROJECT_MASTER_PLAN.md` §16.3. Newest first.

## D-001 — Rename the product to "The Hidden Atlas"

| Field | Value |
|---|---|
| Date | 14 December 2026 |
| Status | **APPROVED** (name approved by the project owner; implemented on branch `design/brand-and-home`, not yet merged) |
| Decision | The product, formerly the working title **TIDELINE**, is now **The Hidden Atlas**. |
| Reason | TIDELINE implied a water-only game. The approved direction is a global adventure of exploration, archaeology, science, engineering, geography, history, culture and mystery. "Atlas" carries maps, collected knowledge and a world that keeps unfolding; "Hidden" carries mystery and discovery. |
| Alternatives considered | Echoes of Earth; AEON: The Lost Worlds; The Hidden Archive; Origins: Beyond the Unknown (all listed in the original §1.1; none approved). |
| Applies to | Browser title, favicon, Adventure Home, shared header (`GameHeader`), app footer, current project documentation. |
| Explicitly **not** renamed | Save key `tideline_forest_save_v2`, the `tideline_renderer_mode` preference, Web Lock identifiers, internal mission/quest/site identifiers, progression data, the npm package name (`tideline`), TypeScript type names such as `TidelineSaveData`, `[Tideline SaveSystem]` console prefixes, file names such as `TIDELINE_COMPLETE_*.md`. Renaming persisted identifiers would orphan existing saves and would conflict with parallel save-integrity work. |
| Historical documents | Phase reports, QA results and handoff notes keep the TIDELINE name as a record. |
| Consequences | Two names coexist in the codebase on purpose. Any future persisted-key rename needs a migration decision of its own. Chapter-level user-facing strings inside the 3D world/story data were **not** audited in this task (see the implementation report). |
| Approver | Project owner (requested in the Brand, Art Direction & UI/UX assignment). |

## D-002 — Visual identity: "illustrated field atlas" (SUPERSEDED by D-004)

| Field | Value |
|---|---|
| Date | 14 December 2026 |
| Status | **SUPERSEDED** by D-004 (was implemented as the first UI slice, then revised) |
| Decision | Adopt the design language documented in `UI_DESIGN_SYSTEM.md`: ink-teal night, parchment paper, brass line-work, serif display type, engraved line icons, original SVG/CSS illustration. Tokens are namespaced `--atlas-*`, with a per-region theme layer. |
| Reason | Distinct from the legacy neon/glass HUD tokens and from SaaS defaults; supports many regions via the region layer without every continent looking identical. |
| Alternatives considered | Re-skinning the legacy neon-cyan tokens (rejected: conflicts with the brief); using the existing Forgotten Valley raster as the home backdrop (rejected: unresolved licensing). |
| Consequences | The legacy `--neon-*` / `--cyber-*` tokens and in-world HUD are untouched and will look different from the new home until later UI tasks migrate them. |

## D-003 — Forgotten Valley illustration retired from the Adventure Home

| Field | Value |
|---|---|
| Date | 14 December 2026 |
| Status | **IMPLEMENTED** on the design branch |
| Decision | The home screen no longer imports `src/assets/environments/forgotten-valley.png`. The file is left in place (not deleted, not replaced). |
| Reason | The owner reported unresolved licensing concerns for that illustration. |
| Consequences | Other screens that may still reference it were not audited. A licensing decision is still needed before the file is shipped anywhere. |

## D-004 — Art direction: grounded cinematic realism

| Field | Value |
|---|---|
| Date | 14 December 2026 |
| Status | **APPROVED direction** (requested by the project owner); first implementation on the Adventure Home; uncommitted |
| Decision | The Hidden Atlas targets believable, cinematic environments and authentic expedition interfaces (physical notebooks, survey maps, photographs, instruments). Flat vector landscapes, parchment-as-default, ornamental compass motifs and glow effects are retired. `VISUAL_DIRECTION.md` defines targets; `UI_DESIGN_SYSTEM.md` v0.2 defines UI rules. |
| References | Uncharted 4, Indiana Jones and the Great Circle, Shadow of the Tomb Raider, Red Dead Redemption 2, Myst — as inspiration for tone and craft only; no assets or designs copied. |
| Reason | Matches the master plan's wonder, scientific curiosity and quiet mystery with a more immersive, adult tone than the first (illustrated) pass. |
| Alternatives considered | Keep the illustrated atlas look (rejected by owner); licensed photo/key-art now (blocked: no verified-licence imagery available in the repo). |
| Consequences | The Home uses a **temporary procedural establishing shot** (original code, zero image files) that is *not* final-quality art; a real key-art plate is a documented required asset. Tokens gained a film/field layer; paper tokens remain for documents only. The legacy HUD and 3D scenes are unchanged and will look different until later tasks. Brand mark kept, de-emphasised. |
| Approver | Project owner |

## D-005 — AI-generated artwork permitted, with provenance and honesty limits

| Field | Value |
|---|---|
| Date | 14 December 2026 |
| Status | **APPROVED** by the project owner |
| Decision | AI-generated artwork may be used for original fictional key art, loading screens, environment concepts and location illustrations, subject to applicable usage rights and documented provenance. It must not be presented as authentic historical photographs, archaeological evidence, or verified depictions of real cultural traditions. |
| Reason | Realistic key art is the main gap in the approved cinematic direction (D-004) and no verified-licence photography exists in the repository. |
| Alternatives considered | Commissioned art; engine renders; CC0 photography (all still preferred where practical; this decision removes the block, not the preference). |
| Consequences | Each generated asset needs a register entry in `ASSET_ATTRIBUTIONS.md` (tool/version, date, brief, references, terms snapshot, approver). In-game documents that are fiction stay framed as fiction. The procedural Home background (`cinematicScene.ts`) remains an explicitly **temporary** placeholder and will not be refined further; it is replaced when approved key art exists. |
| Approver | Project owner |
