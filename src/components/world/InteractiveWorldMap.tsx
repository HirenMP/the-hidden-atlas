import { useGameDialog } from '../useGameDialog'
import { memo, useEffect, useRef, useState } from 'react'
import {
  AQUEDUCT_OVERLOOK_POS_3D,
  AQUEDUCT_POS_3D,
  ASCENDING_WILDS_POS_3D,
  BLACKWATER_BASIN_POS_3D,
  BRIDGE_OF_WINDS_POS_3D,
  CAMP_POS_3D,
  CELESTIAL_OBSERVATORY_POS_3D,
  CROWN_OF_CLOUDSPIRE_POS_3D,
  DROWNED_BRIDGE_POS_3D,
  DROWNED_OVERLOOK_POS_3D,
  DROWNED_PANORAMA_POS_3D,
  ETERNAL_GROVE_POS_3D,
  FLOODED_SETTLEMENT_POS_3D,
  FORBIDDEN_THRESHOLD_POS_3D,
  FORGOTTEN_CATACOMBS_POS_3D,
  FORGOTTEN_STREETS_POS_3D,
  GATEWAY_ANCIENTS_POS_3D,
  getTerrainHeight3D,
  GIANT_ROOT_TUNNEL_POS_3D,
  GUARDIANS_HALL_POS_3D,
  HIDDEN_CAVE_POS_3D,
  HOLLOW_LABYRINTH_POS_3D,
  HOLLOW_PEAK_POS_3D,
  LAST_SANCTUARY_POS_3D,
  LOST_CITY_OVERLOOK_POS_3D,
  MONOLITH_ECHOES_POS_3D,
  PLAYABLE_HALF_EXTENT_3D,
  RESERVOIR_POS_3D,
  SHADOW_CAVE_POS_3D,
  SHADOW_THICKET_ENTRANCE_POS_3D,
  SKYFALL_CASCADE_POS_3D,
  SUNKEN_GATE_POS_3D,
  TEMPLE_CURRENTS_POS_3D,
  TERRAIN_SIZE_3D,
  WATERFALL_BASIN_POS_3D,
  WATERFALL_CAVE_POS_3D,
  WHISPERING_RAVINE_POS_3D,
} from '../../game/engine/WorldCoords'
import {
  FOG_CELL_SIZE_3D,
  getFogCellKey3D,
  getRegionAt3D,
  WORLD_REGIONS_PHASE6,
  type CustomWaypoint,
  type WorldRegionConfig,
} from '../../game/world/worldRegions'
import type { ForestSite } from '../../types/game'
import './InteractiveWorldMap.css'

interface InteractiveWorldMapProps {
  campaignMarks?: { name: string; position: { x: number; z: number } }[]
  isOpen: boolean
  playerPos3D: { x: number; z: number }
  facingYaw: number
  sites: ForestSite[]
  activeQuestSiteId: string | null
  exploredCells: string[]
  discoveredRegions: string[]
  discoveredViewpoints: string[]
  customWaypoints: CustomWaypoint[]
  onAddWaypoint: (wp: CustomWaypoint) => void
  onRemoveWaypoint: (id: string) => void
  onClose: () => void
}

const MAP_RES = 520
let cachedTerrainBitmap: HTMLCanvasElement | null = null

function getOrBuildTerrainBitmap(): HTMLCanvasElement | null {
  if (cachedTerrainBitmap) return cachedTerrainBitmap
  if (typeof document === 'undefined') return null
  const off = document.createElement('canvas')
  off.width = MAP_RES
  off.height = MAP_RES
  const ctx = off.getContext('2d')
  if (!ctx) return null

  const img = ctx.createImageData(MAP_RES, MAP_RES)
  const half = TERRAIN_SIZE_3D / 2
  for (let py = 0; py < MAP_RES; py++) {
    const z = (py / MAP_RES) * TERRAIN_SIZE_3D - half
    for (let px = 0; px < MAP_RES; px++) {
      const x = (px / MAP_RES) * TERRAIN_SIZE_3D - half
      const h = getTerrainHeight3D(x, z)
      const reg = getRegionAt3D(x, z)
      const shade = Math.max(0.45, Math.min(1.45, 0.82 + h * 0.045))

      let r = 24
      let g = 52
      let b = 38
      if (reg.id === 'drowned_valley') {
        r = 18
        g = 56
        b = 60
      } else if (reg.id === 'shadow_thicket') {
        r = 16
        g = 42
        b = 34
      } else if (reg.id === 'forgotten_ruins') {
        r = 28
        g = 54
        b = 46
      } else if (reg.id === 'cloudspire_ridge') {
        r = 46
        g = 62
        b = 64
      } else if (reg.id === 'abyssal_wilds') {
        r = 14
        g = 32
        b = 30
      }

      // River / Lagoon water tint
      if (h < -0.55) {
        r = 18
        g = 96
        b = 118
      }

      const idx = (py * MAP_RES + px) * 4
      img.data[idx] = Math.min(255, Math.round(r * shade))
      img.data[idx + 1] = Math.min(255, Math.round(g * shade))
      img.data[idx + 2] = Math.min(255, Math.round(b * shade))
      img.data[idx + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  cachedTerrainBitmap = off
  return off
}

const InteractiveWorldMap = memo(function InteractiveWorldMap({
  isOpen,
  playerPos3D,
  facingYaw,
  sites,
  activeQuestSiteId,
  exploredCells,
  discoveredRegions,
  discoveredViewpoints,
  customWaypoints,
  campaignMarks,
  onAddWaypoint,
  onRemoveWaypoint,
  onClose,
}: InteractiveWorldMapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [zoom, setZoom] = useState(1.15)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0, moved: false })
  const [selectedRegion, setSelectedRegion] = useState<WorldRegionConfig>(() =>
    getRegionAt3D(playerPos3D.x, playerPos3D.z)
  )
  const [filters, setFilters] = useState({
    missions: true,
    viewpoints: true,
    ruins: true,
    waypoints: true,
  })

  // Lazily built static elevation bitmap cached at module scope
  const baseTerrainBitmap = isOpen ? getOrBuildTerrainBitmap() : null

  const dialogRef = useGameDialog(isOpen)

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (!e.repeat && e.code === 'KeyM') {
        e.preventDefault()
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isOpen, onClose])

  useEffect(() => {
    if (!isOpen) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const w = canvas.width
    const h = canvas.height
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = '#06100c'
    ctx.fillRect(0, 0, w, h)

    const worldToScreen = (x3d: number, z3d: number) => ({
      sx: w / 2 + pan.x + (x3d / TERRAIN_SIZE_3D) * w * zoom,
      sy: h / 2 + pan.y + (z3d / TERRAIN_SIZE_3D) * h * zoom,
    })

    // 1. Draw Base Elevation Map
    if (baseTerrainBitmap) {
      const drawW = w * zoom
      const drawH = h * zoom
      const ox = w / 2 + pan.x - drawW / 2
      const oy = h / 2 + pan.y - drawH / 2
      ctx.drawImage(baseTerrainBitmap, ox, oy, drawW, drawH)
    }

    // 2. Fog of War Layer (obscure unexplored 30m cells)
    const exploredSet = new Set(exploredCells)
    const cellPx = (FOG_CELL_SIZE_3D / TERRAIN_SIZE_3D) * w * zoom
    const minC = Math.floor(-TERRAIN_SIZE_3D / 2 / FOG_CELL_SIZE_3D)
    const maxC = Math.ceil(TERRAIN_SIZE_3D / 2 / FOG_CELL_SIZE_3D)
    ctx.fillStyle = 'rgba(5, 11, 9, 0.84)'
    for (let cz = minC; cz < maxC; cz++) {
      for (let cx = minC; cx < maxC; cx++) {
        if (exploredSet.has(`${cx},${cz}`)) continue
        const { sx, sy } = worldToScreen(cx * FOG_CELL_SIZE_3D, cz * FOG_CELL_SIZE_3D)
        ctx.fillRect(sx, sy, cellPx + 0.7, cellPx + 0.7)
      }
    }

    // 3. Region Labels
    ctx.font = '700 11px Inter, sans-serif'
    ctx.textAlign = 'center'
    for (const reg of WORLD_REGIONS_PHASE6) {
      const { sx, sy } = worldToScreen(reg.center3D.x, reg.center3D.z)
      const known = discoveredRegions.includes(reg.id)
      ctx.fillStyle = known ? 'rgba(254, 243, 199, 0.86)' : 'rgba(148, 163, 184, 0.48)'
      ctx.fillText(known ? reg.name.toUpperCase() : 'UNCHARTED REGION', sx, sy)
    }

    // 4. Camp & Ruins Markers
    const drawPin = (x3: number, z3: number, color: string, label: string, alwaysShow = false) => {
      const key = getFogCellKey3D(x3, z3)
      if (!alwaysShow && !exploredSet.has(key)) return
      const { sx, sy } = worldToScreen(x3, z3)
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(sx, sy, 5, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#e2e8f0'
      ctx.font = '600 10px Inter, sans-serif'
      ctx.fillText(label, sx, sy - 9)
    }
    if (filters.ruins) {
      drawPin(CAMP_POS_3D.x, CAMP_POS_3D.z, '#fb923c', 'Base Camp', true)
      drawPin(HIDDEN_CAVE_POS_3D.x, HIDDEN_CAVE_POS_3D.z, '#38bdf8', 'Hidden Cave')
      drawPin(WATERFALL_BASIN_POS_3D.x, WATERFALL_BASIN_POS_3D.z, '#22d3ee', 'Emerald Cascade')
      drawPin(WATERFALL_CAVE_POS_3D.x, WATERFALL_CAVE_POS_3D.z, '#f59e0b', 'Waterfall Cave')
      drawPin(DROWNED_BRIDGE_POS_3D.x, DROWNED_BRIDGE_POS_3D.z, '#94a3b8', 'Stone Bridge')
      drawPin(FLOODED_SETTLEMENT_POS_3D.x, FLOODED_SETTLEMENT_POS_3D.z, '#34d399', 'Flooded Settlement')
      drawPin(GIANT_ROOT_TUNNEL_POS_3D.x, GIANT_ROOT_TUNNEL_POS_3D.z, '#10b981', 'Giant Root Tunnel')
      drawPin(WHISPERING_RAVINE_POS_3D.x, WHISPERING_RAVINE_POS_3D.z, '#38bdf8', 'Whispering Ravine')
      drawPin(SHADOW_CAVE_POS_3D.x, SHADOW_CAVE_POS_3D.z, '#f59e0b', 'Hidden Forest Cave')
      drawPin(GATEWAY_ANCIENTS_POS_3D.x, GATEWAY_ANCIENTS_POS_3D.z, '#fde68a', 'Gateway of Ancients')
      drawPin(FORGOTTEN_STREETS_POS_3D.x, FORGOTTEN_STREETS_POS_3D.z, '#a7f3d0', 'Forgotten Streets')
      drawPin(GUARDIANS_HALL_POS_3D.x, GUARDIANS_HALL_POS_3D.z, '#10b981', 'Hall of Guardians')
      drawPin(TEMPLE_CURRENTS_POS_3D.x, TEMPLE_CURRENTS_POS_3D.z, '#38bdf8', 'Temple of Currents')
      drawPin(BRIDGE_OF_WINDS_POS_3D.x, BRIDGE_OF_WINDS_POS_3D.z, '#94a3b8', 'Bridge of Winds')
      drawPin(SKYFALL_CASCADE_POS_3D.x, SKYFALL_CASCADE_POS_3D.z, '#22d3ee', 'Skyfall Cascade')
      drawPin(HOLLOW_PEAK_POS_3D.x, HOLLOW_PEAK_POS_3D.z, '#f59e0b', 'Hollow Peak')
      drawPin(CELESTIAL_OBSERVATORY_POS_3D.x, CELESTIAL_OBSERVATORY_POS_3D.z, '#a7f3d0', 'Observatory')
    }

    // 5. Mission Sites
    if (filters.missions) {
      const missionCoords: Record<string, { x: number; z: number }> = {
        site_sunken_gate: SUNKEN_GATE_POS_3D,
        site_whispering_aqueduct: AQUEDUCT_POS_3D,
        site_silent_reservoir: RESERVOIR_POS_3D,
      }
      for (const site of sites) {
        const pos = missionCoords[site.id]
        if (!pos) continue
        const isVisible =
          site.status === 'restored' ||
          site.id === activeQuestSiteId ||
          exploredSet.has(getFogCellKey3D(pos.x, pos.z))
        if (!isVisible) continue

        const { sx, sy } = worldToScreen(pos.x, pos.z)
        if (site.id === activeQuestSiteId) {
          ctx.strokeStyle = '#fbbf24'
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.arc(sx, sy, 9, 0, Math.PI * 2)
          ctx.stroke()
        }
        ctx.fillStyle = site.status === 'restored' ? '#34d399' : '#22d3ee'
        ctx.beginPath()
        ctx.arc(sx, sy, 5.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#fef3c7'
        ctx.font = '700 10px Inter, sans-serif'
        ctx.fillText(site.name, sx, sy + 16)
      }
    }

    if (filters.missions) {
      for (const mark of campaignMarks ?? []) drawPin(mark.position.x, mark.position.z, '#8cf2b8', mark.name, true)
    }

    // 6. Discovered Viewpoints
    if (filters.viewpoints) {
      const vps = [
        { id: 'viewpoint_drowned_overlook', label: 'Drowned Overlook', pos: DROWNED_OVERLOOK_POS_3D },
        { id: 'viewpoint_drowned_panorama', label: 'Drowned Panorama', pos: DROWNED_PANORAMA_POS_3D },
        { id: 'viewpoint_shadow_thicket_entrance', label: 'Shadow Thicket', pos: SHADOW_THICKET_ENTRANCE_POS_3D },
        { id: 'viewpoint_aqueduct_overlook', label: 'Aqueduct Overlook', pos: AQUEDUCT_OVERLOOK_POS_3D },
        { id: 'viewpoint_lost_city_overlook', label: 'Lost City Overlook', pos: LOST_CITY_OVERLOOK_POS_3D },
        { id: 'viewpoint_ascending_wilds', label: 'Ascending Wilds', pos: ASCENDING_WILDS_POS_3D },
        { id: 'viewpoint_crown_of_cloudspire', label: 'Crown of Cloudspire', pos: CROWN_OF_CLOUDSPIRE_POS_3D },
        { id: 'viewpoint_forbidden_threshold', label: 'Forbidden Threshold', pos: FORBIDDEN_THRESHOLD_POS_3D },
        { id: 'viewpoint_eternal_grove', label: 'Eternal Grove', pos: ETERNAL_GROVE_POS_3D },
        { id: 'viewpoint_hollow_labyrinth', label: 'Hollow Labyrinth', pos: HOLLOW_LABYRINTH_POS_3D },
        { id: 'viewpoint_blackwater_basin', label: 'Blackwater Basin', pos: BLACKWATER_BASIN_POS_3D },
        { id: 'viewpoint_monolith_echoes', label: 'Monolith of Echoes', pos: MONOLITH_ECHOES_POS_3D },
        { id: 'viewpoint_forgotten_catacombs', label: 'Forgotten Catacombs', pos: FORGOTTEN_CATACOMBS_POS_3D },
        { id: 'viewpoint_last_sanctuary', label: 'The Last Sanctuary', pos: LAST_SANCTUARY_POS_3D },
      ]
      for (const vp of vps) {
        if (!discoveredViewpoints.includes(vp.id) && !exploredSet.has(getFogCellKey3D(vp.pos.x, vp.pos.z))) {
          continue
        }
        const { sx, sy } = worldToScreen(vp.pos.x, vp.pos.z)
        ctx.fillStyle = '#fde68a'
        ctx.beginPath()
        ctx.moveTo(sx, sy - 6)
        ctx.lineTo(sx + 6, sy)
        ctx.lineTo(sx, sy + 6)
        ctx.lineTo(sx - 6, sy)
        ctx.closePath()
        ctx.fill()
        ctx.fillStyle = '#fde68a'
        ctx.font = '600 10px Inter, sans-serif'
        ctx.fillText(vp.label, sx, sy - 9)
      }
    }

    // 7. Custom Waypoints
    if (filters.waypoints) {
      for (const wp of customWaypoints) {
        const { sx, sy } = worldToScreen(wp.x3d, wp.z3d)
        ctx.strokeStyle = '#f472b6'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(sx, sy, 7, 0, Math.PI * 2)
        ctx.stroke()
        ctx.fillStyle = '#f472b6'
        ctx.beginPath()
        ctx.arc(sx, sy, 3.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillText(wp.label, sx, sy - 11)
      }
    }

    // 8. Live Explorer Marker & Heading
    const pScreen = worldToScreen(playerPos3D.x, playerPos3D.z)
    const fx = -Math.sin(facingYaw)
    const fy = -Math.cos(facingYaw)
    const angle = Math.atan2(fy, fx)
    ctx.save()
    ctx.translate(pScreen.sx, pScreen.sy)
    ctx.rotate(angle)
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = '#10b981'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(9, 0)
    ctx.lineTo(-6, -5)
    ctx.lineTo(-3, 0)
    ctx.lineTo(-6, 5)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }, [
    isOpen,
    baseTerrainBitmap,
    zoom,
    pan,
    exploredCells,
    discoveredRegions,
    discoveredViewpoints,
    campaignMarks,
    customWaypoints,
    sites,
    activeQuestSiteId,
    playerPos3D,
    facingYaw,
    filters,
  ])

  if (!isOpen) return null

  const totalPlayableCells = Math.pow(
    Math.ceil((PLAYABLE_HALF_EXTENT_3D * 2) / FOG_CELL_SIZE_3D),
    2
  )
  const discoveryPct = Math.min(
    100,
    Math.round((exploredCells.length / totalPlayableCells) * 100)
  )

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (dragStartRef.current.moved) return
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const cx = ((e.clientX - rect.left) / rect.width) * canvas.width
    const cy = ((e.clientY - rect.top) / rect.height) * canvas.height
    const x3d = ((cx - canvas.width / 2 - pan.x) / (canvas.width * zoom)) * TERRAIN_SIZE_3D
    const z3d = ((cy - canvas.height / 2 - pan.y) / (canvas.height * zoom)) * TERRAIN_SIZE_3D

    // Prevent placing waypoints outside playable terrain
    if (Math.abs(x3d) > PLAYABLE_HALF_EXTENT_3D || Math.abs(z3d) > PLAYABLE_HALF_EXTENT_3D) {
      return
    }

    setSelectedRegion(getRegionAt3D(x3d, z3d))
    onAddWaypoint({
      id: `wp_${Date.now()}`,
      label: `Waypoint (${Math.round(x3d)}, ${Math.round(z3d)})`,
      x3d: Math.round(x3d),
      z3d: Math.round(z3d),
    })
  }

  return (
    <dialog
      ref={dialogRef}
      className="world-map-overlay game-modal-overlay"
      onCancel={(event) => { event.preventDefault(); onClose() }}
      aria-label="Archaeological World Map"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="world-map-modal">
        <header className="world-map-header">
          <div>
            <span className="map-eyebrow">The Hidden Atlas · Field chart</span>
            <h2>The Lost Basin — Six Regions ({discoveryPct}% Charted)</h2>
          </div>
          <div className="map-header-actions">
            <button
              type="button"
              className="map-ctrl-btn"
              onClick={() => {
                setPan({
                  x: -(playerPos3D.x / TERRAIN_SIZE_3D) * MAP_RES * zoom,
                  y: -(playerPos3D.z / TERRAIN_SIZE_3D) * MAP_RES * zoom,
                })
              }}
            >
              Centre on explorer
            </button>
            <button type="button" className="map-ctrl-btn" onClick={onClose}>
              Close [M]
            </button>
          </div>
        </header>

        <div className="world-map-body">
          {/* Interactive Chart Canvas */}
          <div className="map-canvas-wrap">
            <canvas
              ref={canvasRef}
              width={MAP_RES}
              height={MAP_RES}
              className="world-map-canvas"
              onWheel={(e) => {
                e.preventDefault()
                setZoom((z) => Math.max(0.8, Math.min(2.6, z - e.deltaY * 0.001)))
              }}
              onMouseDown={(e) => {
                setDragging(true)
                dragStartRef.current = {
                  x: e.clientX,
                  y: e.clientY,
                  panX: pan.x,
                  panY: pan.y,
                  moved: false,
                }
              }}
              onMouseMove={(e) => {
                if (!dragging) return
                const dx = e.clientX - dragStartRef.current.x
                const dy = e.clientY - dragStartRef.current.y
                if (Math.hypot(dx, dy) > 4) dragStartRef.current.moved = true
                setPan({ x: dragStartRef.current.panX + dx, y: dragStartRef.current.panY + dy })
              }}
              onMouseUp={() => setDragging(false)}
              onMouseLeave={() => setDragging(false)}
              onClick={handleCanvasClick}
            />
            <div className="map-zoom-strip">
              <button type="button" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(2.6, z + 0.25))}>+</button>
              <span>{Math.round(zoom * 100)}%</span>
              <button type="button" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.8, z - 0.25))}>−</button>
            </div>
            <p className="map-click-hint">Drag to pan · Scroll to zoom · Click terrain to place Waypoint</p>
            <p className="map-schematic-note">
              Working field chart: a schematic of explored ground, not a survey-accurate plan of the 3D world.
              Only locations already recorded in the game are plotted.
            </p>
          </div>

          {/* Right Cartographic Sidebar */}
          <aside className="map-sidebar">
            <section className="map-panel-card">
              <span className="map-eyebrow">SELECTED REGION</span>
              <h3>{selectedRegion.name}</h3>
              <p className="map-region-sub">{selectedRegion.subtitle}</p>
              <p className="map-region-desc">{selectedRegion.description}</p>
              <div className="map-region-chips">
                {WORLD_REGIONS_PHASE6.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    className={`map-region-chip ${selectedRegion.id === r.id ? 'chip-active' : ''}`}
                    onClick={() => {
                      setSelectedRegion(r)
                      setPan({
                        x: -(r.center3D.x / TERRAIN_SIZE_3D) * MAP_RES * zoom,
                        y: -(r.center3D.z / TERRAIN_SIZE_3D) * MAP_RES * zoom,
                      })
                    }}
                  >
                    {r.name.replace('The ', '')}
                  </button>
                ))}
              </div>
            </section>

            {campaignMarks?.length ? (
              <section className="map-panel-card" aria-label="Uncharted Tributaries objectives">
                <span className="map-eyebrow">Uncharted Tributaries</span>
                <ul>{campaignMarks.map((mark) => <li key={mark.name}>{mark.name}</li>)}</ul>
              </section>
            ) : null}
            <section className="map-panel-card">
              <span className="map-eyebrow">MARKER FILTERS</span>
              <div className="map-filter-grid">
                {(
                  [
                    { key: 'missions', label: 'Missions' },
                    { key: 'viewpoints', label: 'Viewpoints' },
                    { key: 'ruins', label: 'Ruins & Falls' },
                    { key: 'waypoints', label: 'Waypoints' },
                  ] as const
                ).map((f) => (
                  <label key={f.key} className="map-filter-item">
                    <input
                      type="checkbox"
                      checked={filters[f.key]}
                      onChange={(e) =>
                        setFilters((prev) => ({ ...prev, [f.key]: e.target.checked }))
                      }
                    />
                    <span>{f.label}</span>
                  </label>
                ))}
              </div>
            </section>

            <section className="map-panel-card">
              <span className="map-eyebrow">CUSTOM WAYPOINTS ({customWaypoints.length})</span>
              {customWaypoints.length === 0 ? (
                <p className="map-muted">Click any explored or playable terrain point on the chart to set a navigation marker.</p>
              ) : (
                <div className="map-wp-list">
                  {customWaypoints.map((wp) => {
                    const dist = Math.round(
                      Math.hypot(wp.x3d - playerPos3D.x, wp.z3d - playerPos3D.z)
                    )
                    return (
                      <div key={wp.id} className="map-wp-row">
                        <span>
                          <strong>{wp.label}</strong> · {dist}m
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveWaypoint(wp.id)}
                          aria-label={`Remove ${wp.label}`}
                        >
                          ✕
                        </button>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          </aside>
        </div>
      </div>
    </dialog>
  )
})

export default InteractiveWorldMap
