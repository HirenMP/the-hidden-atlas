import type { ReactNode } from 'react'
import { useGameDialog } from '../useGameDialog'
import {
  CHAPTER5_LEAD, getSentinelLockReason, SOUTHERN_LEAD, type ThresholdProgress,
} from '../../game/threshold/thresholdProgress'
import { THRESHOLD_STATIONS } from '../../game/threshold/thresholdWorld'
import type { ThresholdStation } from '../../game/threshold/thresholdProgress'
import './Threshold.css'

export const TRANSIT_ORDER = '“If the bypass holds, send the next keeper to the crossing rolls.” — Nera, southern warden'

const fieldNotes: Record<ThresholdStation, string> = {
  approach: 'The cistern is holding. The southern channel is answering. Follow the signpost into the Abyssal Wilds.',
  threshold: 'The three-channel sentinel seal matches the reopened outlet. Nera’s warning marks a geological closure. Compare the protected root feed at Eternal Grove with the emergency spill at Blackwater Basin.',
  grove: 'The dry feeder runs past living root basins to a shut isolation gate. The wardens carved a branching root beside the gate to mark the protected catchment.',
  blackwater: 'From the causeway, the high-water marks break where the spillway lining shifted. Three wave cuts mark the safe overflow. The wardens kept it separate from the damaged return.',
  monolith: 'The Core sends a pressure pulse through the sentinel. Test its model of the Mother Well, the Primordial Sanctuary matrix, before opening the southern route. The fixed receiver takes water from the west.',
  catacombs: 'The transit order points to the crossing rolls in the archive. Chapter 5, The Last Sanctuary, is available in the Journal.',
  sanctuary: 'The bronze doors are still sealed. The Warden’s Transit Order directs the next keeper to the Forgotten Catacombs first.',
}

export function ThresholdDialog({
  title, onClose, children, board = false, eyebrow = 'Uncharted Tributaries',
}: {
  title: string
  onClose: () => void
  children: ReactNode
  board?: boolean
  eyebrow?: string
}) {
  const ref = useGameDialog(true)
  return (
    <dialog
      ref={ref}
      className={`threshold-dialog${board ? ' threshold-board-dialog' : ''}`}
      aria-label={title}
      onCancel={(event) => { event.preventDefault(); onClose() }}
    >
      <div className="threshold-dialog-layout">
        <header className="threshold-dialog-header">
          <div>
            <p className="eyebrow">{eyebrow}</p>
            <h2>{title}</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close expedition panel">×</button>
        </header>
        <div className="threshold-dialog-body">{children}</div>
      </div>
    </dialog>
  )
}

export function ThresholdFieldPanel({
  station, progress, eligible, failed, onAction, onClose, archiveRead = false,
}: {
  station: ThresholdStation
  progress: ThresholdProgress
  eligible: boolean
  failed: boolean
  archiveRead?: boolean
  onAction: () => void
  onClose: () => void
}) {
  const stationInfo = THRESHOLD_STATIONS[station]
  let action: string | null = null
  let restriction: string | null = null

  if (!eligible) {
    restriction = 'Restore the Silent Reservoir to follow the southern overflow.'
  } else {
    switch (station) {
      case 'approach':
        action = progress.inRoute ? 'Return to the Forgotten Ruins' : 'Enter the Abyssal Wilds'
        break
      case 'threshold':
        if (!progress.entered) action = 'Begin Uncharted Tributaries'
        break
      case 'grove':
      case 'blackwater':
        if (!progress.entered) restriction = 'Read the inspection plate at the Forbidden Threshold first.'
        else if (station === 'grove' ? !progress.rootFeed : !progress.emergencySpill) {
          action = station === 'grove' ? 'Record the root feed' : 'Record the emergency spill'
        }
        break
      case 'monolith':
        restriction = getSentinelLockReason(progress)
        if (!restriction) action = progress.completed ? 'Replay Sentinel Bypass' : 'Open Sentinel Bypass'
        break
      case 'catacombs':
      case 'sanctuary':
        if (!progress.completed) restriction = 'Complete the Sentinel Bypass to recover the Warden’s Transit Order.'
        else if (station === 'catacombs') action = 'Enter the Archive Annex'
        else if (archiveRead) action = 'Use the Warden’s Seal'
        else restriction = 'Read Seli’s crossing allocations in the Forgotten Catacombs first.'
        break
    }
  }

  const bothRecords = progress.rootFeed && progress.emergencySpill
  return (
    <ThresholdDialog title={stationInfo.name} onClose={onClose}>
      <div className="threshold-note">
        <span className="threshold-glyph" aria-hidden="true">{stationInfo.glyph}</span>
        <div>
          <p>{station === 'sanctuary' && archiveRead
            ? 'The three wards on the archive roll match the bronze doors. The Warden’s Seal fits the lock.'
            : station === 'catacombs' && !progress.completed ? 'The crossing rolls are kept inside the archive.' : fieldNotes[station]}</p>
          {station === 'monolith' && progress.completed && <blockquote>{TRANSIT_ORDER}</blockquote>}
          {restriction && <p className="threshold-lock" role="status">{restriction}</p>}
          {eligible && station === 'approach' && !progress.inRoute && <p>{SOUTHERN_LEAD}</p>}
          {progress.entered && (
            <ul aria-label="Tributary records">
              <li>Root feed · {progress.rootFeed ? 'Recorded' : 'Find at Eternal Grove'}</li>
              <li>Emergency spill · {progress.emergencySpill ? 'Recorded' : 'Find across the Blackwater causeway'}</li>
            </ul>
          )}
          {bothRecords && !progress.completed && <p>Both records are ready. Take them to the Monolith of Echoes.</p>}
          {progress.completed && !archiveRead && <p>{CHAPTER5_LEAD}</p>}
        </div>
      </div>
      {failed && <p role="alert">Progress could not be saved. Check browser storage and try again.</p>}
      <div className="threshold-actions">
        {action && <button type="button" className="primary-button" onClick={onAction}>{action}</button>}
        <button type="button" className="secondary-button" onClick={onClose}>Return to exploration</button>
      </div>
    </ThresholdDialog>
  )
}
