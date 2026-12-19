import { PauseButton } from '../ExpeditionControls'
import { useRef, useState } from 'react'

import type {
  PuzzleLevel,
  PuzzleTileData,
  TileRotation,
  WaterFlowResult,
} from '../../game/puzzleTypes'

import { rotateTile, simulateWater } from '../../game/puzzleLogic'
import { FieldNote, MechanismKey, MechanismPanel } from '../mechanism/Mechanism'
import { analyseFlow } from './puzzleFlow'

import { BASIN, basinHints, evaluateBasin, outlets } from '../../game/sanctuary/basin'
import PuzzleTile from './PuzzleTile'
import PuzzleControls from './PuzzleControls'

import './Puzzle.css'

interface PuzzleBoardProps {
  level: PuzzleLevel
  initialRotations?: Record<string, TileRotation>
  onRotationsChange?: (rotations: Record<string, TileRotation>) => void
  onBasinEdit?: (board: PuzzleLevel) => boolean
  onComplete?: (level: PuzzleLevel) => void | false
  completionCopy?: { title: string; description: string; nextLabel: string }
  onNextSection?: () => void
  hasNextSection?: boolean
  onReturnToMap?: () => void
}

function createInitialTiles(level: PuzzleLevel, rotations?: Record<string, TileRotation>) {
  return level.tiles.map(cell => ({
    ...cell,
    tile: {
      ...cell.tile,
      rotation: cell.tile.fixed || cell.tile.kind === 'empty'
        ? cell.tile.rotation
        : rotations?.[cell.tile.id] ?? cell.tile.rotation,
    },
  }))
}

function PuzzleBoard({
  level,
  initialRotations,
  onRotationsChange,
  onBasinEdit,
  onComplete,
  completionCopy,
  onNextSection,
  hasNextSection = true,
  onReturnToMap,
}: PuzzleBoardProps) {
  const isBasin = level.id === BASIN.id
  const [tiles, setTiles] = useState(() => createInitialTiles(level, initialRotations))
  const [history, setHistory] = useState<PuzzleTileData[][]>([])
  const [waterResult, setWaterResult] =
    useState<WaterFlowResult | null>(null)
  const [hintStep, setHintStep] = useState(0)
  const [completed, setCompleted] = useState(false)

  const updateTiles = (next: typeof tiles) => {
    if (isBasin && !onBasinEdit?.({ ...level, tiles: next })) {
      setWaterResult({ success: false, connectedTiles: [], reachedDestination: false,
        message: 'Move could not be saved. The previous layout is intact. Try the move again.' })
      return false
    }
    setTiles(next)
    onRotationsChange?.(Object.fromEntries(next
      .filter(({ tile }) => !tile.fixed && tile.kind !== 'empty')
      .map(({ tile }) => [tile.id, tile.rotation])))
    return true
  }

  // Rotate a movable tile.
  const handleRotate = (tileId: string) => {
    const currentTile = tiles.find(
      cell => cell.tile.id === tileId
    )?.tile

    if (
      !currentTile ||
      currentTile.fixed ||
      currentTile.kind === 'empty' ||
      completed
    ) {
      return
    }

    if (!updateTiles(tiles.map(cell =>
      cell.tile.id === tileId
        ? { ...cell, tile: rotateTile(cell.tile) }
        : cell
    ))) return
    setHistory(previous => [
      ...previous,
      tiles.map(cell => ({ ...cell.tile })),
    ])

    setWaterResult(null)
  }

  // Undo the previous move.
  const handleUndo = () => {
    if (history.length === 0 || completed) return

    const previousTiles = history[history.length - 1]

    if (!updateTiles(tiles.map(cell => {
      const previousTile = previousTiles.find(tile => tile.id === cell.tile.id)
      return previousTile ? { ...cell, tile: previousTile } : cell
    }))) return

    setHistory(previous => previous.slice(0, -1))
    setWaterResult(null)
  }

  // Restart the puzzle.
  const handleRestart = () => {
    if (!updateTiles(createInitialTiles(level))) return
    setHistory([])
    setWaterResult(null)
    setHintStep(0)
    setCompleted(false)
  }

  // Display a contextual hint.
  const handleHint = () => {
    setHintStep(step => isBasin ? step % basinHints.length + 1 : 1)
  }

  // Simulate the water flow.
  const handleReleaseWater = () => {
    if (completed) return

    const currentLevel: PuzzleLevel = {
      ...level,
      tiles: tiles.map(cell => ({
        ...cell,
        tile: { ...cell.tile },
      })),
    }

    const result = isBasin ? evaluateBasin(currentLevel) : simulateWater(currentLevel)

    if (result.success && ((isBasin && !onComplete) || onComplete?.(currentLevel) === false)) {
      setWaterResult({
        ...result,
        success: false,
        message: 'Progress could not be saved. Release the water to retry.',
      })
      return
    }

    setWaterResult(result)
    if (result.success) setCompleted(true)
  }

  const handleNextClick = () => {
    onNextSection?.()
  }

  const flow = isBasin ? evaluateBasin({ ...level, tiles }) : null
  const connectedTileIds = flow?.connectedTiles ?? waterResult?.connectedTiles ?? []

  const flows = waterResult ? analyseFlow(tiles, connectedTileIds) : new Map()
  const showDeadEnds = Boolean(waterResult && !waterResult.success)
  const boardRef = useRef<HTMLDivElement>(null)

  // Arrow keys move between the parts that can be turned. Enter / Space still turn the focused part.
  const handleBoardKey = (e: React.KeyboardEvent) => {
    const delta: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    }
    const step = delta[e.key]
    if (!step || !boardRef.current) return
    const active = document.activeElement as HTMLElement | null
    const buttons = Array.from(boardRef.current.querySelectorAll<HTMLButtonElement>('button.puzzle-tile:not(:disabled)'))
    const idx = active ? buttons.indexOf(active as HTMLButtonElement) : -1
    if (idx < 0) return
    const pos = (b: HTMLElement) => ({ r: Number(b.style.gridRowStart) || 0, c: Number(b.style.gridColumnStart) || 0 })
    const here = pos(buttons[idx])
    let best: HTMLButtonElement | null = null
    let bestScore = Infinity
    for (const b of buttons) {
      if (b === buttons[idx]) continue
      const p = pos(b)
      const dr = (p.r - here.r) * step[0]
      const dc = (p.c - here.c) * step[1]
      const along = step[0] ? dr : dc
      if (along <= 0) continue
      const across = step[0] ? Math.abs(p.c - here.c) : Math.abs(p.r - here.r)
      const score = across * 10 + along
      if (score < bestScore) { bestScore = score; best = b }
    }
    if (best) { e.preventDefault(); best.focus() }
  }

  return (
    <MechanismPanel
      className="puzzle-container"
      eyebrow="Hydraulic mechanism · field survey"
      title={level.name}
      description={level.description}
    >
      <PauseButton inline />
      <div className="puzzle-table">
        <div
          ref={boardRef}
          className="puzzle-board"
          style={{ gridTemplateColumns: `repeat(${level.cols}, minmax(0, 1fr))` }}
          role="group"
          aria-label={`${level.name} puzzle board. Arrow keys move between parts; Enter or Space turns the focused part a quarter turn clockwise.`}
          onKeyDown={handleBoardKey}
        >
          {tiles.map(cell => (
            <PuzzleTile
              key={cell.tile.id}
              tile={cell.tile}
              outlet={flow ? outlets.find(o => o.row === cell.row && o.col === cell.col)?.name : undefined}
              describePorts={Boolean(flow)}
              locked={Boolean(flow && completed)}
              row={cell.row}
              col={cell.col}
              onRotate={handleRotate}
              waterConnected={connectedTileIds.includes(cell.tile.id)}
              flow={flows.get(cell.tile.id)}
              showDeadEnds={showDeadEnds}
            />
          ))}
        </div>
      </div>

      {flow && (
        <div className="basin-flow" aria-live="polite" aria-atomic="true">
          {outlets.map(({ name }, i) => (
            <span key={name} data-supplied={flow.reached[i]}>
              {name}<strong>{flow.reached[i] ? '✓ Supplied' : 'Dry'}</strong>
            </span>
          ))}
        </div>
      )}

      {!completed && (
        <PuzzleControls
          canUndo={history.length > 0 && !completed}
          onUndo={handleUndo}
          onRestart={handleRestart}
          onHint={handleHint}
          onReleaseWater={handleReleaseWater}
        />
      )}

      <MechanismKey
        items={[
          { id: 'movable', label: 'Turns (brass collar)', mark: <><rect x="4" y="4" width="32" height="32" className="k-slab" /><circle cx="20" cy="20" r="9" className="k-collar" /><circle cx="20" cy="20" r="3" className="k-boss" /></> },
          { id: 'fixed', label: 'Fixed in stone', mark: <><rect x="4" y="4" width="32" height="32" className="k-slab k-slab--sunk" /><circle cx="20" cy="20" r="6" className="k-groove" /></> },
          { id: 'source', label: 'Spring (source)', mark: <><rect x="4" y="4" width="32" height="32" className="k-slab" /><circle cx="20" cy="20" r="11" className="k-rim" /><circle cx="20" cy="20" r="7" className="k-water" /></> },
          { id: 'outlet', label: 'Outlet gate', mark: <><rect x="4" y="4" width="32" height="32" className="k-slab" /><path d="M13 29 V21 a7 7 0 0 1 14 0 V29 Z" className="k-arch" /></> },
          { id: 'flow', label: 'Water, flowing →', mark: <><rect x="4" y="15" width="32" height="10" className="k-water" /><polyline points="14,12 21,20 14,28" className="k-chevron" /></> },
          { id: 'stop', label: 'Water stops (cap)', mark: <><rect x="4" y="15" width="24" height="10" className="k-water" /><rect x="28" y="9" width="5" height="22" className="k-cap" /></> },
        ]}
      />

      <div className="puzzle-live" role="status" aria-live="polite">
        {hintStep > 0 && !completed && (
          <FieldNote tone="hint" label="Field note">
            {flow ? `Hint ${hintStep}/${basinHints.length} · ${basinHints[hintStep - 1]}` : level.hint ??
              'Follow the water from the source. Each pipe must connect to its neighbouring tile without leaving a gap.'}
          </FieldNote>
        )}

        {waterResult && !waterResult.success && (
          <FieldNote tone="blocked" label={flow ? "Survey result — supply all three outlets together" : "Survey result — water did not reach the outlet"}>
            {waterResult.message}
          </FieldNote>
        )}
      </div>

      {completed && (
        <div
          className="puzzle-completion-card"
          role="status"
          aria-live="polite"
        >
          <span className="completion-badge">{flow ? '✦ BASIN BALANCED ✦' : '✦ ANCIENT GATE RESTORED ✦'}</span>
          <h3 className="completion-title">{completionCopy?.title ?? 'Pathway Awakening Complete!'}</h3>
          <p className="completion-desc">
            {completionCopy?.description ??
              `Water surges freely through ${level.name}. The mechanism awakens and unlocks the next section of your expedition.`}
          </p>

          <div className="completion-actions">
            <button type="button" className="completion-next-button" onClick={handleNextClick}>
              {completionCopy?.nextLabel ?? (hasNextSection ? 'Move to Next Section →' : 'Return to Adventure Map ✦')}
            </button>

            {onReturnToMap && (
              <button type="button" className="completion-map-button" onClick={onReturnToMap}>
                Adventure Map
              </button>
            )}
          </div>
        </div>
      )}
    </MechanismPanel>
  )
}

export default PuzzleBoard
