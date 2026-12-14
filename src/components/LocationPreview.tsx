import { locations } from '../data/locations'
import { FOREST_REGIONS, FOREST_SITES } from '../game/forestData'
import type { Location, Screen } from '../types/game'
import { AtlasHeader, BasisStamp } from './atlas/AtlasHeader'
import { PLOTTED_LOCATION_IDS, RECORD_BASIS_LABEL } from './atlas/atlasData'
import { SurveyCanvas } from './atlas/SurveyCanvas'
import './atlas/atlas.css'

interface LocationPreviewProps {
  location: Location
  onNavigate: (screen: Screen) => void
  /** Presentation only; supplied by the caller from story progress. */
  completed?: boolean
}

const SITE_TYPE: Record<string, string> = {
  gate: 'Gate', aqueduct: 'Aqueduct', reservoir: 'Reservoir', sanctuary: 'Sanctuary',
}

function LocationPreview({ location, onNavigate, completed = false }: LocationPreviewProps) {
  const site = FOREST_SITES.find((s) => s.locationId === location.id)
  const plotted = Boolean(site) && PLOTTED_LOCATION_IDS.includes(location.id)
  const region = FOREST_REGIONS.find((r) => r.name === site?.regionName)
  const previous = locations[locations.findIndex((l) => l.id === location.id) - 1]

  return (
    <main className="an-screen">
      <AtlasHeader
        backLabel="Survey map"
        onBack={() => onNavigate('map')}
        trail={[
          { label: 'The Hidden Atlas' },
          { label: 'The Forest Basin' },
          ...(region ? [{ label: region.name }] : []),
          { label: location.name, current: true },
        ]}
      />

      <div className="an-dossier-page">
        <section className="an-folio" aria-labelledby="loc-title">
          <p className="an-kicker">Location dossier · 0{location.id}</p>
          <h1 id="loc-title" className="an-title an-title--large">{location.name}</h1>
          <div className="an-folio__stamps">
            <BasisStamp label={RECORD_BASIS_LABEL.fiction} />
            <span className="an-state">{completed ? 'Completed' : 'Available'}</span>
          </div>

          <p className="an-hook">{location.description}</p>

          <dl className="an-record">
            <div><dt>Survey</dt><dd>01 · The Forest Basin</dd></div>
            {region && <div><dt>Region</dt><dd>{region.name}</dd></div>}
            {plotted && site && <div><dt>Grid reference</dt><dd className="an-mono">{site.coordinates}</dd></div>}
            {plotted && site && <div><dt>Feature</dt><dd>{SITE_TYPE[site.type] ?? site.type}</dd></div>}
            {region && plotted && <div><dt>Setting</dt><dd>{region.description}</dd></div>}
            <div><dt>Discovery</dt><dd>{completed ? 'Restored — may be revisited' : 'Reached — mission available'}</dd></div>
            {previous && <div><dt>Follows</dt><dd>{previous.name}</dd></div>}
          </dl>

          <h2 className="an-subhead">Field record</h2>
          {plotted && site ? (
            <blockquote className="an-fieldnote">
              <p>{site.lore}</p>
              <footer>{site.title} · {RECORD_BASIS_LABEL.fiction}</footer>
            </blockquote>
          ) : (
            <p className="an-empty">No field record is on file for this location yet.</p>
          )}

          <h2 className="an-subhead">Mission</h2>
          <p>{location.objective}</p>
          <p className="an-small">No time limit.</p>

          <div className="an-actions an-actions--row">
            <button type="button" className="an-button an-button--primary" onClick={() => onNavigate('briefing')}>
              <span>Next</span><strong>View mission briefing →</strong>
            </button>
            <button type="button" className="an-button" onClick={() => onNavigate('map')}>
              <span>Back</span><strong>Survey map</strong>
            </button>
          </div>
        </section>

        <figure className="an-plate">
          {plotted && site ? (
            <>
              <div className="an-plate__frame">
                <SurveyCanvas x0={site.worldPosition.x - 450} y0={site.worldPosition.y - 450} span={900} px={640} />
                <svg viewBox="-20 -20 40 40" className="an-plate__pin" aria-hidden="true">
                  <circle r="9" className="an-glyph__ring" /><circle r="3" className="an-glyph__dot" />
                </svg>
              </div>
              <figcaption>
                Locator · survey sheet detail, 900 × 900 units · relief drawn from the expedition’s terrain model.
                This is a schematic plan, not an illustration of the site.
              </figcaption>
            </>
          ) : (
            <>
              <div className="an-plate__frame an-plate__frame--blank">
                <p>Position not yet surveyed</p>
              </div>
              <figcaption>No survey plate or illustration exists for this location yet.</figcaption>
            </>
          )}
        </figure>
      </div>
    </main>
  )
}

export default LocationPreview
