import { ThresholdDialog } from './ThresholdPanel'
import { THRESHOLD_PATHS } from '../../game/threshold/thresholdMap2D'
import {
  getThresholdTargets, LOCAL_HEIGHT, LOCAL_WIDTH, THRESHOLD_STATIONS, THRESHOLD_STATION_IDS, toThresholdMap,
} from '../../game/threshold/thresholdWorld'
import type { ThresholdProgress } from '../../game/threshold/thresholdProgress'

export default function ThresholdRouteMap({
  progress, southernTarget, player, onClose, onOpenMap,
}: {
  progress: ThresholdProgress
  southernTarget?: 'catacombs' | 'sanctuary'
  player: { x: number; y: number }
  onClose: () => void
  onOpenMap: () => void
}) {
  const targets = getThresholdTargets(progress, southernTarget)
  return (
    <ThresholdDialog title="Abyssal Wilds field map" onClose={onClose}>
      <svg className="threshold-field-map" viewBox={`0 0 ${LOCAL_WIDTH} ${LOCAL_HEIGHT}`} role="img" aria-label="Walkable southern trails, current position and marked stations">
        {THRESHOLD_PATHS.map((path) => (
          <polyline key={String(path[0])} fill="none" stroke="#7b8d70" strokeWidth={18}
            points={path.map(([x, z]) => {
              const point = toThresholdMap(x, z)
              return `${point.x},${point.y}`
            }).join(' ')}
          />
        ))}
        {THRESHOLD_STATION_IDS.map((id) => {
          const mark = THRESHOLD_STATIONS[id]
          const { x, y } = toThresholdMap(mark.position.x, mark.position.z)
          return <g key={id}>
            <circle cx={x} cy={y} r={12} fill={targets.includes(id) ? '#aff3bb' : '#c5b881'} />
            <text x={x + 18} y={y - 13} fill="#f5f7e7" fontSize={27} paintOrder="stroke" strokeWidth={6} stroke="#101d17">{mark.name}</text>
          </g>
        })}
        <circle cx={player.x} cy={player.y} r={9} fill="#f7cc66" stroke="#152b1c" strokeWidth={3} />
      </svg>
      <p className="threshold-lock">Gold dot · Your position</p>
      <ul aria-label="Current destinations">
        {targets.map((id) => <li key={id}>{THRESHOLD_STATIONS[id].name}</li>)}
      </ul>
      <div className="threshold-actions">
        <button type="button" className="primary-button" onClick={onClose}>Return to exploration</button>
        <button type="button" className="secondary-button" onClick={onOpenMap}>Open Expedition Map</button>
      </div>
    </ThresholdDialog>
  )
}
