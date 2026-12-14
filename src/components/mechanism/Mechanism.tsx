import type { ReactNode } from 'react'
import './mechanism.css'

/**
 * Presentation primitives for "an ancient mechanism found on an expedition". They know nothing
 * about water: a future puzzle family (counterweights, light, tuning...) can reuse the panel,
 * key and field note and supply its own tiles. No puzzle rule lives here.
 */

export function MechanismPanel({
  eyebrow,
  title,
  description,
  children,
  className = '',
}: {
  eyebrow: string
  title: string
  description?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`mech-panel ${className}`.trim()}>
      <header className="mech-panel__head">
        <p className="mech-eyebrow">{eyebrow}</p>
        <h2 className="mech-title">{title}</h2>
        {description && <p className="mech-desc">{description}</p>}
      </header>
      {children}
    </section>
  )
}

export interface MechanismKeyItem {
  id: string
  label: string
  /** Small inline drawing of the mark; the label always carries the meaning too. */
  mark: ReactNode
}

/** Legend explaining the marks used on the mechanism. State is never colour alone. */
export function MechanismKey({ items }: { items: MechanismKeyItem[] }) {
  return (
    <ul className="mech-key" aria-label="Key to the marks on the mechanism">
      {items.map((i) => (
        <li key={i.id}>
          <svg viewBox="0 0 40 40" className="mech-key__mark" aria-hidden="true">
            {i.mark}
          </svg>
          <span>{i.label}</span>
        </li>
      ))}
    </ul>
  )
}

/** A short note in the explorer's hand: hint, survey result or blockage. */
export function FieldNote({
  tone,
  label,
  children,
}: {
  tone: 'hint' | 'blocked' | 'restored'
  label: string
  children: ReactNode
}) {
  return (
    <div className={`mech-note mech-note--${tone}`}>
      <p className="mech-note__label">{label}</p>
      <p className="mech-note__text">{children}</p>
    </div>
  )
}

export interface MechanismControlSpec {
  id: string
  label: string
  onClick: () => void
  disabled?: boolean
  primary?: boolean
  glyph?: string
  hint?: string
}

/** Row of explicit actions (Undo, Hint, Restart, and a primary "run" action). */
export function MechanismActions({ controls, label }: { controls: MechanismControlSpec[]; label: string }) {
  return (
    <div className="mech-actions" role="group" aria-label={label}>
      {controls.map((c) => (
        <button
          key={c.id}
          type="button"
          className={`mech-btn${c.primary ? ' mech-btn--primary' : ''}`}
          onClick={c.onClick}
          disabled={c.disabled}
          title={c.hint}
        >
          {c.glyph && <span aria-hidden="true">{c.glyph}</span>}
          <span>{c.label}</span>
        </button>
      ))}
    </div>
  )
}
