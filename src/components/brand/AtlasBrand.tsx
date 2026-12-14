import './brand.css'
import { ATLAS_LETTER_PATH } from './wordmarkPath'

/** Original brand symbol: a surveyor's compass ring with a small arched doorway at its centre. */
export function AtlasSymbol({ className, title }: { className?: string; title?: string }) {
  return (
    <svg className={className} viewBox="0 0 120 120" role={title ? 'img' : undefined}
      aria-label={title} aria-hidden={title ? undefined : true} focusable="false">
      <g fill="none" stroke="currentColor">
        <circle cx="60" cy="60" r="55" strokeWidth="3" />
        <circle cx="60" cy="60" r="47" strokeWidth="1" />
        <path strokeWidth="2" d="M60 5v6M60 109v6M5 60h6M109 60h6M21 21l4 4M95 95l4 4M99 21l-4 4M25 95l-4 4" />
        <ellipse cx="60" cy="60" rx="22" ry="47" strokeWidth="1" opacity=".55" />
      </g>
      <path fill="currentColor" fillRule="evenodd"
        d="M60 12 L68 52 L100 60 L68 68 L60 108 L52 68 L20 60 L52 52 Z M52 72 V61 a8 8 0 0 1 16 0 V72 Z" />
    </svg>
  )
}

/** "THE HIDDEN" over hand-drawn ATLAS lettering. Colour follows `currentColor`. */
export function AtlasWordmark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 330 112" role="img" aria-label="The Hidden Atlas" focusable="false">
      <text x="165" y="19" textAnchor="middle" fill="currentColor" fontSize="16" letterSpacing="8"
        fontWeight="600" style={{ fontFamily: 'var(--atlas-font-display)' }}>THE HIDDEN</text>
      <path d="M0 14h56M274 14h56" stroke="currentColor" strokeWidth="1" fill="none" />
      <path transform="translate(0 34)" d={ATLAS_LETTER_PATH} fill="none" stroke="currentColor"
        strokeWidth="7" strokeLinecap="butt" strokeLinejoin="miter" />
    </svg>
  )
}

/** Compact header lockup: symbol + spaced small-caps name. */
export function AtlasLockup({ className }: { className?: string }) {
  return (
    <span className={`atlas-lockup ${className ?? ''}`}>
      <AtlasSymbol className="atlas-lockup__symbol" />
      <span className="atlas-lockup__name">The Hidden Atlas</span>
    </span>
  )
}
