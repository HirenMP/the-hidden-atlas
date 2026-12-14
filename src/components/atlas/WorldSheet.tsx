import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { CONTINENT_GEO, GLOBE_OUTLINE_PATH, GRATICULE_PATH, LAND_PATH, WORLD_VIEW } from './worldGeo'
import { CONTINENTS } from './continents'

const { width: W, height: H } = WORLD_VIEW
const MAX_ZOOM = 6

export interface WorldSheetProps {
  selectedId: string | null
  onSelect: (id: string | null) => void
  /** Increments to request a view reset from the parent. */
  resetToken: number
}

/** Equal Earth world sheet built from Natural Earth outlines. Lazy-loaded; pure SVG, no WebGL. */
export default function WorldSheet({ selectedId, onSelect, resetToken }: WorldSheetProps) {
  const [view, setView] = useState({ k: 1, cx: W / 2, cy: H / 2 })
  const svgRef = useRef<SVGSVGElement>(null)
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)

  const apply = useCallback((k: number, cx: number, cy: number) => {
    const nk = Math.min(MAX_ZOOM, Math.max(1, k))
    const hw = W / nk / 2, hh = H / nk / 2
    setView({
      k: nk,
      cx: hw >= W / 2 ? W / 2 : Math.min(W - hw, Math.max(hw, cx)),
      cy: hh >= H / 2 ? H / 2 : Math.min(H - hh, Math.max(hh, cy)),
    })
  }, [])

  const [seenToken, setSeenToken] = useState(resetToken)
  if (seenToken !== resetToken) { setSeenToken(resetToken); setView({ k: 1, cx: W / 2, cy: H / 2 }) }

  // px per sheet unit under preserveAspectRatio="meet"
  const scale = () => {
    const r = svgRef.current?.getBoundingClientRect()
    return r ? Math.min(r.width / (W / view.k), r.height / (H / view.k)) : 1
  }
  useEffect(() => {
    const el = svgRef.current
    if (!el) return
    const onWheel = (e: WheelEvent) => { e.preventDefault(); apply(view.k * Math.exp(-e.deltaY * 0.0015), view.cx, view.cy) }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  })

  const onPointerDown = (e: PointerEvent) => { drag.current = { x: e.clientX, y: e.clientY, moved: false } }
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current
    if (!d || e.buttons === 0) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 5) return
    if (!d.moved) svgRef.current?.setPointerCapture(e.pointerId)
    d.moved = true; d.x = e.clientX; d.y = e.clientY
    const s = scale()
    apply(view.k, view.cx - dx / s, view.cy - dy / s)
  }
  const onPointerUp = () => { window.setTimeout(() => { drag.current = null }, 0) }
  const onKey = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget) return
    const step = 40 / view.k
    const actions: Record<string, () => void> = {
      ArrowLeft: () => apply(view.k, view.cx - step, view.cy), ArrowRight: () => apply(view.k, view.cx + step, view.cy),
      ArrowUp: () => apply(view.k, view.cx, view.cy - step), ArrowDown: () => apply(view.k, view.cx, view.cy + step),
      '+': () => apply(view.k * 1.4, view.cx, view.cy), '=': () => apply(view.k * 1.4, view.cx, view.cy),
      '-': () => apply(view.k / 1.4, view.cx, view.cy), '0': () => apply(1, W / 2, H / 2),
    }
    if (actions[e.key]) { e.preventDefault(); actions[e.key]() }
  }
  const pick = (id: string) => { if (!drag.current?.moved) onSelect(id === selectedId ? null : id) }
  const vbW = W / view.k, vbH = H / view.k
  const labelSize = 11 / view.k

  return (
    <>
      <svg
        ref={svgRef}
        className="ga-sheet"
        viewBox={`${view.cx - vbW / 2} ${view.cy - vbH / 2} ${vbW} ${vbH}`}
        preserveAspectRatio="xMidYMid meet"
        tabIndex={0}
        role="group"
        aria-label="World atlas sheet. Arrow keys pan, plus and minus zoom, zero resets. Continents are also listed beside the map."
        onKeyDown={onKey}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
      >
        <path d={GLOBE_OUTLINE_PATH} className="ga-ocean" />
        <path d={GRATICULE_PATH} className="ga-grat" />
        <path d={LAND_PATH} className="ga-land" />
        {CONTINENT_GEO.map((geo) => {
          const rec = CONTINENTS.find((c) => c.id === geo.id)
          if (!rec) return null
          const selected = selectedId === geo.id
          return (
            <path
              key={geo.id}
              d={geo.d}
              className={`ga-continent${selected ? ' ga-continent--selected' : ''}${selectedId && !selected ? ' ga-continent--dim' : ''}`}
              style={{ fill: rec.tint, stroke: rec.tint }}
              role="button" tabIndex={0}
              aria-label={`${rec.name}. Not yet surveyed.${selected ? ' Selected.' : ''}`}
              aria-pressed={selected}
              onClick={() => pick(geo.id)}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect(selected ? null : geo.id) } }}
            />
          )
        })}
        <path d={GLOBE_OUTLINE_PATH} className="ga-frame" />
        {CONTINENT_GEO.map((geo) => {
          const rec = CONTINENTS.find((c) => c.id === geo.id)
          return rec ? (
            <text key={geo.id} x={geo.label[0]} y={geo.label[1]} className={`ga-label${selectedId === geo.id ? ' ga-label--selected' : ''}`} style={{ fontSize: labelSize }} textAnchor="middle" aria-hidden="true">
              {rec.name.toUpperCase().split(' / ').map((part, i, all) => (
                <tspan key={part} x={geo.label[0]} dy={i === 0 ? (all.length > 1 ? '-0.5em' : 0) : '1.15em'}>{all.length > 1 && i === 0 ? `${part} /` : part}</tspan>
              ))}
            </text>
          ) : null
        })}
      </svg>
      <div className="an-controls" role="group" aria-label="Map view">
        <button type="button" onClick={() => apply(view.k * 1.4, view.cx, view.cy)} aria-label="Zoom in" disabled={view.k >= MAX_ZOOM}>+</button>
        <button type="button" onClick={() => apply(view.k / 1.4, view.cx, view.cy)} aria-label="Zoom out" disabled={view.k <= 1}>−</button>
        <button type="button" onClick={() => apply(1, W / 2, H / 2)} aria-label="Reset view" disabled={view.k === 1 && view.cx === W / 2 && view.cy === H / 2}>Reset</button>
      </div>
    </>
  )
}
