import { useState } from 'react'
import PuzzleBoard from '../puzzle/PuzzleBoard'
import { ThresholdDialog } from './ThresholdPanel'
import type { PuzzleLevel } from '../../game/puzzleTypes'
import type { SanctuaryStation } from '../../game/sanctuary/sanctuaryLayout'
import {
  CROSSING_STRIPS, FINAL_LEAD, NERA_ORDER, OUTLETS, SELI_RETURN, SERVICE_FEED, WARD_ROSTER,
  verifyCrossingReturns, type SanctuaryProgress,
} from '../../game/sanctuary/sanctuaryProgress'

export type SanctuaryPanelState = SanctuaryStation | 'board' | 'replay'

export default function SanctuaryPanel({
  panel, progress, failed, onClose, onRead, onMatch, onOpenBoard, onLeave, onWin, onRotate,
}: {
  panel: SanctuaryPanelState
  progress: SanctuaryProgress
  failed: boolean
  onClose: () => void
  onRead: (id: 'rack' | 'tablet') => void
  onMatch: (seals: string[]) => void
  onOpenBoard: (replay: boolean) => void
  onLeave: () => void
  onWin: (level: PuzzleLevel) => false | void
  onRotate: (rotations: SanctuaryProgress['rotations']) => void
}) {
  const [seals, setSeals] = useState<string[]>(['', '', ''])
  const [mismatch, setMismatch] = useState(false)
  const titles: Record<SanctuaryPanelState, string> = {
    rack: 'Crossing Allocations', gallery: 'Crossing Return', tablet: 'Reading the Flood Marks',
    console: 'Sealed Core Console', exit: 'Return to the Abyssal Wilds', gate: 'Convergence Gallery Entrance',
    board: 'Service Gate', replay: 'Replay Service Feed',
  }
  const solving = panel === 'board' || panel === 'replay'
  return (
    <ThresholdDialog title={titles[panel]} eyebrow="The Last Sanctuary" board={solving} onClose={onClose}>
      {panel === 'rack' && (
        <>
          <p>Crossing day · Dawn · Seli, keeper’s apprentice</p>
          <p>The tally by the empty water vessels reads 44. Seli’s bronze cylinders list the households bound for the high crossing.</p>
          <Roster />
          {progress.allocations
            ? <p role="status">Allocations recorded. Take the Warden’s Seal to the Sanctuary’s bronze doors.</p>
            : <button className="primary-button" type="button" onClick={() => onRead('rack')}>Record crossing allocations</button>}
        </>
      )}
      {panel === 'gallery' && (
        <>
          <p>Crossing day · Dusk · Seli, crossing clerk</p>
          {!progress.crossingReturn ? (
            <>
              <p>Seli’s return strips count the groups that arrived. Match each headcount to its ward seal in the departure allocations.</p>
              <Roster />
              <ol className="sanctuary-records" aria-label="Return strips">
                {CROSSING_STRIPS.map((count, i) => (
                  <li key={count}>
                    <label>{count} people crossed
                      <select value={seals[i]} onChange={(event) => {
                        setSeals((previous) => previous.map((seal, j) => j === i ? event.target.value : seal))
                        setMismatch(false)
                      }}>
                        <option value="">Choose a seal</option>
                        {WARD_ROSTER.map(({ seal }) => <option key={seal}>{seal}</option>)}
                      </select>
                    </label>
                  </li>
                ))}
              </ol>
              <button className="primary-button" type="button" onClick={() => {
                if (verifyCrossingReturns(seals)) onMatch(seals)
                else setMismatch(true)
              }}>Match the ward seals</button>
              {mismatch && <p role="status">The return strips do not match yet. Check the headcounts in Seli’s allocations.</p>}
            </>
          ) : (
            <>
              <blockquote>{SELI_RETURN} — Seli, crossing clerk</blockquote>
              <p>The three-channel seal on the order matches Nera’s mark at the Threshold.</p>
              <blockquote>{NERA_ORDER} — Nera, southern warden</blockquote>
              <p role="status">All listed groups reached the high crossing. The wardens shut the damaged return after the evacuation and kept a dry maintenance exit open.</p>
              <p>Follow the raised walkway to the Sealed Core console.</p>
            </>
          )}
        </>
      )}
      {panel === 'tablet' && (
        <>
          <p>Height lines alongside the wet rings identify where the old spillway stopped agreeing with the wall after the stone shifted.</p>
          {progress.floodMarks ? <p role="status">Flood marks recorded in the Journal.</p>
            : <button className="primary-button" type="button" onClick={() => onRead('tablet')}>Record the flood marks</button>}
        </>
      )}
      {panel === 'console' && (
        <>
          <p>Nera marked the dry walkway as safe. The cracked return beside it stays capped. Feed the service receiver from the south to lift the bronze gate.</p>
          {!progress.crossingReturn ? <p role="status">Match the crossing return in the record gallery before using the console.</p>
            : <button className="primary-button" type="button" onClick={() => onOpenBoard(progress.completed)}>
              {progress.completed ? 'Replay Service Feed' : 'Open Service Feed'}
            </button>}
        </>
      )}
      {panel === 'gate' && (
        <>
          <p>The service gate is open. The Counterseal certifies the final controls.</p>
          <blockquote>“Keep the roots fed, give the flood a way out, and leave the lower water moving.” — Nera</blockquote>
          <OutletNotes />
          <p role="status">Final Chapter available · The Return of the Tide</p>
        </>
      )}
      {panel === 'exit' && (
        <>
          <p>Your recorded evidence and service board are kept when you return to the surface.</p>
          <button className="primary-button" type="button" onClick={onLeave}>Return outside</button>
        </>
      )}
      {solving && (
        <>
          <PuzzleBoard level={SERVICE_FEED} initialRotations={panel === 'board' ? progress.rotations : undefined}
            onRotationsChange={panel === 'board' ? onRotate : undefined} onComplete={onWin}
            onNextSection={onClose}
            completionCopy={panel === 'board' ? {
              title: 'Service gate opened',
              description: `The Last Closing Order is in your Journal. You received 600 XP and the Sanctuary Counterseal. ${FINAL_LEAD}`,
              nextLabel: 'Return to the walkway',
            } : {
              title: 'Service feed confirmed',
              description: 'The restored route still holds. The gate and your recorded progress are intact.',
              nextLabel: 'Return to the walkway',
            }} />
          {panel === 'board' && progress.completed && <OutletNotes />}
        </>
      )}
      {failed && !solving && <p role="alert">Progress could not be saved. Check browser storage and try again.</p>}
    </ThresholdDialog>
  )
}

function Roster() {
  return (
    <ul aria-label="Departure allocations">
      {WARD_ROSTER.map(({ ward, people, seal }) => <li key={ward}>{ward} · {people} people · {seal} seal</li>)}
    </ul>
  )
}

function OutletNotes() {
  return <ul aria-label="Safe basin outlets">{OUTLETS.map(([name, description]) => <li key={name}><strong>{name}</strong> · {description}</li>)}</ul>
}
