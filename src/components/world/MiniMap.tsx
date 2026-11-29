import { useEffect, useRef, useState } from 'react'
import {
  CAMP_SITE,
  FOREST_PATHS,
  FOREST_STREAM,
  MAP_HEIGHT,
  MAP_WIDTH,
} from '../../game/engine/forestMap'
import type { ForestSite } from '../../types/game'

interface MiniMapProps {
  playerPos2D: { x: number; y: number }
  facingYaw: number
  sites: ForestSite[]
  activeQuestSiteId: string | null
  onOpenFullMap?: () => void
}

const CANVAS_SIZE = 152

export default function MiniMap({
  playerPos2D,
  facingYaw,
  sites,
  activeQuestSiteId,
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
    const scaleX = w / MAP_WIDTH
    const scaleY = h / MAP_HEIGHT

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
      ctx.beginPath()
      ctx.arc(pt.x * scaleX, pt.y * scaleY, Math.max(2.2, pt.r * scaleX), 0, Math.PI * 2)
      ctx.fill()
    }

    // Forest stream
    if (FOREST_STREAM.length >= 2) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)'
      ctx.lineWidth = 3.2
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.beginPath()
      ctx.moveTo(FOREST_STREAM[0].x * scaleX, FOREST_STREAM[0].y * scaleY)
      for (let i = 1; i < FOREST_STREAM.length; i++) {
        ctx.lineTo(FOREST_STREAM[i].x * scaleX, FOREST_STREAM[i].y * scaleY)
      }
      ctx.stroke()
    }

    // Explorer camp marker
    const cx = CAMP_SITE.x * scaleX
    const cy = CAMP_SITE.y * scaleY
    ctx.fillStyle = '#fb923c'
    ctx.beginPath()
    ctx.arc(cx, cy, 3.2, 0, Math.PI * 2)
    ctx.fill()

    // Discovery sites
    for (const site of sites) {
      const sx = site.worldPosition.x * scaleX
      const sy = site.worldPosition.y * scaleY
      const isRestored = site.status === 'restored'
      const isQuestTarget = site.id === activeQuestSiteId

      if (isQuestTarget) {
        ctx.strokeStyle = '#fbbf24'
        ctx.lineWidth = 1.6
        ctx.beginPath()
        ctx.arc(sx, sy, 6.2, 0, Math.PI * 2)
        ctx.stroke()
      }

      ctx.fillStyle = isRestored ? '#34d399' : '#22d3ee'
      ctx.beginPath()
      ctx.arc(sx, sy, 3.8, 0, Math.PI * 2)
      ctx.fill()
    }

    // Explorer live chevron (-sin(yaw) in X, -cos(yaw) in -Z which maps to -Y on 2D)
    const px = playerPos2D.x * scaleX
    const py = playerPos2D.y * scaleY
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
  }, [collapsed, playerPos2D, facingYaw, sites, activeQuestSiteId])

  return (
    <aside
      className={`minimap-widget ${collapsed ? 'minimap-collapsed' : ''}`}
      aria-label="Valley Mini-Map"
    >
      <div className="minimap-header">
        <span className="minimap-title">🧭 VALLEY RADAR</span>
        <div className="minimap-actions">
          {onOpenFullMap && !collapsed && (
            <button
              type="button"
              className="minimap-icon-btn"
              onClick={onOpenFullMap}
              title="Open Full Expedition Map [M]"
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
}
