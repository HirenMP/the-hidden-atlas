import type { TileRotation } from '../puzzleTypes.ts'

export type AqueductStageId =
  | 'descent'
  | 'distribution_hall'
  | 'western_valves'
  | 'eastern_pressure'
  | 'master_console'
  | 'sanctum_unlocked'
  | 'completed'

export type AqueductCheckpointId =
  | 'staircase_top'
  | 'distribution_hall'
  | 'west_chamber'
  | 'east_chamber'
  | 'master_console'
  | 'relic_sanctum'

export type MechanismKind =
  | 'valve'
  | 'wheel'
  | 'lever'
  | 'pressure_gate'
  | 'stone_gate'
  | 'console'

export interface MechanismRecord {
  id: string
  kind: MechanismKind
  position: [number, number, number]
  interactionRadius: number
  currentState: number | boolean
  targetState: number | boolean
  animationState: 'idle' | 'animating' | 'complete' | 'locked'
  dependencies: string[]
  persisted: boolean
}

export interface AqueductMissionSaveData {
  entered: boolean
  stage: AqueductStageId
  checkpointId: AqueductCheckpointId
  westValves: [number, number, number]
  westRestored: boolean
  eastPressures: [number, number, number]
  eastRestored: boolean
  masterPuzzleRotations?: Record<string, TileRotation>
  masterPuzzleSolved: boolean
  masterActivated: boolean
  sanctumGateOpen: boolean
  relicCollected: boolean
  readInscriptions: string[]
  hintLevel: number
}

export const WEST_VALVE_TARGET: readonly [number, number, number] = [1, 2, 1]
export const EAST_PRESSURE_TARGET: readonly [number, number, number] = [2, 3, 1]

export const AQUEDUCT_CHECKPOINT_SPAWNS: Record<AqueductCheckpointId, [number, number, number]> = {
  staircase_top: [0, 5.4, 28],
  distribution_hall: [0, 0.5, 4],
  west_chamber: [-22, 0.5, 0],
  east_chamber: [21, 0.5, 0],
  master_console: [0, 0.85, -18],
  relic_sanctum: [0, 1.0, -35],
}

export function createInitialAqueductSaveData(): AqueductMissionSaveData {
  return {
    entered: false,
    stage: 'descent',
    checkpointId: 'staircase_top',
    westValves: [0, 0, 0],
    westRestored: false,
    eastPressures: [1, 1, 1],
    eastRestored: false,
    masterPuzzleSolved: false,
    masterActivated: false,
    sanctumGateOpen: false,
    relicCollected: false,
    readInscriptions: [],
    hintLevel: 0,
  }
}

export function isWestValveSolved(valves: readonly [number, number, number]): boolean {
  return (
    valves[0] === WEST_VALVE_TARGET[0] &&
    valves[1] === WEST_VALVE_TARGET[1] &&
    valves[2] === WEST_VALVE_TARGET[2]
  )
}

export function isEastPressureSolved(pressures: readonly [number, number, number]): boolean {
  return (
    pressures[0] === EAST_PRESSURE_TARGET[0] &&
    pressures[1] === EAST_PRESSURE_TARGET[1] &&
    pressures[2] === EAST_PRESSURE_TARGET[2]
  )
}

export function canActivateMasterControl(state: AqueductMissionSaveData): boolean {
  return state.westRestored && state.eastRestored
}

export function canCollectAqueductRelic(state: AqueductMissionSaveData): boolean {
  return state.westRestored && state.eastRestored && state.masterActivated && state.sanctumGateOpen
}

const VALID_STAGES: AqueductStageId[] = [
  'descent',
  'distribution_hall',
  'western_valves',
  'eastern_pressure',
  'master_console',
  'sanctum_unlocked',
  'completed',
]

const VALID_CHECKPOINTS: AqueductCheckpointId[] = [
  'staircase_top',
  'distribution_hall',
  'west_chamber',
  'east_chamber',
  'master_console',
  'relic_sanctum',
]

export function sanitizeAqueductSaveData(raw: unknown): AqueductMissionSaveData {
  const base = createInitialAqueductSaveData()
  if (!raw || typeof raw !== 'object') return base
  const c = raw as Partial<AqueductMissionSaveData>

  const readNotch = (value: unknown, fallback: number) => {
    const number = typeof value === 'number' || typeof value === 'string' ? Number(value) : NaN
    return Number.isFinite(number) ? Math.floor(number) : fallback
  }
  const westNotch = (value: unknown) => ((readNotch(value, 0) % 4) + 4) % 4
  const eastNotch = (value: unknown) => Math.min(3, Math.max(1, readNotch(value, 1)))

  const westValves: [number, number, number] =
    Array.isArray(c.westValves) && c.westValves.length === 3
      ? [
          westNotch(c.westValves[0]),
          westNotch(c.westValves[1]),
          westNotch(c.westValves[2]),
        ]
      : base.westValves

  const eastPressures: [number, number, number] =
    Array.isArray(c.eastPressures) && c.eastPressures.length === 3
      ? [
          eastNotch(c.eastPressures[0]),
          eastNotch(c.eastPressures[1]),
          eastNotch(c.eastPressures[2]),
        ]
      : base.eastPressures

  const westRestored = (c.westRestored === true) || isWestValveSolved(westValves)
  const eastRestored = (c.eastRestored === true) || isEastPressureSolved(eastPressures)
  const masterPuzzleSolved = (c.masterPuzzleSolved === true) && westRestored && eastRestored
  const masterActivated = (c.masterActivated === true) && masterPuzzleSolved
  // Activation and opening the gate are committed together in the mission.
  const sanctumGateOpen = masterActivated
  const relicCollected = (c.relicCollected === true) && sanctumGateOpen

  const entered = c.entered === true
  let checkpointId = c.checkpointId && VALID_CHECKPOINTS.includes(c.checkpointId)
    ? c.checkpointId
    : base.checkpointId
  if (!entered) checkpointId = base.checkpointId
  if (checkpointId === 'relic_sanctum' && !sanctumGateOpen) checkpointId = 'master_console'

  let stage = c.stage && VALID_STAGES.includes(c.stage) ? c.stage : base.stage
  if (!entered) stage = base.stage
  else if (relicCollected) stage = 'completed'
  else if (sanctumGateOpen) stage = 'sanctum_unlocked'
  else if (westRestored && eastRestored) stage = 'master_console'
  else if (westRestored) stage = 'eastern_pressure'
  else if (eastRestored) stage = 'western_valves'
  else if (stage === 'master_console' || stage === 'sanctum_unlocked' || stage === 'completed') {
    stage = checkpointId === 'staircase_top' ? 'descent' : 'distribution_hall'
  }

  const rotations = c.masterPuzzleRotations
  const masterPuzzleRotations = rotations && typeof rotations === 'object' && !Array.isArray(rotations)
    ? Object.fromEntries(Object.entries(rotations).filter(([, value]) =>
        value === 0 || value === 1 || value === 2 || value === 3
      ))
    : undefined

  return {
    entered,
    stage,
    checkpointId,
    masterPuzzleRotations,
    westValves,
    westRestored,
    eastPressures,
    eastRestored,
    masterPuzzleSolved,
    masterActivated,
    sanctumGateOpen,
    relicCollected,
    readInscriptions: Array.isArray(c.readInscriptions)
      ? c.readInscriptions.filter((x): x is string => typeof x === 'string')
      : [],
    hintLevel:
      !relicCollected && typeof c.hintLevel === 'number' && Number.isFinite(c.hintLevel)
        ? Math.min(3, Math.max(0, Math.floor(c.hintLevel)))
        : 0,
  }
}

export function deriveAqueductObjective(state: AqueductMissionSaveData): string {
  if (!state.entered || state.stage === 'descent') {
    return 'Descend the ancient staircase into the Whispering Aqueduct complex'
  }
  if (!state.westRestored && !state.eastRestored) {
    return 'Inspect the Distribution Hall and restore both Western & Eastern branches'
  }
  if (!state.westRestored) {
    return 'Restore the Western Valve Chamber'
  }
  if (!state.eastRestored) {
    return 'Restore the Eastern Pressure Chamber'
  }
  if (!state.masterActivated) {
    return 'Operate the Master Control Console in the southern chamber'
  }
  if (!state.relicCollected) {
    return 'Enter the Relic Sanctum and recover the Aqualith Current Sigil'
  }
  return 'Return north up the staircase to the Shadow Thicket surface'
}

export function getProgressiveHintText(
  state: AqueductMissionSaveData,
  tier: number
): string {
  if (tier <= 0 || state.relicCollected) return ''
  if (!state.westRestored) {
    if (tier === 1) {
      return 'Hint I: Look to the Western Chamber where three towering bronze-bound wheels regulate the mountain intake.'
    }
    if (tier === 2) {
      return 'Hint II: Read the Valve Harmonic Tablet near the Western entrance—each wheel cycles from notch 0 through notch 3.'
    }
    return 'Hint III: Set Intake Wheel 1 to Notch I (1), Split Weir Wheel 2 to Notch II (2), and Chasm Seal Wheel 3 to Notch I (1).'
  }
  if (!state.eastRestored) {
    if (tier === 1) {
      return 'Hint I: Cross into the Eastern Pressure Chamber across the stone walkway and inspect the three rising cistern gauges.'
    }
    if (tier === 2) {
      return 'Hint II: Each pressure pillar cycles between Low (1), Medium (2), and High (3). The Hydrostatic Tablet describes their balance.'
    }
    return 'Hint III: Calibrate Cistern 1 to Medium (2), Central Spire 2 to High (3), and South Weir 3 to Low (1) so their head sums to 6.'
  }
  if (!state.masterActivated) {
    if (tier === 1) {
      return 'Hint I: Both hydraulic branches are active—head south from the Distribution Hall toward the Master Control Console.'
    }
    if (tier === 2) {
      return 'Hint II: Approach the glowing dais at the south end of the hall and press [E] to align the conduit distributor.'
    }
    return 'Hint III: Rotate the conduit tiles until an unbroken flow connects the upper intake to the Sanctum Seal below.'
  }
  if (!state.relicCollected) {
    return 'Hint: The Sanctum Gate is open to the south—claim the Aqualith Current Sigil from the central pedestal.'
  }
  return ''
}
