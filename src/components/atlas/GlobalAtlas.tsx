import { lazy, Suspense, useState } from 'react'
import type { Location } from '../../types/game'
import { AtlasHeader, BasisStamp } from './AtlasHeader'
import { RECORD_BASIS_LABEL } from './atlasData'
import { CONTINENTS, FOREST_BASIN_RECORD } from './continents'

const WorldSheet = lazy(() => import('./WorldSheet'))

interface GlobalAtlasProps {
  onHome: () => void
  onOpenBasin: () => void
  /** Current expedition location (already derived by the caller); opens its dossier. */
  current?: Location
  readOnly?: boolean
  onOpenCurrent: () => void
  onResume: () => void
}

export default function GlobalAtlas({ onHome, onOpenBasin, current, readOnly, onOpenCurrent, onResume }: GlobalAtlasProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [resetToken, setResetToken] = useState(0)
  const selected = CONTINENTS.find((c) => c.id === selectedId)
  const clear = () => { setSelectedId(null); setResetToken((t) => t + 1) }

  return (
    <main className="an-screen">
      <AtlasHeader
        backLabel={readOnly ? 'Close atlas' : 'Home'}
        onBack={onHome}
        trail={[
          { label: 'The Hidden Atlas' },
          { label: 'Global atlas', current: !selected },
          ...(selected ? [{ label: selected.name, current: true }] : []),
        ]}
      />
      <div className="an-map-layout">
        <section className="an-sheet-wrap" aria-label="World atlas">
          <div className="an-viewport ga-viewport">
            <Suspense fallback={<p className="ga-loading" role="status">Loading world sheet…</p>}>
              <WorldSheet selectedId={selectedId} onSelect={setSelectedId} resetToken={resetToken} />
            </Suspense>
          </div>
          <p className="an-sheet__caption">
            Equal Earth projection · coastlines: Natural Earth 1:110m (public domain) · 30° graticule ·
            continent outlines only; no national boundaries are shown or implied
          </p>
        </section>

        <aside className="an-dossier" aria-label="Atlas index">
          <div className="an-dossier__head">
            <p className="an-kicker">Global atlas</p>
            <h1 className="an-title">The Hidden Atlas</h1>
          </div>

          {selected ? (
            <div className="an-note" aria-live="polite">
              <p className="an-kicker">Continent</p>
              <h2>{selected.name}</h2>
              <p className="an-mono">Not yet surveyed</p>
              <p>No expedition has been charted here. There are no regions, locations or missions to open.</p>
              <button type="button" className="an-link" onClick={clear}>← Whole atlas</button>
            </div>
          ) : (
            <div className="an-note">
              <p>
                One fictional expedition is on file. The rest of the world is not yet surveyed: the continents
                below are shown for orientation, and no mission is available on any of them.
              </p>
            </div>
          )}

          <h2 className="an-subhead">Expedition on file</h2>
          <div className="an-note ga-record">
            <BasisStamp label={RECORD_BASIS_LABEL.fiction} />
            <h2>{FOREST_BASIN_RECORD.title}</h2>
            <p className="an-mono">{FOREST_BASIN_RECORD.location}</p>
            <div className="an-actions">
              {!readOnly && current && (
                <button type="button" className="an-button an-button--primary" onClick={onOpenCurrent}>
                  <span>Current expedition</span><strong>{current.name}</strong>
                </button>
              )}
              <button type="button" className="an-button" onClick={onOpenBasin}>
                <span>Survey map</span><strong>Open the Forest Basin</strong>
              </button>
              {!readOnly && (
                <button type="button" className="an-button" onClick={onResume}>
                  <span>Return to the field</span><strong>Resume exploring</strong>
                </button>
              )}
            </div>
          </div>

          <h2 className="an-subhead">Continents</h2>
          <ul className="an-list">
            {CONTINENTS.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  className={`an-row${selectedId === c.id ? ' an-row--active' : ''}`}
                  aria-pressed={selectedId === c.id}
                  onClick={() => setSelectedId(selectedId === c.id ? null : c.id)}
                >
                  <span>{c.name}</span>
                  <span className="an-row__meta">{c.expeditions.length ? `${c.expeditions.length} charted` : 'Not yet surveyed'}</span>
                </button>
              </li>
            ))}
          </ul>

          <h2 className="an-subhead">Legend</h2>
          <ul className="an-legend">
            <li><span className="ga-swatch ga-swatch--land" aria-hidden="true" /> Land, tinted by continent (name always written)</li>
            <li><span className="ga-swatch ga-swatch--sea" aria-hidden="true" /> Ocean</li>
            <li><span className="ga-swatch ga-swatch--grat" aria-hidden="true" /> Graticule, every 30°</li>
          </ul>
          <p className="an-small">The Forest Basin is fiction and is not plotted on Earth.</p>
        </aside>
      </div>
    </main>
  )
}
