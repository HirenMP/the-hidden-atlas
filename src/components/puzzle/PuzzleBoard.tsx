import { useState } from 'react'

import type {
  PuzzleLevel,
  PuzzleTileData,
  TileRotation,
  WaterFlowResult,
} from '../../game/puzzleTypes'

import { rotateTile, simulateWater } from '../../game/puzzleLogic'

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

  return (
    <section className="puzzle-container">

      <div className="puzzle-heading">
        <p className="eyebrow">ANCIENT WATER SYSTEM</p>
        {!flow && <h2>{level.name}</h2>}
        <p>{level.description}</p>
      </div>

      <div
        className="puzzle-board"
        style={{
          gridTemplateColumns: `repeat(${level.cols}, minmax(0, 1fr))`,
        }}
        aria-label={`${level.name} puzzle board`}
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
          />
        ))}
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

      {hintStep > 0 && !completed && (
        <div className="puzzle-feedback" aria-live="polite">
          {flow ? `Hint ${hintStep}/${basinHints.length} · ${basinHints[hintStep - 1]}` : level.hint ??
            'Follow the water from the source. Each pipe must connect to its neighbouring tile without leaving a gap.'}
        </div>
      )}

      {waterResult && !waterResult.success && (
        <div
          className="puzzle-feedback puzzle-error"
          role="status"
          aria-live="polite"
        >
          {waterResult.message}
        </div>
      )}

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
            <button
              type="button"
              className="completion-next-button"
              onClick={handleNextClick}
            >
              {completionCopy?.nextLabel ?? (hasNextSection ? 'Move to Next Section →' : 'Return to Adventure Map ✦')}
            </button>

            {onReturnToMap && (
              <button
                type="button"
                className="completion-map-button"
                onClick={onReturnToMap}
              >
                Adventure Map
              </button>
            )}
          </div>
        </div>
      )}

    </section>
  )
}

export default PuzzleBoard
