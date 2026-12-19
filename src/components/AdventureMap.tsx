import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { locations as defaultLocations } from '../data/locations'
import { FOREST_REGIONS, FOREST_SITES } from '../game/forestData'
import type { Location, Screen } from '../types/game'
import { AtlasHeader, BasisStamp } from './atlas/AtlasHeader'
import {
  getCurrentLocationId, locationStatus, PLOTTED_LOCATION_IDS, RECORD_BASIS_LABEL, STATUS_LABEL, type LocationStatus,
} from './atlas/atlasData'
import GlobalAtlas from './atlas/GlobalAtlas'
import { SurveyCanvas } from './atlas/SurveyCanvas'
import { SHEET_SIZE } from './atlas/surveyTerrain'
import './atlas/atlas.css'

interface AdventureMapProps {
  initialLevel?: 'global' | 'basin'
  onLevelChange?: (level: 'global' | 'basin') => void
  locations?: Location[]
  readOnly?: boolean
  /** Presentation only: locations whose chapter is finished (derived from story state by the caller). */
  completedLocationIds?: number[]
  onNavigate: (screen: Screen) => void
  onSelectLocation?: (location: Location) => void
}

type Selection = { kind: 'region'; id: string } | { kind: 'location'; id: number } | null
const MAX_ZOOM = 5

function Glyph({ status, current }: { status: LocationStatus; current?: boolean }) {
  return (
    <svg viewBox="-16 -16 32 32" width="22" height="22" aria-hidden="true" focusable="false">
      {current && <circle r="14" className="an-glyph__current" />}
      {status === 'completed' ? (
        <><circle r="9" className="an-glyph__done" /><path d="M-4 0l3 3.5 5.5-7" className="an-glyph__tick" /></>
      ) : status === 'available' ? (
        <><circle r="9" className="an-glyph__ring" /><circle r="3" className="an-glyph__dot" /></>
      ) : (
        <circle r="7" className="an-glyph__none" />
      )}
    </svg>
  )
}

/** Presentation memory only (not persisted): returning from a dossier lands back on the survey the player left. */

/**
 * Escape steps back one level on the in-play Atlas screen, like every other overlay. It stays inert while
 * any modal dialog is open: Home's browse dialog and the dossier dialogs handle their own cancel.
 */
function useEscapeBack(back: (() => void) | null) {
  const latest = useRef(back)
  useEffect(() => { latest.current = back }, [back])
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || event.repeat || !latest.current) return
      if (document.querySelector('dialog[open]')) return
      const target = event.target
      if (target instanceof HTMLElement && target.closest('input,textarea,select,[contenteditable=true]')) return
      event.preventDefault()
      latest.current()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
}

export default function AdventureMap(props: AdventureMapProps) {
  const [level, setLevel] = useState<'global' | 'basin'>(props.initialLevel ?? 'global')
  const go = (next: 'global' | 'basin') => { props.onLevelChange?.(next); setLevel(next) }
  const { locations = defaultLocations, completedLocationIds = [], readOnly = false, onNavigate, onSelectLocation } = props
  useEscapeBack(level === 'global' && !readOnly ? () => { go('global'); onNavigate('world') } : null)
  if (level === 'basin') return <BasinSurvey {...props} onBackToGlobal={() => go('global')} />
  const currentId = getCurrentLocationId(locations, completedLocationIds)
  const current = locations.find((l) => l.id === currentId)
  return (
    <GlobalAtlas
      readOnly={readOnly}
      current={current}
      onHome={() => { go('global'); onNavigate('home') }}
      onOpenBasin={() => go('basin')}
      onOpenCurrent={() => { if (current && !readOnly) onSelectLocation?.(current) }}
      onResume={() => { go('global'); onNavigate('world') }}
    />
  )
}

function BasinSurvey({
  locations = defaultLocations,
  readOnly = false,
  completedLocationIds = [],
  onNavigate,
  onSelectLocation,
  onBackToGlobal,
}: AdventureMapProps & { onBackToGlobal: () => void }) {
  const [selection, setSelection] = useState<Selection>(null)
  useEscapeBack(selection ? () => setSelection(null) : onBackToGlobal)
  const [view, setView] = useState({ k: 1, cx: 0.5, cy: 0.5 })
  const [animate, setAnimate] = useState(false)
  const [vp, setVp] = useState({ w: 800, h: 600 })
  const viewport = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null)

  const currentId = useMemo(() => getCurrentLocationId(locations, completedLocationIds), [locations, completedLocationIds])
  const siteOf = (id: number) => FOREST_SITES.find((s) => s.locationId === id)
  const regionOf = useCallback((id: number) => {
    const site = FOREST_SITES.find((s) => s.locationId === id)
    return FOREST_REGIONS.find((r) => r.name === site?.regionName)
  }, [])
  const surveyedRegionIds = useMemo(
    () => new Set(locations.filter((l) => l.unlocked).map((l) => regionOf(l.id)?.id).filter(Boolean) as string[]),
    [locations, regionOf],
  )

  // ---- viewport sizing and clamped view ----
  useEffect(() => {
    const el = viewport.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setVp({ w: entry.contentRect.width, h: entry.contentRect.height }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const box = Math.max(200, Math.min(vp.w, vp.h))
  const clampC = useCallback((c: number, k: number, size: number) => {
    const half = size / (2 * box * k)
    return half >= 0.5 ? 0.5 : Math.min(1 - half, Math.max(half, c))
  }, [box])
  const setClamped = useCallback((k: number, cx: number, cy: number, smooth = false) => {
    const nk = Math.min(MAX_ZOOM, Math.max(1, k))
    setAnimate(smooth)
    setView({ k: nk, cx: clampC(cx, nk, vp.w), cy: clampC(cy, nk, vp.h) })
  }, [clampC, vp.w, vp.h])

  const zoomBy = (factor: number, anchor?: { x: number; y: number }) => {
    const nk = Math.min(MAX_ZOOM, Math.max(1, view.k * factor))
    if (!anchor) return setClamped(nk, view.cx, view.cy, true)
    const sx = anchor.x - vp.w / 2, sy = anchor.y - vp.h / 2
    const px = view.cx + sx / (box * view.k), py = view.cy + sy / (box * view.k)
    setClamped(nk, px - sx / (box * nk), py - sy / (box * nk))
  }
  const focusOn = (x: number, y: number) => setClamped(2.4, x / SHEET_SIZE, y / SHEET_SIZE, true)

  useEffect(() => {
    const el = viewport.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = el.getBoundingClientRect()
      zoomBy(Math.exp(-e.deltaY * 0.0015), { x: e.clientX - r.left, y: e.clientY - r.top })
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  })

  const onPointerDown = (e: PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, moved: false }
  }
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current
    if (!d || e.buttons === 0) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 5) return
    if (!d.moved) viewport.current?.setPointerCapture(e.pointerId)
    d.moved = true
    d.x = e.clientX; d.y = e.clientY
    setClamped(view.k, view.cx - dx / (box * view.k), view.cy - dy / (box * view.k))
  }
  const onPointerUp = () => { window.setTimeout(() => { drag.current = null }, 0) }
  const onViewportKey = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget) return
    const step = 0.08 / view.k
    const map: Record<string, () => void> = {
      ArrowLeft: () => setClamped(view.k, view.cx - step, view.cy),
      ArrowRight: () => setClamped(view.k, view.cx + step, view.cy),
      ArrowUp: () => setClamped(view.k, view.cx, view.cy - step),
      ArrowDown: () => setClamped(view.k, view.cx, view.cy + step),
      '+': () => zoomBy(1.4), '=': () => zoomBy(1.4), '-': () => zoomBy(1 / 1.4), '0': () => setClamped(1, 0.5, 0.5, true),
    }
    if (map[e.key]) { e.preventDefault(); map[e.key]() }
  }

  const select = (next: Selection) => { if (!drag.current?.moved) setSelection(next) }
  const open = (location: Location) => { if (!readOnly && location.unlocked) onSelectLocation?.(location) }
  const current = locations.find((l) => l.id === currentId)
  const currentSite = current ? siteOf(current.id) : undefined
  const selectedLocation = selection?.kind === 'location' ? locations.find((l) => l.id === selection.id) : undefined
  const selectedRegion = selection?.kind === 'region' ? FOREST_REGIONS.find((r) => r.id === selection.id) : undefined
  const unit = SHEET_SIZE / box
  const sheetStyle = {
    width: box, height: box,
    transform: `translate(${vp.w / 2 - view.cx * box * view.k}px, ${vp.h / 2 - view.cy * box * view.k}px) scale(${view.k})`,
  }
  const completedCount = locations.filter((l) => completedLocationIds.includes(l.id)).length
  const regionName = (id: number) => regionOf(id)?.name

  return (
    <main className="an-screen">
      <AtlasHeader
        backLabel="Global atlas"
        onBack={onBackToGlobal}
        trail={[
          { label: 'The Hidden Atlas' },
          { label: 'Global atlas' },
          { label: 'Survey 01 · The Forest Basin', current: !selection },
          ...(selectedRegion ? [{ label: selectedRegion.name, current: true }] : []),
          ...(selectedLocation ? [{ label: selectedLocation.name, current: true }] : []),
        ]}
      />

      <div className="an-map-layout">
        {/* ---------------- Survey sheet ---------------- */}
        <section className="an-sheet-wrap" aria-label="Survey map of the Forest Basin">
          <div
            ref={viewport}
            className="an-viewport"
            tabIndex={0}
            role="group"
            aria-label="Survey sheet. Arrow keys pan, plus and minus zoom, zero resets. Locations are also listed beside the map."
            onKeyDown={onViewportKey}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          >
            <div className={`an-sheet${animate ? ' an-sheet--animate' : ''}`} style={sheetStyle}>
              <SurveyCanvas className="an-sheet__terrain" px={960} />
              <svg className="an-sheet__overlay" viewBox={`0 0 ${SHEET_SIZE} ${SHEET_SIZE}`}>
                <defs>
                  <pattern id="an-hatch" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(40)">
                    <rect width="26" height="26" fill="#d9d6c4" fillOpacity="0.9" />
                    <path d="M0 0V26" stroke="#8a8670" strokeOpacity="0.28" strokeWidth="2" />
                  </pattern>
                </defs>
                {/* reference grid */}
                <g className="an-grid">
                  {Array.from({ length: 7 }, (_, i) => (i + 1) * 400).map((p) => (
                    <g key={p}><path d={`M${p} 0V${SHEET_SIZE}M0 ${p}H${SHEET_SIZE}`} /></g>
                  ))}
                </g>
                {FOREST_REGIONS.map((region) => {
                  const surveyed = surveyedRegionIds.has(region.id)
                  const { x, y, w, h } = region.rect
                  const dim = selectedRegion && selectedRegion.id !== region.id
                  return (
                    <g key={region.id}>
                      {!surveyed && <rect x={x} y={y} width={w} height={h} fill="url(#an-hatch)" />}
                      {dim && surveyed && <rect x={x} y={y} width={w} height={h} className="an-dim" />}
                      <rect x={x} y={y} width={w} height={h}
                        className={`an-region${selectedRegion?.id === region.id ? ' an-region--selected' : ''}`}
                        onClick={() => select({ kind: 'region', id: region.id })} />
                      <g transform={`translate(${x + 40} ${y + 70}) scale(${unit / view.k})`} className={`an-maplabel${box < 520 ? ' an-maplabel--compact' : ''}`}>
                        <text className="an-maplabel__region">{region.name.toUpperCase()}</text>
                        {!surveyed && <text y="20" className="an-maplabel__note">UNSURVEYED</text>}
                      </g>
                    </g>
                  )
                })}
                {locations.filter((l) => PLOTTED_LOCATION_IDS.includes(l.id) && l.unlocked).map((location) => {
                  const site = siteOf(location.id)
                  if (!site) return null
                  const status = locationStatus(location, completedLocationIds)
                  const isCurrent = location.id === currentId
                  const isSel = selection?.kind === 'location' && selection.id === location.id
                  return (
                    <g
                      key={location.id}
                      transform={`translate(${site.worldPosition.x} ${site.worldPosition.y}) scale(${unit / view.k})`}
                      className={`an-marker an-marker--${status}${isSel ? ' an-marker--selected' : ''}`}
                      role="button"
                      tabIndex={0}
                      aria-label={`${location.name}. ${STATUS_LABEL[status]}${isCurrent ? ', current expedition' : ''}.`}
                      onClick={() => select({ kind: 'location', id: location.id })}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelection({ kind: 'location', id: location.id }) } }}
                    >
                      <circle r="26" className="an-marker__hit" />
                      {isCurrent && <circle r="17" className="an-glyph__current" />}
                      {status === 'completed'
                        ? <><circle r="10" className="an-glyph__done" /><path d="M-4.5 0l3.3 4 6-7.5" className="an-glyph__tick" /></>
                        : <><circle r="10" className="an-glyph__ring" /><circle r="3.4" className="an-glyph__dot" /></>}
                      <text x="18" y="5" className="an-marker__label">{location.name}</text>
                    </g>
                  )
                })}
              </svg>
            </div>

            <div className="an-controls" role="group" aria-label="Map view">
              <button type="button" onClick={() => zoomBy(1.4)} aria-label="Zoom in" disabled={view.k >= MAX_ZOOM}>+</button>
              <button type="button" onClick={() => zoomBy(1 / 1.4)} aria-label="Zoom out" disabled={view.k <= 1}>−</button>
              <button type="button" onClick={() => setClamped(1, 0.5, 0.5, true)} aria-label="Fit whole survey">Fit</button>
              {currentSite && PLOTTED_LOCATION_IDS.includes(currentId ?? -1) && (
                <button type="button" onClick={() => focusOn(currentSite.worldPosition.x, currentSite.worldPosition.y)}>Current</button>
              )}
            </div>
          </div>
          <p className="an-sheet__caption">
            Survey 01 · schematic sheet · relief drawn from the expedition’s terrain model · reference grid is a sheet index
          </p>
        </section>

        {/* ---------------- Dossier column ---------------- */}
        <aside className="an-dossier" aria-label="Survey notes">
          <div className="an-dossier__head">
            <p className="an-kicker">Survey 01</p>
            <h1 className="an-title">The Forest Basin</h1>
            <BasisStamp label={RECORD_BASIS_LABEL.fiction} />
          </div>

          {selectedLocation ? (
            <LocationNote
              location={selectedLocation}
              status={locationStatus(selectedLocation, completedLocationIds)}
              region={regionName(selectedLocation.id)}
              previous={locations[locations.findIndex((l) => l.id === selectedLocation.id) - 1]?.name}
              readOnly={readOnly}
              onOpen={() => open(selectedLocation)}
              onClear={() => setSelection(null)}
            />
          ) : selectedRegion ? (
            <div className="an-note">
              <p className="an-kicker">Region</p>
              <h2>{selectedRegion.name}</h2>
              {surveyedRegionIds.has(selectedRegion.id) ? (
                <>
                  <p className="an-mono">{selectedRegion.ancientTitle}</p>
                  <p>{selectedRegion.description}</p>
                </>
              ) : (
                <p>Unsurveyed. No mission in this region is available yet.</p>
              )}
              <button type="button" className="an-link" onClick={() => setSelection(null)}>← Whole survey</button>
            </div>
          ) : (
            <div className="an-note">
              <p>
                The first charted expedition of the atlas. Everything on this sheet is fiction; it places the
                Forest Basin nowhere on Earth. Further surveys are not yet charted.
              </p>
              <dl className="an-facts">
                <div><dt>Locations on file</dt><dd>{locations.length}</dd></div>
                <div><dt>Completed</dt><dd>{completedCount}</dd></div>
              </dl>
              {!readOnly && current && (
                <div className="an-actions">
                  <button type="button" className="an-button an-button--primary" onClick={() => open(current)}>
                    <span>Current expedition</span><strong>{current.name}</strong>
                  </button>
                  <button type="button" className="an-button" onClick={() => onNavigate('world')}>
                    <span>Return to the field</span><strong>Resume exploring</strong>
                  </button>
                </div>
              )}
              <h2 className="an-subhead">Regions</h2>
              <ul className="an-list">
                {FOREST_REGIONS.map((region) => (
                  <li key={region.id}>
                    <button type="button" className="an-row" onClick={() => setSelection({ kind: 'region', id: region.id })}>
                      <span>{region.name}</span>
                      <span className="an-row__meta">{surveyedRegionIds.has(region.id) ? 'Surveyed' : 'Unsurveyed'}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <h2 className="an-subhead">Locations</h2>
          <ol className="an-list an-list--index">
            {locations.map((location) => {
              const status = locationStatus(location, completedLocationIds)
              const active = selection?.kind === 'location' && selection.id === location.id
              return (
                <li key={location.id}>
                  <button
                    type="button"
                    className={`an-row an-row--${status}${active ? ' an-row--active' : ''}`}
                    aria-disabled={status === 'unavailable' || undefined}
                    aria-current={active || undefined}
                    onClick={() => setSelection({ kind: 'location', id: location.id })}
                  >
                    <Glyph status={status} current={location.id === currentId && status !== 'unavailable'} />
                    <span className="an-row__name">{location.name}</span>
                    <span className="an-row__meta">{STATUS_LABEL[status]}</span>
                  </button>
                </li>
              )
            })}
          </ol>

          <h2 className="an-subhead">Legend</h2>
          <ul className="an-legend">
            <li><Glyph status="available" current /> Current expedition</li>
            <li><Glyph status="available" /> Available location</li>
            <li><Glyph status="completed" /> Completed location</li>
            <li><span className="an-swatch an-swatch--hatch" aria-hidden="true" /> Unsurveyed region (no mission yet)</li>
            <li><span className="an-swatch an-swatch--contour" aria-hidden="true" /> Contour; heavier line every fifth</li>
            <li><span className="an-swatch an-swatch--water" aria-hidden="true" /> Watercourse in the terrain model</li>
          </ul>
        </aside>
      </div>
    </main>
  )
}

function LocationNote({ location, status, region, previous, readOnly, onOpen, onClear }: {
  location: Location; status: LocationStatus; region?: string; previous?: string
  readOnly: boolean; onOpen: () => void; onClear: () => void
}) {
  return (
    <div className="an-note">
      <p className="an-kicker">Location 0{location.id} · {STATUS_LABEL[status]}</p>
      <h2>{location.name}</h2>
      {region && <p className="an-mono">{region}</p>}
      {status === 'unavailable' ? (
        <p>Not yet reached.{previous ? ` Complete ${previous} to open this record.` : ''}</p>
      ) : (
        <>
          <p>{location.description}</p>
          {readOnly ? <button type="button" className="an-button" disabled>Read only · {location.name}</button> : (
            <button type="button" className="an-button an-button--primary" onClick={onOpen}>
              <span>{status === 'completed' ? 'Revisit' : 'Open'} dossier</span><strong>{location.name} →</strong>
            </button>
          )}
        </>
      )}
      <button type="button" className="an-link" onClick={onClear}>← Whole survey</button>
    </div>
  )
}
