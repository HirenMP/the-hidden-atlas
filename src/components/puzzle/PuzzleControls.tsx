import { MechanismActions } from '../mechanism/Mechanism'

interface PuzzleControlsProps {
  canUndo: boolean
  onUndo: () => void
  onRestart: () => void
  onHint: () => void
  onReleaseWater: () => void
  isPaused?: boolean
}

/** Water-puzzle action row. Behaviour is unchanged; presentation comes from MechanismActions. */
function PuzzleControls({
  canUndo,
  onUndo,
  onRestart,
  onHint,
  onReleaseWater,
  isPaused = false,
}: PuzzleControlsProps) {
  return (
    <div className="puzzle-controls">
      <MechanismActions
        label="Mechanism controls"
        controls={[
          { id: 'undo', label: 'Undo', glyph: '↶', onClick: onUndo, disabled: !canUndo || isPaused, hint: 'Undo the last turn' },
          { id: 'hint', label: 'Hint', onClick: onHint, disabled: isPaused, hint: 'Show a field note' },
          { id: 'restart', label: 'Restart', glyph: '↻', onClick: onRestart, disabled: isPaused, hint: 'Return every part to its starting position' },
          { id: 'release', label: 'Release the Water', onClick: onReleaseWater, disabled: isPaused, primary: true, hint: 'Open the sluice and watch where the water goes' },
        ]}
      />
    </div>
  )
}

export default PuzzleControls
