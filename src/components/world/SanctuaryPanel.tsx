import { BASIN, basinReady } from '../../game/sanctuary/basin'
import { convergenceNote, galleryObjective, inspections, inspectionIds, type GalleryAction } from '../../game/sanctuary/convergence'
import { useState } from 'react'
import PuzzleBoard from '../puzzle/PuzzleBoard'
import { ThresholdDialog } from './ThresholdPanel'
import type { PuzzleLevel } from '../../game/puzzleTypes'
import type { SanctuaryStation } from '../../game/sanctuary/sanctuaryLayout'
import {
  CROSSING_STRIPS, FINAL_LEAD, NERA_ORDER, OUTLETS, SELI_RETURN, SERVICE_FEED, WARD_ROSTER,
  verifyCrossingReturns, type SanctuaryProgress,
} from '../../game/sanctuary/sanctuaryProgress'

export type SanctuaryPanelState = SanctuaryStation | 'convergenceBoard' | 'board' | 'replay'

export default function SanctuaryPanel({
  panel, progress, failed, onEnding, onOpenBasin, onBasinEdit, onBasinRelease, onGallery, onClose, onRead, onMatch, onOpenBoard, onLeave, onWin, onRotate,
}: {
  panel: SanctuaryPanelState
  progress: SanctuaryProgress
  failed: boolean
  onEnding: () => void
  onOpenBasin: () => void
  onBasinEdit: (board: PuzzleLevel) => boolean
  onBasinRelease: (board: PuzzleLevel) => false | void
  onGallery: (action: GalleryAction) => void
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
    convergenceBoard: BASIN.name,
    roots: inspections.roots.title, spill: inspections.spill.title, lower: inspections.lower.title,
    cap: inspections.cap.title, basin: 'Basin controls', back: 'Sanctuary passage',
    rack: 'Crossing Allocations', gallery: 'Crossing Return', tablet: 'Reading the Flood Marks',
    console: 'Sealed Core Console', exit: 'Return to the Abyssal Wilds', gate: 'Convergence Gallery Entrance',
    board: 'Service Gate', replay: 'Replay Service Feed',
  }
  const records = progress.records ?? []
  const inspection = panel === 'roots' || panel === 'spill' || panel === 'lower' || panel === 'cap' ? panel : null
  const supplied = progress.basin?.solved && inspection !== 'cap'
  const solving = panel === 'board' || panel === 'replay'
  return (
    <ThresholdDialog title={titles[panel]} eyebrow={progress.room === 'convergence' ? 'Convergence Gallery' : 'The Last Sanctuary'} board={solving || panel === 'convergenceBoard'} onClose={onClose}>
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
          <p role="status">{progress.basin?.solved ? 'Basin Convergence solved' : 'Final Chapter available'} · The Return of the Tide</p>
          <button className="primary-button" type="button" onClick={() => onGallery('gate')}>Enter Convergence Gallery</button>
        </>
      )}
      {inspection && (
        <>
          <p><strong>{inspections[inspection].mark} · {supplied ? 'Supplied' : inspections[inspection].state}</strong></p>
          <p>{supplied && 'Before the release · '}{inspections[inspection].detail}</p>
          {inspection === 'cap' && <blockquote>{NERA_ORDER} — Nera</blockquote>}
          <p>{inspections[inspection].lesson}</p>
          {records.includes(inspection)
            ? <p role="status">Recorded in the Journal. {progress.basin?.solved ? 'All three safe outlets share one current.' : galleryObjective(records)}</p>
            : <button type="button" className="primary-button" onClick={() => onGallery(inspection)}>Record inspection</button>}
        </>
      )}
      {panel === 'back' && (
        <>
          <p>The dry passage leads back to the service gate. Your inspection notes stay in the Journal.</p>
          <button className="primary-button" type="button" onClick={() => onGallery('back')}>Walk back to the gate</button>
        </>
      )}
      {panel === 'convergenceBoard' && (
        <PuzzleBoard level={BASIN} initialRotations={progress.basin?.rotations}
          onBasinEdit={onBasinEdit} onComplete={onBasinRelease} onNextSection={onEnding}
          completionCopy={{
            title: 'Three outlets supplied',
            description: 'The root beds, spillway and lower channel share one current. The central return remains sealed.',
            nextLabel: 'Read the crossing record',
          }} />
      )}
      {panel === 'basin' && progress.basin?.solved && (
        <>
          <p role="status">Basin Convergence solved. All three outlets are supplied. The central return remains sealed.</p>
          {progress.ending?.presentation === 'epilogue_pending' && <button className="primary-button" onClick={onEnding}>Read the crossing record</button>}
          {progress.ending?.presentation === 'seen' && <p>Campaign complete. The Story tab in your Journal holds the ending and credits.</p>}
        </>
      )}
      {panel === 'basin' && !progress.basin?.solved && (
        <>
          {basinReady(progress) && <button type="button" className="primary-button" onClick={onOpenBasin}>Open Basin Convergence</button>}
          <p>Three cuts meet on the rim. A fourth line ends beneath a bronze seal.</p>
          <ul aria-label="Inspection log">{inspectionIds.map(id => (
            <li key={id}>{inspections[id].title} · {records.includes(id) ? inspections[id].state : 'Uninspected'}</li>
          ))}</ul>
          {inspectionIds.every(id => records.includes(id)) ? (
            <>
              <p>{convergenceNote}</p>
              {records.includes('basin')
                ? <p role="status">Checkpoint saved at the basin controls. One waterline is in your Journal.</p>
                : <button className="primary-button" type="button" onClick={() => onGallery('basin')}>Record one waterline and save checkpoint</button>}
            </>
          ) : <p role="status">{galleryObjective(records)}</p>}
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
      {failed && !solving && panel !== 'convergenceBoard' && <p role="alert">Progress could not be saved. Check browser storage and try again.</p>}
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
