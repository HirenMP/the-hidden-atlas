# TIDELINE — PHASE 7A MISSION DESIGN: THE WHISPERING AQUEDUCT

**Chapter:** Chapter 2 — *Whispers Across the Chasm*  
**Quest ID:** `quest_whispering_aqueduct` (`site_whispering_aqueduct`)  
**Relic:** Aqualith Current Sigil (*Prism of Still Waters*)  
**Reward:** `+500 XP` (exactly once) · Unlocks Chapter 3 (*Heart of the Primeval Cistern* / `site_silent_reservoir`)

---

## 1. Entry Requirements & Narrative Arc

- **Prerequisite:** Chapter 1 (*The Awakening of the Sluice* / `site_sunken_gate`) must be completed. Approaching `The Whispering Aqueduct` in `The Shadow Thicket` before Chapter 1 displays a contextual hydrostatic lock message in `MissionDossierDrawer.tsx` while still allowing exterior exploration.
- **Narrative Discovery:** Restoring the Whispering Aqueduct reveals that its twin mountain branches fed a vast subterranean reservoir further south beneath `The Forgotten Ruins`, while keeping the deeper cause of the Great Silence unresolved.

---

## 2. Six Interconnected Underground Chambers (`WhisperingAqueductTemple3D.tsx`)

| Area | Coordinates (3D) | Key Features & Gameplay |
|---|---|---|
| **A. Descent Staircase** | `x: -5..5, z: +30..+12, y: +4.8..0` | Monumental stone arch, smooth walkable ramp collider (`17.7°`), 10 stone treads, hanging roots, amber lanterns, `stela_chasm_sluice`, exit portal. |
| **B. Distribution Hall** | `x: -11..+11, z: -12..+12, y: 0` | Grand vaulted hub with 6 columns, dry West/East feeder channels, `stela_dual_tributaries` distribution diagram, and open access to both wings in either order. |
| **C. Western Valve Chamber** | `x: -36..-10, z: -10..+10, y: 0` | `stela_west_valves` (*Valve Harmonic Tablet*) + 3 rotating spoked bronze/stone wheels (`[1, 2, 1]` quarter-turn calibration). |
| **D. Eastern Pressure Chamber** | `x: +10..+36, z: -10..+10, y: 0` | `stela_east_pressure` (*Tablet of Hydrostatic Balance*) + movable counterweight stone platform + sliding eastern sluice gate + 3 rising cistern gauges (`[2, 3, 1]` calibration). |
| **E. Master Control Chamber** | `x: -9..+9, z: -13..-29, y: 0..+0.35` | Twin branch indicator pylons (West & East), Master Hydraulic Console (locked until both branches restored), Level 2 Conduit Routing Matrix (`PuzzleBoard`). |
| **F. Relic Sanctum** | `x: -11..+11, z: -30..-50, y: +0.3` | Sealed behind animated `SlidingStoneGate` (`z = -29.5`), `stela_aqueduct_sanctum`, glowing central water sluice, and **Aqualith Current Sigil** pedestal (`z = -42.5`). |

---

## 3. Mission HUD & Optional Progressive Hints

- Minimal top HUD tracks current objective (`deriveAqueductObjective`) and live branch status (`West Valve`, `East Pressure`, `Sanctum`).
- Optional `[Q]` / `💡 Hint` button cycles progressive tiers (`0 → 1 → 2 → 3`) without revealing solutions upfront.
- Safe `↺ Reset` button resets unsolved branches without disturbing completed chambers or unrelated saves.
