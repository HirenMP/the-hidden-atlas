import { locations } from '../data/locations'
import { FOREST_SITES } from '../game/forestData'
import type { Location, Screen } from '../types/game'
import { AtlasHeader, BasisStamp } from './atlas/AtlasHeader'
import { RECORD_BASIS_LABEL } from './atlas/atlasData'
import './atlas/atlas.css'

interface MissionBriefingProps {
  location: Location
  onNavigate: (screen: Screen) => void
  expeditionCopy?: { title: string; instructions: string[]; action: string }
  saveFailed?: boolean
}

const DEFAULT_STEPS = [
  'Examine the ancient water system.',
  'Study the connections between the pathways.',
  'Rotate tiles to create a continuous water route.',
  'Release the water when you are ready.',
]

function MissionBriefing({ location, onNavigate, expeditionCopy, saveFailed }: MissionBriefingProps) {
  const site = FOREST_SITES.find((s) => s.locationId === location.id)
  const previous = locations[locations.findIndex((l) => l.id === location.id) - 1]
  const steps = expeditionCopy?.instructions ?? DEFAULT_STEPS
  const puzzleBrief = !expeditionCopy

  return (
    <main className="an-screen">
      <AtlasHeader
        backLabel="Location dossier"
        onBack={() => onNavigate('location')}
        trail={[
          { label: 'The Hidden Atlas' },
          { label: 'The Forest Basin' },
          { label: location.name },
          { label: 'Mission briefing', current: true },
        ]}
      />

      <div className="an-brief">
        <section className="an-brief__main" aria-labelledby="brief-title">
          <p className="an-kicker">Expedition briefing · 00{location.id}</p>
          <h1 id="brief-title" className="an-title an-title--large">{expeditionCopy?.title ?? 'Restore the Ancient Waters'}</h1>
          <div className="an-folio__stamps"><BasisStamp label={RECORD_BASIS_LABEL.fiction} /></div>

          <h2 className="an-subhead">Objective</h2>
          <p className="an-hook">{location.objective}</p>

          <h2 className="an-subhead">Plan of work</h2>
          <ol className="an-steps">{steps.map((line) => <li key={line}>{line}</li>)}</ol>

          <h2 className="an-subhead">Investigation context</h2>
          <p>{location.description}</p>
          {site?.lore && <p className="an-fieldnote an-fieldnote--inline">{site.lore}</p>}
        </section>

        <aside className="an-brief__side" aria-label="Briefing summary">
          <dl className="an-record">
            <div><dt>Location</dt><dd>{location.name}</dd></div>
            {site && <div><dt>Region</dt><dd>{site.regionName}</dd></div>}
            {site && <div><dt>Grid reference</dt><dd className="an-mono">{site.coordinates}</dd></div>}
            <div><dt>Prerequisites</dt><dd>{previous ? `${previous.name} completed` : 'None — first expedition'}</dd></div>
            <div><dt>Equipment</dt><dd>None required</dd></div>
          </dl>

          <p className="an-readiness"><span className="an-readiness__dot" aria-hidden="true" /> Ready to begin</p>

          <div className="an-notes">
            <h2 className="an-subhead">Explorer’s notes</h2>
            <p>There is no countdown timer.</p>
            {puzzleBrief && <p>You can undo your moves and experiment freely.</p>}
          </div>

          {saveFailed && <p role="alert" className="an-alert">Progress could not be saved. Try again.</p>}

          <div className="an-actions">
            <button type="button" className="an-button an-button--primary" onClick={() => onNavigate('puzzle')}>
              <span>Begin</span><strong>{expeditionCopy?.action ?? 'Start Mission'} →</strong>
            </button>
            <button type="button" className="an-button" onClick={() => onNavigate('location')}>
              <span>Back</span><strong>Location dossier</strong>
            </button>
          </div>
        </aside>
      </div>
    </main>
  )
}

export default MissionBriefing
