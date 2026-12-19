import { memo, useEffect, useRef, useState } from 'react'
import {
  CAMP_SITE,
  FOREST_PATHS,
  FOREST_STREAM,
  MAP_HEIGHT,
  MAP_WIDTH,
} from '../../game/engine/forestMap'
import {
  AQUEDUCT_POS_3D,
  BLACKWATER_BASIN_POS_3D,
  BRIDGE_OF_WINDS_POS_3D,
  CELESTIAL_OBSERVATORY_POS_3D,
  CROWN_OF_CLOUDSPIRE_POS_3D,
  DROWNED_OVERLOOK_POS_3D,
  ETERNAL_GROVE_POS_3D,
  FLOODED_SETTLEMENT_POS_3D,
  FORBIDDEN_THRESHOLD_POS_3D,
  FORGOTTEN_CATACOMBS_POS_3D,
  GATEWAY_ANCIENTS_POS_3D,
  GIANT_ROOT_TUNNEL_POS_3D,
  GUARDIANS_HALL_POS_3D,
  HOLLOW_LABYRINTH_POS_3D,
  LAST_SANCTUARY_POS_3D,
  LOST_CITY_OVERLOOK_POS_3D,
  MONOLITH_ECHOES_POS_3D,
  SHADOW_CAVE_POS_3D,
  SKYFALL_CASCADE_POS_3D,
  TEMPLE_CURRENTS_POS_3D,
  TERRAIN_SIZE_3D,
  WORLD_SCALE_2D_TO_3D,
  to3DCoords,
  WATERFALL_BASIN_POS_3D,
} from '../../game/engine/WorldCoords'
import {
  FOG_CELL_SIZE_3D,
  getFogCellKey3D,
  type CustomWaypoint,
} from '../../game/world/worldRegions'
import type { ForestSite } from '../../types/game'

interface MiniMapProps {
  playerPos2D: { x: number; y: number }
  playerPos3D?: { x: number; z: number }
  facingYaw: number
  sites: ForestSite[]
  activeQuestSiteId: string | null
  exploredCells?: string[]
  customWaypoints?: CustomWaypoint[]
  regionLabel?: string
  onOpenFullMap?: () => void
}

const CANVAS_SIZE = 152

const MiniMap = memo(function MiniMap({
  playerPos2D,
  playerPos3D,
  facingYaw,
  sites,
  activeQuestSiteId,
  exploredCells,
  customWaypoints = [],
  regionLabel,
  onOpenFullMap,
}: MiniMapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    if (collapsed) return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const w = CANVAS_SIZE
    const h = CANVAS_SIZE
    const use3D = Boolean(playerPos3D || exploredCells)
    const halfWorld = TERRAIN_SIZE_3D / 2
    const toCanvasX = (x3d: number, x2d?: number) =>
      use3D ? ((x3d + halfWorld) / TERRAIN_SIZE_3D) * w : (x2d ?? 0) * (w / MAP_WIDTH)
    const toCanvasY = (z3d: number, y2d?: number) =>
      use3D ? ((z3d + halfWorld) / TERRAIN_SIZE_3D) * h : (y2d ?? 0) * (h / MAP_HEIGHT)

    ctx.clearRect(0, 0, w, h)

    // Deep forest floor backdrop
    ctx.fillStyle = '#08140d'
    ctx.fillRect(0, 0, w, h)

    // Subtle sector grid
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.08)'
    ctx.lineWidth = 1
    for (let i = 1; i < 4; i++) {
      const gx = (w / 4) * i
      const gy = (h / 4) * i
      ctx.beginPath()
      ctx.moveTo(gx, 0)
      ctx.lineTo(gx, h)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, gy)
      ctx.lineTo(w, gy)
      ctx.stroke()
    }

    // Forest trails
    ctx.fillStyle = 'rgba(139, 114, 82, 0.45)'
    for (const pt of FOREST_PATHS) {
      const p3 = to3DCoords(pt.x, pt.y)
      const rad = use3D ? Math.max(1.5, pt.r * WORLD_SCALE_2D_TO_3D * (w / TERRAIN_SIZE_3D)) : Math.max(2.2, pt.r * (w / MAP_WIDTH))
      ctx.beginPath()
      ctx.arc(toCanvasX(p3.x, pt.x), toCanvasY(p3.z, pt.y), rad, 0, Math.PI * 2)
      ctx.fill()
    }

    // Forest stream
    if (FOREST_STREAM.length >= 2) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)'
      ctx.lineWidth = use3D ? 2.4 : 3.2
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      const s0 = to3DCoords(FOREST_STREAM[0].x, FOREST_STREAM[0].y)
      ctx.beginPath()
      ctx.moveTo(toCanvasX(s0.x, FOREST_STREAM[0].x), toCanvasY(s0.z, FOREST_STREAM[0].y))
      for (let i = 1; i < FOREST_STREAM.length; i++) {
        const si = to3DCoords(FOREST_STREAM[i].x, FOREST_STREAM[i].y)
        ctx.lineTo(toCanvasX(si.x, FOREST_STREAM[i].x), toCanvasY(si.z, FOREST_STREAM[i].y))
      }
      ctx.stroke()
    }

    // Drowned Valley landmarks in 3D mode
    if (use3D) {
      const landmarks = [
        { pos: WATERFALL_BASIN_POS_3D, color: '#38bdf8' },
        { pos: DROWNED_OVERLOOK_POS_3D, color: '#a7f3d0' },
        { pos: FLOODED_SETTLEMENT_POS_3D, color: '#fbbf24' },
        { pos: GIANT_ROOT_TUNNEL_POS_3D, color: '#34d399' },
        { pos: AQUEDUCT_POS_3D, color: '#38bdf8' },
        { pos: SHADOW_CAVE_POS_3D, color: '#f59e0b' },
        { pos: GATEWAY_ANCIENTS_POS_3D, color: '#fde68a' },
        { pos: GUARDIANS_HALL_POS_3D, color: '#10b981' },
        { pos: TEMPLE_CURRENTS_POS_3D, color: '#38bdf8' },
        { pos: LOST_CITY_OVERLOOK_POS_3D, color: '#fbbf24' },
        { pos: BRIDGE_OF_WINDS_POS_3D, color: '#94a3b8' },
        { pos: SKYFALL_CASCADE_POS_3D, color: '#22d3ee' },
        { pos: CELESTIAL_OBSERVATORY_POS_3D, color: '#a7f3d0' },
        { pos: CROWN_OF_CLOUDSPIRE_POS_3D, color: '#fde68a' },
        { pos: FORBIDDEN_THRESHOLD_POS_3D, color: '#34d399' },
        { pos: ETERNAL_GROVE_POS_3D, color: '#10b981' },
        { pos: HOLLOW_LABYRINTH_POS_3D, color: '#94a3b8' },
        { pos: BLACKWATER_BASIN_POS_3D, color: '#38bdf8' },
        { pos: MONOLITH_ECHOES_POS_3D, color: '#22d3ee' },
        { pos: FORGOTTEN_CATACOMBS_POS_3D, color: '#f59e0b' },
        { pos: LAST_SANCTUARY_POS_3D, color: '#fde68a' },
      ]
      for (const lm of landmarks) {
        ctx.fillStyle = lm.color
        ctx.beginPath()
        ctx.arc(toCanvasX(lm.pos.x), toCanvasY(lm.pos.z), 2.5, 0, Math.PI * 2)
        ctx.fill()
      }
    }

    // Explorer camp marker
    const camp3 = to3DCoords(CAMP_SITE.x, CAMP_SITE.y)
    const cx = toCanvasX(camp3.x, CAMP_SITE.x)
    const cy = toCanvasY(camp3.z, CAMP_SITE.y)
    ctx.fillStyle = '#fb923c'
    ctx.beginPath()
    ctx.arc(cx, cy, 3.0, 0, Math.PI * 2)
    ctx.fill()

    // Discovery sites
    for (const site of sites) {
      const s3 = to3DCoords(site.worldPosition.x, site.worldPosition.y)
      const sx = toCanvasX(s3.x, site.worldPosition.x)
      const sy = toCanvasY(s3.z, site.worldPosition.y)
      const isRestored = site.status === 'restored'
      const isQuestTarget = site.id === activeQuestSiteId

      if (isQuestTarget) {
        ctx.strokeStyle = '#fbbf24'
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.arc(sx, sy, 5.8, 0, Math.PI * 2)
        ctx.stroke()
      }

      ctx.fillStyle = isRestored ? '#34d399' : '#22d3ee'
      ctx.beginPath()
      ctx.arc(sx, sy, 3.5, 0, Math.PI * 2)
      ctx.fill()
    }

    // Fog-of-war shroud for unexplored 30m cells
    if (use3D && exploredCells) {
      const exploredSet = new Set(exploredCells)
      const cellPx = (FOG_CELL_SIZE_3D / TERRAIN_SIZE_3D) * w
      ctx.fillStyle = 'rgba(4, 10, 7, 0.72)'
      for (let gx = -halfWorld; gx < halfWorld; gx += FOG_CELL_SIZE_3D) {
        for (let gz = -halfWorld; gz < halfWorld; gz += FOG_CELL_SIZE_3D) {
          const key = getFogCellKey3D(gx + FOG_CELL_SIZE_3D * 0.5, gz + FOG_CELL_SIZE_3D * 0.5)
          if (!exploredSet.has(key)) {
            ctx.fillRect(toCanvasX(gx), toCanvasY(gz), cellPx + 0.5, cellPx + 0.5)
          }
        }
      }
    }

    // Custom player waypoints (drawn above fog so player can always navigate toward them)
    for (const wp of customWaypoints) {
      const wx = toCanvasX(wp.x3d)
      const wy = toCanvasY(wp.z3d)
      ctx.fillStyle = '#f472b6'
      ctx.strokeStyle = '#fdf2f8'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(wx, wy - 4.5)
      ctx.lineTo(wx + 3.5, wy + 2.5)
      ctx.lineTo(wx - 3.5, wy + 2.5)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }

    // Explorer live chevron (-sin(yaw) in X, -cos(yaw) in -Z which maps to -Y on 2D)
    const p3 = playerPos3D ?? to3DCoords(playerPos2D.x, playerPos2D.y)
    const px = toCanvasX(p3.x, playerPos2D.x)
    const py = toCanvasY(p3.z, playerPos2D.y)
    const fx = -Math.sin(facingYaw)
    const fy = -Math.cos(facingYaw)
    const headingAngle = Math.atan2(fy, fx)

    ctx.save()
    ctx.translate(px, py)
    ctx.rotate(headingAngle)
    ctx.fillStyle = '#ecfdf5'
    ctx.strokeStyle = '#10b981'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.moveTo(6.5, 0)
    ctx.lineTo(-4.5, 4.2)
    ctx.lineTo(-2.5, 0)
    ctx.lineTo(-4.5, -4.2)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }, [collapsed, playerPos2D, playerPos3D, facingYaw, sites, activeQuestSiteId, exploredCells, customWaypoints])

  return (
    <aside
      className={`minimap-widget ${collapsed ? 'minimap-collapsed' : ''}`}
      aria-label="Valley Mini-Map"
    >
      <div className="minimap-header">
        <span className="minimap-title">🧭 {regionLabel ? regionLabel.toUpperCase() : 'VALLEY RADAR'}</span>
        <div className="minimap-actions">
          {onOpenFullMap && !collapsed && (
            <button
              type="button"
              className="minimap-icon-btn"
              onClick={onOpenFullMap}
              title="Open Full Expedition Map [M]"
              aria-label="Open full expedition map"
            >
              ⤢
            </button>
          )}
          <button
            type="button"
            className="minimap-icon-btn"
            onClick={() => setCollapsed((prev) => !prev)}
            title={collapsed ? 'Expand Mini-Map' : 'Minimize Mini-Map'}
            aria-label={collapsed ? 'Expand Mini-Map' : 'Minimize Mini-Map'}
          >
            {collapsed ? '＋' : '－'}
          </button>
        </div>
      </div>

      {!collapsed && (
        <canvas
          ref={canvasRef}
          width={CANVAS_SIZE}
          height={CANVAS_SIZE}
          className="minimap-canvas"
          onClick={onOpenFullMap}
        />
      )}
    </aside>
  )
})

export default MiniMap
