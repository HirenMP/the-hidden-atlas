import { AtlasSymbol } from '../brand/AtlasBrand'

interface Crumb { label: string; current?: boolean }

/** Shared header for the Atlas navigation screens: explicit Back + the navigation hierarchy as a trail. */
export function AtlasHeader({ backLabel, onBack, trail }: { backLabel: string; onBack: () => void; trail: Crumb[] }) {
  return (
    <header className="an-bar">
      <button type="button" className="an-back" onClick={onBack}>
        <span aria-hidden="true">←</span> {backLabel}
      </button>
      <nav className="an-trail" aria-label="Atlas hierarchy">
        <ol>
          {trail.map((crumb, i) => (
            <li key={`${i}-${crumb.label}`} aria-current={crumb.current ? 'page' : undefined}>{crumb.label}</li>
          ))}
        </ol>
      </nav>
      <AtlasSymbol className="an-bar__mark" />
    </header>
  )
}

/** Marks what kind of claim a record makes (master plan §3.4). */
export function BasisStamp({ label }: { label: string }) {
  return <span className="an-stamp">{label}</span>
}
