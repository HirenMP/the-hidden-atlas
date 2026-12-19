import { useState } from 'react'
import type { Screen } from '../types/game'
import { AtlasLockup, AtlasWordmark } from './brand/AtlasBrand'
import { CinematicScene } from './brand/CinematicScene'
import { useGameDialog } from './useGameDialog'
import './HomeScreen.css'

/** Read-only summary of the existing save/story state, supplied by App. */
export interface HomeProgress {
  chapterLabel: string
  chapterTitle: string
  level: number
  xp: number
  relics: string[]
  sitesRestored: number
}

interface HomeScreenProps {
  existing: boolean
  onNew: () => void
  resumeNote?: string
  progress: HomeProgress
  onNavigate: (screen: Screen) => void
  onOpenJournal: () => void
  onOpenSettings: () => void
}

interface MenuItemProps {
  index: string
  title: string
  detail: string
  onClick: () => void
  primary?: boolean
  haspopup?: boolean
}

function MenuItem({ index, title, detail, onClick, primary, haspopup }: MenuItemProps) {
  return (
    <li>
      <button type="button" className={`atlas-entry${primary ? ' atlas-entry--primary' : ''}`}
        onClick={onClick} aria-haspopup={haspopup ? 'dialog' : undefined}>
        <span className="atlas-entry__index" aria-hidden="true">{index}</span>
        <span className="atlas-entry__text">
          <span className="atlas-entry__title">{title}</span>
          <span className="atlas-entry__detail">{detail}</span>
        </span>
      </button>
    </li>
  )
}

function ExplorerProfile({ open, progress, onClose }: { open: boolean; progress: HomeProgress; onClose: () => void }) {
  const ref = useGameDialog(open)
  if (!open) return null
  return (
    <dialog ref={ref} className="atlas-sheet atlas-sheet--record" aria-labelledby="atlas-profile-title" onClose={onClose}>
      <p className="atlas-label">Expedition personnel record · Survey 01</p>
      <h2 id="atlas-profile-title">Explorer</h2>
      <dl className="atlas-sheet__record">
        <div><dt>Name</dt><dd className="atlas-sheet__unset">Not recorded in this build</dd></div>
        <div><dt>Current assignment</dt><dd>{progress.chapterLabel} · {progress.chapterTitle}</dd></div>
        <div><dt>Field level</dt><dd>{progress.level}</dd></div>
        <div><dt>Experience</dt><dd>{progress.xp} XP</dd></div>
        <div><dt>Sites restored</dt><dd>{progress.sitesRestored}</dd></div>
        <div><dt>Relics recovered</dt><dd>{progress.relics.length}</dd></div>
      </dl>
      <h3 className="atlas-label">Relics on file</h3>
      {progress.relics.length ? (
        <ul className="atlas-sheet__relics">{progress.relics.map((relic) => <li key={relic}>{relic}</li>)}</ul>
      ) : (
        <p className="atlas-sheet__empty">None yet. The first expedition is still ahead.</p>
      )}
      <p className="atlas-sheet__current">
        Outfit, headwear and backpack are not yet available. All records above are taken from the current save and are fiction (project canon).
      </p>
      <button type="button" className="atlas-sheet__close" onClick={onClose} autoFocus>Close</button>
    </dialog>
  )
}

function HomeScreen({ existing, onNew, resumeNote, progress, onNavigate, onOpenJournal, onOpenSettings }: HomeScreenProps) {
  const [profileOpen, setProfileOpen] = useState(false)

  return (
    <div className="atlas-home" data-region="forest-basin">
      <CinematicScene />

      <header className="atlas-home__bar">
        <AtlasLockup />
      </header>

      <div className="atlas-home__stage">
        <section className="atlas-home__intro" aria-labelledby="atlas-title">
          <h1 id="atlas-title" className="atlas-home__title">
            <AtlasWordmark className="atlas-home__wordmark" />
          </h1>
          <p className="atlas-home__tagline">
            Places the maps left out. Find out why.
          </p>
        </section>

        <nav className="atlas-menu" aria-label="Adventure menu">
          <ul className="atlas-menu__list">
            <MenuItem primary index="01" title={existing ? "Continue Adventure" : "Start Expedition"}
              detail={resumeNote ?? `${progress.chapterLabel} · ${progress.chapterTitle}`}
              onClick={() => onNavigate('world')} />
            <MenuItem index="02" title="Forest Basin Expedition" detail="Global Atlas and expedition map"
              onClick={() => onNavigate('map')} />
            <MenuItem index="03" title="Journal" detail="Notes, relics and the codex"
              onClick={onOpenJournal} haspopup />
            <MenuItem index="04" title="Explorer Profile"
              detail={`Level ${progress.level} · ${progress.xp} XP`}
              onClick={() => setProfileOpen(true)} haspopup />
            <MenuItem index="05" title="Settings" detail="Sound, graphics and display"
              onClick={onOpenSettings} haspopup />
            {existing && <MenuItem index="06" title="New Expedition" detail="Review replacement options" onClick={onNew} haspopup />}
          </ul>
        </nav>

        <aside className="atlas-caption" aria-label="About this survey">
          <p className="atlas-caption__line">Survey 01 · The Forest Basin</p>
          <p className="atlas-caption__line">First of many. The rest of the atlas is not yet surveyed.</p>
        </aside>
      </div>

      <ExplorerProfile open={profileOpen} progress={progress} onClose={() => setProfileOpen(false)} />
    </div>
  )
}

export default HomeScreen
