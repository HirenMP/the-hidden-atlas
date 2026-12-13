import GameHeader from './GameHeader'
import { locations as defaultLocations } from '../data/locations'
import { FOREST_REGIONS, FOREST_SITES } from '../game/forestData'
import type { Location, Screen } from '../types/game'

interface AdventureMapProps {
  locations?: Location[]
  readOnly?: boolean
  onNavigate: (screen: Screen) => void
  onSelectLocation?: (location: Location) => void
}

export default function AdventureMap({
  locations = defaultLocations,
  readOnly = false,
  onNavigate,
  onSelectLocation,
}: AdventureMapProps) {
  const handleLocationClick = (location: Location) => {
    if (!location.unlocked || readOnly) return
    onSelectLocation?.(location)
  }

  return (
    <main className="game-screen">
      {/* MAP HEADER */}
      <GameHeader
        onBack={() => onNavigate('home')}
        backLabel="Sanctum"
        sectionLabel="FOREST EXPEDITION"
      />

      {/* MAP CONTENT */}
      <section className="game-content">
        <p className="eyebrow">CARTOGRAPHIC ARCHIVES</p>

        <h2>The Forgotten Forest</h2>

        <p>
          Centuries ago, an ancient hydraulic civilization channeled crystal currents across
          these four untamed regions. Follow the subterranean resonance, unseal the megalithic
          aqueducts, and awaken the primeval wellspring.
        </p>

        {!readOnly && <div style={{ margin: '20px 0 32px' }}>
          <button
            type="button"
            className="primary-button"
            onClick={() => onNavigate('world')}
          >
            <span>🌲 Enter the Forgotten Forest</span>
            <span className="button-arrow">→</span>
          </button>
        </div>}

        {/* 4 REGIONS CARTOGRAPHY */}
        <div className="location-section" style={{ marginBottom: '36px' }}>
          <h3>Exploration Regions</h3>
          <div className="location-list" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
            {FOREST_REGIONS.map((region, idx) => (
              <div
                key={region.id}
                className="location-card unlocked"
                style={{
                  borderLeft: `4px solid ${region.color}`,
                  background: 'rgba(7, 16, 11, 0.85)',
                }}
              >
                <span className="location-number">REGION 0{idx + 1}</span>
                <strong>{region.name}</strong>
                <span style={{ fontSize: '0.8rem', color: '#34d399', fontFamily: 'monospace' }}>
                  {region.ancientTitle}
                </span>
                <span className="location-description" style={{ marginTop: '6px' }}>
                  {region.description}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ANCIENT HYDRAULIC SITES COLLECTION */}
        <div className="location-section">
          <h3>Subterranean Hydraulic Sanctuaries</h3>

          <div className="location-list">
            {locations.map((location) => {
              const matchingSite = FOREST_SITES.find((s) => s.locationId === location.id)
              return (
                <button
                  key={location.id}
                  className={`location-card ${
                    location.unlocked ? 'unlocked' : 'locked'
                  }`}
                  disabled={readOnly || !location.unlocked}
                  onClick={() => handleLocationClick(location)}
                >
                  <span className="location-number">
                    {matchingSite ? matchingSite.regionName : `SANCTUARY 0${location.id}`}
                  </span>

                  <strong>{location.name}</strong>

                  <span className="location-description">
                    {location.description}
                  </span>

                  <span className="location-status">
                    {location.unlocked ? (readOnly ? 'Available' : 'Inspect Ruin →') : '🔒 Flow Dormant'}
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </section>
    </main>
  )
}
