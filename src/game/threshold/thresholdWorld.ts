import {
  BLACKWATER_BASIN_POS_3D, ETERNAL_GROVE_POS_3D, FORBIDDEN_THRESHOLD_POS_3D,
  FORGOTTEN_CATACOMBS_POS_3D, LAST_SANCTUARY_POS_3D, MONOLITH_ECHOES_POS_3D,
  getTerrainHeight3D, getStreamWaterHeight3D, to2DCoords,
} from '../engine/WorldCoords.ts'
import type { ThresholdCheckpoint, ThresholdProgress, ThresholdStation } from './thresholdProgress.ts'

const point = ({ x, z }: { x: number; z: number }, dx: number, dz: number) => ({ x: x + dx, z: z + dz })

// Keep the interaction points on the approaches and clear of the authored solid meshes.
export const THRESHOLD_STATIONS = {
  approach: { position: { x: -40, z: 148 }, name: 'Southern Overflow Trail', glyph: '↟' },
  threshold: { position: point(FORBIDDEN_THRESHOLD_POS_3D, 0, -3), name: 'Forbidden Threshold', glyph: 'Ⅲ' },
  grove: { position: point(ETERNAL_GROVE_POS_3D, 3, -5), name: 'Eternal Grove', glyph: '♧' },
  blackwater: { position: point(BLACKWATER_BASIN_POS_3D, 4.6, 0), name: 'Blackwater Basin', glyph: '≋' },
  monolith: { position: point(MONOLITH_ECHOES_POS_3D, -3, -3.8), name: 'Monolith of Echoes', glyph: '◇' },
  catacombs: { position: point(FORGOTTEN_CATACOMBS_POS_3D, 0, -4), name: 'Forgotten Catacombs', glyph: '▣' },
  sanctuary: { position: point(LAST_SANCTUARY_POS_3D, 0, -8), name: 'The Last Sanctuary', glyph: '▥' },
} satisfies Record<ThresholdStation, { position: { x: number; z: number }; name: string; glyph: string }>

export const THRESHOLD_STATION_IDS = Object.keys(THRESHOLD_STATIONS) as ThresholdStation[]
export const BLACKWATER_READING_HEIGHT = getTerrainHeight3D(BLACKWATER_BASIN_POS_3D.x, BLACKWATER_BASIN_POS_3D.z) + 0.9

// This projection is for the separate local map. The old forest save grid stays unchanged.
export const LOCAL_SCALE = 6
const LOCAL_ORIGIN = { x: -128, z: 137 }
export const LOCAL_WIDTH = 1080
export const LOCAL_HEIGHT = 850
export const toThresholdMap = (x: number, z: number) => ({
  x: Math.round((x - LOCAL_ORIGIN.x) * LOCAL_SCALE),
  y: Math.round((z - LOCAL_ORIGIN.z) * LOCAL_SCALE),
})
export const fromThresholdMap = (x: number, y: number) => ({
  x: x / LOCAL_SCALE + LOCAL_ORIGIN.x,
  z: y / LOCAL_SCALE + LOCAL_ORIGIN.z,
})
export const FOREST_APPROACH_POINT = to2DCoords(-40, 148)

export function getThresholdStation(x: number, z: number, y?: number): ThresholdStation | null {
  return THRESHOLD_STATION_IDS.find((id) => {
    const pos = THRESHOLD_STATIONS[id].position
    // The spill mark is read from the raised causeway, rather than its pool.
    if (id === 'blackwater' && y !== undefined) {
      const water = getStreamWaterHeight3D(x, z)
      if (y < BLACKWATER_READING_HEIGHT - 0.42 || y < water + 0.15) return false
      return Math.abs(x - pos.x) < 2.1 && Math.abs(z - pos.z) < 1.5
    }
    return Math.hypot(pos.x - x, pos.z - z) <= (id === 'blackwater' ? 3 : 4.5)
  }) ?? null
}

export function getThresholdTargets(progress: ThresholdProgress, southernTarget: 'catacombs' | 'sanctuary' = 'catacombs'): ThresholdStation[] {
  if (progress.completed) return [southernTarget]
  if (!progress.entered) return ['threshold']
  const targets: ThresholdStation[] = []
  if (!progress.rootFeed) targets.push('grove')
  if (!progress.emergencySpill) targets.push('blackwater')
  return targets.length ? targets : ['monolith']
}

export function thresholdSpawn(checkpoint: ThresholdCheckpoint, mode: '2d' | '3d') {
  const pos = THRESHOLD_STATIONS[checkpoint].position
  // Enter Blackwater from the west bank so a reload can recross the raised causeway.
  const x = checkpoint === 'blackwater' && mode === '3d' ? BLACKWATER_BASIN_POS_3D.x - 7 : pos.x
  return mode === '3d' ? to2DCoords(x, pos.z) : toThresholdMap(x, pos.z)
}

export function getThresholdAction(station: ThresholdStation, localRoute: boolean): string {
  switch (station) {
    case 'approach': return localRoute ? 'Leave the Abyssal Wilds' : 'Follow the southern overflow'
    case 'threshold': return 'Read the Threshold plate'
    case 'grove': return 'Inspect the root feed'
    case 'blackwater': return 'Inspect the emergency spill'
    case 'monolith': return 'Inspect Sentinel Bypass'
    case 'catacombs': return 'Inspect the Catacombs entrance'
    case 'sanctuary': return 'Inspect the Last Sanctuary'
  }
}
