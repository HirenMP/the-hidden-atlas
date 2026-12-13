import { useState } from 'react'

import type {
  PuzzleLevel,
  PuzzleTileData,
  TileRotation,
  WaterFlowResult,
} from '../../game/puzzleTypes'

import { rotateTile, simulateWater } from '../../game/puzzleLogic'

import PuzzleTile from './PuzzleTile'
import PuzzleControls from './PuzzleControls'

import './Puzzle.css'

interface PuzzleBoardProps {
  level: PuzzleLevel
  initialRotations?: Record<string, TileRotation>
  onRotationsChange?: (rotations: Record<string, TileRotation>) => void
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
  onComplete,
  completionCopy,
  onNextSection,
  hasNextSection = true,
  onReturnToMap,
}: PuzzleBoardProps) {
  const [tiles, setTiles] = useState(() => createInitialTiles(level, initialRotations))
  const [history, setHistory] = useState<PuzzleTileData[][]>([])
  const [waterResult, setWaterResult] =
    useState<WaterFlowResult | null>(null)
  const [hintVisible, setHintVisible] = useState(false)
  const [completed, setCompleted] = useState(false)

  const updateTiles = (next: typeof tiles) => {
    setTiles(next)
    onRotationsChange?.(Object.fromEntries(next
      .filter(({ tile }) => !tile.fixed && tile.kind !== 'empty')
      .map(({ tile }) => [tile.id, tile.rotation])))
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

    setHistory(previous => [
      ...previous,
      tiles.map(cell => ({ ...cell.tile })),
    ])

    updateTiles(tiles.map(cell =>
      cell.tile.id === tileId
        ? { ...cell, tile: rotateTile(cell.tile) }
        : cell
    ))

    setWaterResult(null)
  }

  // Undo the previous move.
  const handleUndo = () => {
    if (history.length === 0 || completed) return

    const previousTiles = history[history.length - 1]

    updateTiles(tiles.map(cell => {
      const previousTile = previousTiles.find(tile => tile.id === cell.tile.id)
      return previousTile ? { ...cell, tile: previousTile } : cell
    }))

    setHistory(previous => previous.slice(0, -1))
    setWaterResult(null)
  }

  // Restart the puzzle.
  const handleRestart = () => {
    updateTiles(createInitialTiles(level))
    setHistory([])
    setWaterResult(null)
    setHintVisible(false)
    setCompleted(false)
  }

  // Display a contextual hint.
  const handleHint = () => {
    setHintVisible(true)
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

    const result = simulateWater(currentLevel)

    if (result.success && onComplete?.(currentLevel) === false) {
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

  const connectedTileIds = waterResult?.connectedTiles ?? []

  return (
    <section className="puzzle-container">

      <div className="puzzle-heading">
        <p className="eyebrow">ANCIENT WATER SYSTEM</p>
        <h2>{level.name}</h2>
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
            row={cell.row}
            col={cell.col}
            onRotate={handleRotate}
            waterConnected={connectedTileIds.includes(cell.tile.id)}
          />
        ))}
      </div>

      {!completed && (
        <PuzzleControls
          canUndo={history.length > 0 && !completed}
          onUndo={handleUndo}
          onRestart={handleRestart}
          onHint={handleHint}
          onReleaseWater={handleReleaseWater}
        />
      )}

      {hintVisible && !completed && (
        <div className="puzzle-feedback">
          {level.hint ??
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
          <span className="completion-badge">✦ ANCIENT GATE RESTORED ✦</span>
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
