import { useState } from 'react'
import type { Direction, PuzzleTileData } from '../../game/puzzleTypes'
import { getTileConnections } from '../../game/puzzleLogic'
import type { TileFlow } from './puzzleFlow'

interface PuzzleTileProps {
  tile: PuzzleTileData
  row?: number
  col?: number
  onRotate: (tileId: string) => void
  outlet?: string
  describePorts?: boolean
  locked?: boolean
  waterConnected?: boolean
  /** Presentation-only flow detail, supplied after a water release. */
  flow?: TileFlow
  /** Show dead-end caps (only after a release that did not succeed). */
  showDeadEnds?: boolean
}

const EDGE: Record<Direction, { x: number; y: number; angle: number }> = {
  north: { x: 50, y: 0, angle: 270 },
  east: { x: 100, y: 50, angle: 0 },
  south: { x: 50, y: 100, angle: 90 },
  west: { x: 0, y: 50, angle: 180 },
}

const SIDE_WORD: Record<Direction, string> = {
  north: 'north',
  east: 'east',
  south: 'south',
  west: 'west',
}

const KIND_NAME: Record<PuzzleTileData['kind'], string> = {
  straight: 'straight channel',
  corner: 'corner channel',
  tee: 'junction channel',
  cross: 'crossing channel',
  source: 'spring source',
  destination: 'outlet gate',
  empty: 'empty bedrock',
}

/** Point at fraction `t` from the tile centre toward the edge. */
const along = (d: Direction, t: number) => ({
  x: 50 + (EDGE[d].x - 50) * t,
  y: 50 + (EDGE[d].y - 50) * t,
})

function Chevron({ d, inward }: { d: Direction; inward: boolean }) {
  const p = along(d, 0.66)
  const a = EDGE[d].angle + (inward ? 180 : 0)
  return (
    <polyline
      className="pipe-chevron"
      points="-4,-5 3,0 -4,5"
      transform={`translate(${p.x} ${p.y}) rotate(${a})`}
    />
  )
}

function PuzzleTile({
  tile,
  row,
  col,
  onRotate,
  outlet, describePorts, locked,
  waterConnected = false,
  flow,
  showDeadEnds = false,
}: PuzzleTileProps) {
  // Channel geometry is drawn once at rotation 0 and turned with CSS, so a rotation is a real
  // quarter-turn of the mechanism. `angle` accumulates by the shortest step (undo turns back).
  const baseConnections = getTileConnections({ ...tile, rotation: 0 })
  const openSides = getTileConnections(tile)
  const [angle, setAngle] = useState(tile.rotation * 90)
  const [lastRotation, setLastRotation] = useState(tile.rotation)
  if (lastRotation !== tile.rotation) {
    const step = (tile.rotation - lastRotation + 4) % 4
    setAngle(angle + (step === 3 ? -90 : step * 90))
    setLastRotation(tile.rotation)
  }

  const isFixed = tile.fixed === true
  const isEmpty = tile.kind === 'empty'
  const isDisabled = isFixed || isEmpty || locked
  const isMovable = !isDisabled
  const deadEnds = showDeadEnds && flow ? flow.deadEnds : []

  const state = deadEnds.length > 0 ? 'water stops at an open end' : waterConnected ? 'carrying water' : ''
  const label = isEmpty
    ? 'Empty bedrock'
    : [
        `${KIND_NAME[tile.kind]}`,
        openSides.length ? `open to the ${openSides.map((d) => SIDE_WORD[d]).join(' and ')}` : '',
        isFixed ? 'fixed in place' : 'turns clockwise',
        state,
        row !== undefined && col !== undefined ? `row ${row + 1}, column ${col + 1}` : '',
      ]
        .filter(Boolean)
        .join(', ')

  return (
    <button
      type="button"
      className={[
        'puzzle-tile',
        `tile-${tile.kind}`,
        isMovable ? 'tile-movable' : 'tile-static',
        waterConnected ? 'water-connected' : '',
        deadEnds.length ? 'tile-blocked' : '',
        isFixed ? 'tile-fixed' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={row !== undefined && col !== undefined ? { gridRow: row + 1, gridColumn: col + 1 } : undefined}
      onClick={() => {
        if (!isDisabled) onRotate(tile.id)
      }}
      disabled={isDisabled}
      aria-label={
        isEmpty
          ? 'Empty tile'
          : describePorts
            ? `${outlet ?? tile.kind}, row ${(row ?? 0) + 1}, column ${(col ?? 0) + 1}, ${openSides.join(', ')}, ${isDisabled ? 'fixed' : 'rotate'}`
            : label
      }
      data-kind={tile.kind}
      data-wet={waterConnected ? 'true' : undefined}
    >
      <svg viewBox="0 0 100 100" className="tile-pipe" aria-hidden="true">
        <g className="tile-turn" style={{ transform: `rotate(${angle}deg)` }}>
          {baseConnections.map((d) => {
            const e = EDGE[d]
            return (
              <g key={d}>
                <line className="pipe-bank" x1="50" y1="50" x2={e.x} y2={e.y} />
                <line className="pipe-groove" x1="50" y1="50" x2={e.x} y2={e.y} />
                <line className="pipe-floor" x1="50" y1="50" x2={e.x} y2={e.y} />
                <line className="pipe-water" x1="50" y1="50" x2={e.x} y2={e.y} />
              </g>
            )
          })}
          {!isEmpty && tile.kind !== 'source' && tile.kind !== 'destination' && (
            <>
              <circle className="pipe-hub-groove" cx="50" cy="50" r="17" />
              <circle className="pipe-hub-floor" cx="50" cy="50" r="12.5" />
              <circle className="pipe-hub-water" cx="50" cy="50" r="12.5" />
            </>
          )}
          {isMovable && (
            <>
              {/* brass collar with four lugs: the visible mark of a part that can be turned */}
              <circle className="mech-collar" cx="50" cy="50" r="19" />
              <g className="mech-lugs">
                <rect x="47" y="27" width="6" height="6" />
                <rect x="67" y="47" width="6" height="6" />
                <rect x="47" y="67" width="6" height="6" />
                <rect x="27" y="47" width="6" height="6" />
              </g>
              <circle className="mech-boss" cx="50" cy="50" r="5" />
            </>
          )}
        </g>

        {tile.kind === 'source' && (
          <g className="mech-source">
            <circle className="source-rim" cx="50" cy="50" r="24" />
            <circle className="source-water" cx="50" cy="50" r="18" />
            <circle className="source-ripple" cx="50" cy="50" r="11" />
            <circle className="source-ripple" cx="50" cy="50" r="5" />
          </g>
        )}
        {tile.kind === 'destination' && (
          <g className="mech-outlet">
            <rect className="outlet-rim" x="30" y="30" width="40" height="40" rx="3" />
            <path className="outlet-arch" d="M38 64 V51 a12 12 0 0 1 24 0 V64 Z" />
            <path className="outlet-water" d="M38 64 V51 a12 12 0 0 1 24 0 V64 Z" />
          </g>
        )}

        {flow &&
          waterConnected &&
          (() => {
            const out = flow.to
            const inn = flow.from
            return (
              <g className="pipe-flowcues">
                {inn && (
                  <line
                    className="pipe-flow"
                    x1={EDGE[inn].x}
                    y1={EDGE[inn].y}
                    x2="50"
                    y2="50"
                  />
                )}
                {out.map((d) => (
                  <line key={d} className="pipe-flow" x1="50" y1="50" x2={EDGE[d].x} y2={EDGE[d].y} />
                ))}
                {inn && <Chevron d={inn} inward />}
                {out.map((d) => (
                  <Chevron key={d} d={d} inward={false} />
                ))}
              </g>
            )
          })()}

        {deadEnds.map((d) => {
          const p = along(d, 0.86)
          const vertical = d === 'east' || d === 'west'
          return (
            <g key={d} className="pipe-cap" transform={`translate(${p.x} ${p.y})`}>
              <rect
                x={vertical ? -3 : -13}
                y={vertical ? -13 : -3}
                width={vertical ? 6 : 26}
                height={vertical ? 26 : 6}
              />
            </g>
          )
        })}
      </svg>

      {outlet && <span className="basin-mark" aria-hidden="true">{outlet[0]}</span>}
      {isMovable && (
        <span className="tile-rotate-indicator" aria-hidden="true">
          ↻
        </span>
      )}
    </button>
  )
}

export default PuzzleTile
