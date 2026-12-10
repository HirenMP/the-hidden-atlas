# TIDELINE — HYDRAULIC MECHANISM ARCHITECTURE

**Files:** `src/game/temple/aqueductTypes.ts`, `src/game/temple/HydraulicMechanisms.tsx`, `src/game/temple/WhisperingAqueductTemple3D.tsx`, `src/game/save/saveManager.ts`

---

## 1. Strongly Typed State Machine (`aqueductTypes.ts`)

- **`AqueductMissionSaveData`** persists inside `tideline_forest_save_v2.aqueductTemple` (`SAVE_VERSION = 4` preserved):
  - `entered`, `stage` (`descent | distribution_hall | western_valves | eastern_pressure | master_console | sanctum_unlocked | completed`)
  - `checkpointId` (`staircase_top | distribution_hall | west_chamber | east_chamber | master_console | relic_sanctum`)
  - `westValves: [number, number, number]` (`WEST_VALVE_TARGET = [1, 2, 1]`), `westRestored`
  - `eastPressures: [number, number, number]` (`EAST_PRESSURE_TARGET = [2, 3, 1]`), `eastRestored`
  - `masterPuzzleSolved`, `masterActivated`, `sanctumGateOpen`, `relicCollected`, `readInscriptions`, `hintLevel`
- **Sanitization & Dependency Guards:**
  - `sanitizeAqueductSaveData` validates and clamps all loaded fields on `loadGame()`.
  - `canActivateMasterControl` strictly enforces `westRestored && eastRestored`.
  - `canCollectAqueductRelic` strictly enforces `westRestored && eastRestored && masterActivated && sanctumGateOpen`.
  - `lastInteractAtRef` (`180ms` debounce) prevents duplicate `[E]` triggers during animation transitions.

---

## 2. Reusable 3D Mechanism Components (`HydraulicMechanisms.tsx`)

| Component | Behavior & Physics |
|---|---|
| `RotatingValveWheel` | Spoked bronze/stone wheel on `CylinderCollider` plinth; smoothly lerps `90°` per notch and spins continuously once branch restored. |
| `PressureSluiceColumn` | Cistern frame with rising luminous core, moving bronze ring, and 3-pip measure indicator (`1 Low / 2 Med / 3 High`). |
| `MovableCounterweightPlatform` | Static flush `CuboidCollider` walkway (`-0.25m`) with animated visual counterweight slab gliding cleanly into bridge lock without physics jitter. |
| `SlidingStoneGate` | `CuboidCollider` blocks passage while `!isOpen`; slides upward `4.8m` and removes collider upon activation. |
| `AqueductWaterNetwork` | Animated pulsing water strips across West (`-34..-1.5`), East (`+1.5..+34`), and Master/Sanctum (`z: 0..-44`) channels. |
