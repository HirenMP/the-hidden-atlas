import type { Camera2D } from './camera'
import type { CampSite } from './forestMap'
import { FOREST_PATHS, FOREST_STREAM } from './forestMap'
import type { RockObstacle, SporeParticle, TreeObstacle } from './types'
import type { ForestSite } from '../../types/game'
import {
  getAncientGateSprite,
  getBirchTreeSprite,
  getCampsiteTentSprite,
  getGroundTexturePattern,
  getOakTreeSprite,
  getPineTreeSprite,
  getRockSprite,
} from './spritePipeline'

export interface RenderContext {
  ctx: CanvasRenderingContext2D
  camera: Camera2D
  currentTime: number
  isRaining: boolean
}

/**
 * 1. SEAMLESS TEXTURED FOREST GROUND
 * Uses high-resolution seamless procedural ground pattern:
 * rich loam, moss blankets, autumn leaf scatter, fine grass blades, and pebbles.
 * ZERO rectangular tiles or grid seams!
 */
export function drawForestGround(
  ctx: CanvasRenderingContext2D,
  camera: Camera2D,
  viewWidth: number,
  viewHeight: number,
  _currentTime: number = 0
) {
  // 1. Fill entire viewport with seamless procedural woodland texture pattern
  const pattern = getGroundTexturePattern(ctx)
  if (pattern) {
    ctx.save()
    // Align texture pattern with world coordinates for perfect seamless scrolling!
    const patternMatrix = new DOMMatrix()
      .translate(-camera.x % 512, -camera.y % 512)
    pattern.setTransform(patternMatrix)
    ctx.fillStyle = pattern
    ctx.fillRect(0, 0, viewWidth, viewHeight)
    ctx.restore()
  } else {
    ctx.fillStyle = '#15261b'
    ctx.fillRect(0, 0, viewWidth, viewHeight)
  }

  // 2. Large organic undulating moss clearings (Soft natural shapes, NO RECTANGLES)
  const mossGlades = [
    { x: 420, y: 520, rx: 110, ry: 85, rot: 0.3 },
    { x: 740, y: 360, rx: 130, ry: 95, rot: -0.4 },
    { x: 1050, y: 560, rx: 140, ry: 100, rot: 0.2 },
    { x: 1520, y: 700, rx: 135, ry: 90, rot: -0.2 },
    { x: 920, y: 1620, rx: 150, ry: 110, rot: 0.1 },
  ]

  for (const glade of mossGlades) {
    if (!camera.isInView(glade.x, glade.y, Math.max(glade.rx, glade.ry) + 20)) continue
    const scr = camera.worldToScreen({ x: glade.x, y: glade.y })

    const mossGrad = ctx.createRadialGradient(scr.x, scr.y, 10, scr.x, scr.y, glade.rx)
    mossGrad.addColorStop(0, 'rgba(34, 78, 48, 0.45)')
    mossGrad.addColorStop(0.65, 'rgba(26, 62, 38, 0.25)')
    mossGrad.addColorStop(1, 'rgba(21, 38, 27, 0)')

    ctx.fillStyle = mossGrad
    ctx.beginPath()
    ctx.ellipse(scr.x, scr.y, glade.rx, glade.ry, glade.rot, 0, Math.PI * 2)
    ctx.fill()
  }
}

/**
 * 2. ORGANIC WINDING FOREST PATHS
 * Natural beaten earthen trails with irregular edges, gravel pebbles, and packed center.
 * Separated into clean continuous branches without diagonal jumps.
 */
export function drawForestPaths(ctx: CanvasRenderingContext2D, camera: Camera2D) {
  const branches: { x: number; y: number; r: number }[][] = [
    FOREST_PATHS.slice(0, 6),
    FOREST_PATHS.slice(5, 14),
    [FOREST_PATHS[8], ...FOREST_PATHS.slice(14)],
  ]

  for (const branch of branches) {
    if (branch.length < 2) continue

    // Outer mossy path margin (soft transition into forest floor)
    ctx.strokeStyle = 'rgba(32, 48, 34, 0.75)'
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (let i = 0; i < branch.length - 1; i++) {
      const p1 = camera.worldToScreen(branch[i])
      const p2 = camera.worldToScreen(branch[i + 1])
      const avgR = (branch[i].r + branch[i + 1].r) / 2

      ctx.lineWidth = avgR * 1.8
      ctx.beginPath()
      ctx.moveTo(p1.x, p1.y)
      ctx.lineTo(p2.x, p2.y)
      ctx.stroke()
    }

    // Beaten woodland soil track
    ctx.strokeStyle = '#3e3022'
    for (let i = 0; i < branch.length - 1; i++) {
      const p1 = camera.worldToScreen(branch[i])
      const p2 = camera.worldToScreen(branch[i + 1])
      const avgR = (branch[i].r + branch[i + 1].r) / 2

      ctx.lineWidth = avgR * 1.2
      ctx.beginPath()
      ctx.moveTo(p1.x, p1.y)
      ctx.lineTo(p2.x, p2.y)
      ctx.stroke()
    }

    // Inner packed foot trail (natural soil color)
    ctx.strokeStyle = '#4e3d2c'
    for (let i = 0; i < branch.length - 1; i++) {
      const p1 = camera.worldToScreen(branch[i])
      const p2 = camera.worldToScreen(branch[i + 1])
      const avgR = (branch[i].r + branch[i + 1].r) / 2

      ctx.lineWidth = avgR * 0.65
      ctx.beginPath()
      ctx.moveTo(p1.x, p1.y)
      ctx.lineTo(p2.x, p2.y)
      ctx.stroke()
    }
  }
}

/**
 * 3. REALISTIC ORGANIC FOREST RIVER
 * Natural winding waterway with:
 * - Smooth organic spline curves (no angular polygon kinks)
 * - Natural gravel & mud shorelines with scattered river stones
 * - Translucent emerald shallows and deep aquamarine current
 * - Flowing curved caustics & organic water ripples (NO dashed road lane!)
 * - Mossy stepping stones crossing near the camp
 */
export function drawForestRiver(
  ctx: CanvasRenderingContext2D,
  camera: Camera2D,
  currentTime: number
) {
  const pts = FOREST_STREAM.map((p) => camera.worldToScreen(p))
  if (pts.length < 2) return

  const traceRiverPath = () => {
    ctx.beginPath()
    ctx.moveTo(pts[0].x, pts[0].y)
    for (let i = 0; i < pts.length - 1; i++) {
      const midX = (pts[i].x + pts[i + 1].x) / 2
      const midY = (pts[i].y + pts[i + 1].y) / 2
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY)
    }
    ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y)
  }

  // 1. Natural pebbled & muddy shoreline
  ctx.lineWidth = 54
  ctx.strokeStyle = '#263b2f'
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  traceRiverPath()
  ctx.stroke()

  // 2. Translucent mountain river shallows
  ctx.lineWidth = 40
  ctx.strokeStyle = 'rgba(12, 75, 78, 0.95)'
  traceRiverPath()
  ctx.stroke()

  // 3. Deep central current channel
  ctx.lineWidth = 24
  ctx.strokeStyle = '#083942'
  traceRiverPath()
  ctx.stroke()

  // 4. Natural flowing water caustics & ripples
  ctx.save()
  const flowOffset = (currentTime * 0.035) % 120
  for (let i = 0; i < pts.length - 1; i++) {
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const dx = p2.x - p1.x
    const dy = p2.y - p1.y
    const segLen = Math.hypot(dx, dy)
    if (segLen === 0) continue

    const nx = -dy / segLen
    const ny = dx / segLen

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)'
    ctx.lineWidth = 2.2
    const ripples = 3
    for (let r = 0; r < ripples; r++) {
      const t = ((r * 40 + flowOffset) % segLen) / segLen
      const midX = p1.x + dx * t
      const midY = p1.y + dy * t
      const sway = Math.sin(currentTime * 0.003 + i + r) * 6

      ctx.beginPath()
      ctx.moveTo(midX + nx * 8 + sway, midY + ny * 8)
      ctx.quadraticCurveTo(midX + sway * 1.5, midY, midX - nx * 8 + sway, midY - ny * 8)
      ctx.stroke()
    }
  }
  ctx.restore()

  // 5. River stepping stone crossing near camp (x: 500, y: 420)
  if (camera.isInView(500, 420, 80)) {
    const crossingPt = camera.worldToScreen({ x: 500, y: 420 })
    const stoneOffsets = [-18, 0, 18]
    for (const off of stoneOffsets) {
      // Water eddy around stone
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.4)'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.ellipse(crossingPt.x + off, crossingPt.y, 11, 8, 0, 0, Math.PI * 2)
      ctx.stroke()

      // Stone shadow
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
      ctx.beginPath()
      ctx.ellipse(crossingPt.x + off, crossingPt.y + 3, 9, 6, 0, 0, Math.PI * 2)
      ctx.fill()

      // Granite river stone body
      ctx.fillStyle = '#475569'
      ctx.beginPath()
      ctx.ellipse(crossingPt.x + off, crossingPt.y, 8.5, 6, 0, 0, Math.PI * 2)
      ctx.fill()

      // Moss cap on top
      ctx.fillStyle = '#10b981'
      ctx.beginPath()
      ctx.arc(crossingPt.x + off - 1.5, crossingPt.y - 1, 4, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

/**
 * 4. EXPLORER CAMPSITE
 * Detailed canvas A-frame tent, wooden supply crates, stone campfire ring,
 * and 3-tier animated flame with rising sparks.
 */
export function drawCampsite(
  ctx: CanvasRenderingContext2D,
  camera: Camera2D,
  camp: CampSite,
  currentTime: number,
  fireSparks: { x: number; y: number; vx: number; vy: number; life: number }[]
) {
  if (!camera.isInView(camp.x, camp.y, 160)) return
  const campScr = camera.worldToScreen(camp)

  // 1. Trampled campsite clearing (Soft organic edge)
  ctx.fillStyle = 'rgba(42, 34, 25, 0.65)'
  ctx.beginPath()
  ctx.ellipse(campScr.x + 15, campScr.y + 15, 95, 75, 0, 0, Math.PI * 2)
  ctx.fill()

  // 2. Explorer Canvas Tent Sprite
  const tentSprite = getCampsiteTentSprite()
  ctx.drawImage(tentSprite.canvas, campScr.x - tentSprite.offsetX, campScr.y - tentSprite.offsetY)

  // 3. Wooden supply crates with cross-bracing
  const crateX = campScr.x - 44
  const crateY = campScr.y - 8
  ctx.fillStyle = '#653818'
  ctx.fillRect(crateX, crateY, 18, 18)
  ctx.strokeStyle = '#2d180a'
  ctx.lineWidth = 2
  ctx.strokeRect(crateX, crateY, 18, 18)
  // Cross brace
  ctx.beginPath()
  ctx.moveTo(crateX, crateY)
  ctx.lineTo(crateX + 18, crateY + 18)
  ctx.stroke()

  // 4. Stone Campfire Ring
  const fireX = campScr.x + 44
  const fireY = campScr.y + 44

  // Ash pit
  ctx.fillStyle = '#1c1917'
  ctx.beginPath()
  ctx.arc(fireX, fireY, 15, 0, Math.PI * 2)
  ctx.fill()

  // Surrounding granite river stones
  ctx.fillStyle = '#64748b'
  for (let a = 0; a < 8; a++) {
    const ang = (a / 8) * Math.PI * 2
    ctx.beginPath()
    ctx.arc(fireX + Math.cos(ang) * 16, fireY + Math.sin(ang) * 14, 5.5, 0, Math.PI * 2)
    ctx.fill()
  }

  // Crossed burning firewood logs
  ctx.strokeStyle = '#2d180c'
  ctx.lineWidth = 4
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(fireX - 10, fireY - 6)
  ctx.lineTo(fireX + 10, fireY + 6)
  ctx.moveTo(fireX - 8, fireY + 7)
  ctx.lineTo(fireX + 8, fireY - 7)
  ctx.stroke()

  // 3-Tier animated dancing campfire flames (natural flame tongues)
  const flicker = Math.sin(currentTime * 0.016) * 3
  const flicker2 = Math.cos(currentTime * 0.022) * 2

  // Warm ambient light cast by campfire onto ground
  ctx.fillStyle = 'rgba(249, 115, 22, 0.22)'
  ctx.beginPath()
  ctx.arc(fireX, fireY, 78 + flicker * 2, 0, Math.PI * 2)
  ctx.fill()

  // 1. Outer deep red flame tongue
  ctx.fillStyle = '#dc2626'
  ctx.beginPath()
  ctx.moveTo(fireX - 10, fireY + 4)
  ctx.quadraticCurveTo(fireX - 11, fireY - 8 + flicker, fireX, fireY - 18 + flicker)
  ctx.quadraticCurveTo(fireX + 11, fireY - 8 + flicker, fireX + 10, fireY + 4)
  ctx.closePath()
  ctx.fill()

  // 2. Mid vibrant orange flame body
  ctx.fillStyle = '#f97316'
  ctx.beginPath()
  ctx.moveTo(fireX - 7, fireY + 3)
  ctx.quadraticCurveTo(fireX - 8, fireY - 5 + flicker2, fireX, fireY - 14 + flicker2)
  ctx.quadraticCurveTo(fireX + 8, fireY - 5 + flicker2, fireX + 7, fireY + 3)
  ctx.closePath()
  ctx.fill()

  // 3. Core hot yellow-white heat
  ctx.fillStyle = '#fef08a'
  ctx.beginPath()
  ctx.moveTo(fireX - 4, fireY + 2)
  ctx.quadraticCurveTo(fireX - 4, fireY - 3, fireX, fireY - 8 + flicker * 0.5)
  ctx.quadraticCurveTo(fireX + 4, fireY - 3, fireX + 4, fireY + 2)
  ctx.closePath()
  ctx.fill()

  // Spawn campfire sparks
  if (Math.random() < 0.28) {
    fireSparks.push({
      x: camp.x + 44 + (Math.random() - 0.5) * 12,
      y: camp.y + 44 + (Math.random() - 0.5) * 12,
      vx: (Math.random() - 0.5) * 18,
      vy: -22 - Math.random() * 26,
      life: 1.0,
    })
  }

  // Draw campfire sparks
  for (let sIdx = fireSparks.length - 1; sIdx >= 0; sIdx--) {
    const spark = fireSparks[sIdx]
    spark.x += spark.vx * 0.016
    spark.y += spark.vy * 0.016
    spark.life -= 0.016 * 1.5
    if (spark.life <= 0) {
      fireSparks.splice(sIdx, 1)
      continue
    }
    const sScr = camera.worldToScreen(spark)
    ctx.fillStyle = `rgba(253, 186, 116, ${spark.life})`
    ctx.fillRect(sScr.x, sScr.y, 2.5, 2.5)
  }
}

/**
 * 5. ANCIENT MOSSY STONE WATER GATE RUIN
 * Replaces the futuristic cyan neon marker with authentic ancient megalithic stone architecture:
 * - Weathered carved stone plinth with cracked masonry and clinging ivy
 * - 4 carved monolith stone pillars with ancient erosion
 * - Submerged hydraulic basin with crystal-clear water
 * - Subtle supernatural water crystal relic accent (NO sci-fi neon reticles!)
 */
export function drawAncientSites(
  ctx: CanvasRenderingContext2D,
  camera: Camera2D,
  sites: ForestSite[],
  currentTime: number
) {
  for (const site of sites) {
    if (!camera.isInView(site.worldPosition.x, site.worldPosition.y, 200)) continue
    const sScr = camera.worldToScreen(site.worldPosition)
    const isRestored = site.status === 'restored'

    // 1. Draw Pre-rendered Megalithic Stone Gate Sprite
    const gateSprite = getAncientGateSprite(isRestored)
    ctx.drawImage(gateSprite.canvas, sScr.x - gateSprite.offsetX, sScr.y - gateSprite.offsetY)

    // 2. Floating Rotating Ancient Water Relic Crystal in the basin
    const relicRot = currentTime * 0.002
    const relicSize = 14 + Math.sin(currentTime * 0.004) * 2
    ctx.save()
    ctx.translate(sScr.x, sScr.y)
    ctx.rotate(relicRot)
    ctx.fillStyle = isRestored ? '#6ee7b7' : '#38bdf8'
    ctx.shadowColor = isRestored ? '#10b981' : '#0284c7'
    ctx.shadowBlur = 16
    ctx.fillRect(-relicSize / 2, -relicSize / 2, relicSize, relicSize)
    ctx.restore()

    // 3. Subtle Supernatural Aquatic Ripple (Soft expanding ring, NOT a harsh neon reticle)
    const pulseCycle = (currentTime % 3200) / 3200
    ctx.strokeStyle = isRestored
      ? `rgba(52, 211, 153, ${0.45 * (1 - pulseCycle)})`
      : `rgba(56, 189, 248, ${0.35 * (1 - pulseCycle)})`
    ctx.lineWidth = 1.8
    ctx.beginPath()
    ctx.arc(sScr.x, sScr.y, 42 + pulseCycle * 40, 0, Math.PI * 2)
    ctx.stroke()
  }
}

/**
 * 6. MOSS-COVERED GRANITE BOULDERS
 */
export function drawRocks(ctx: CanvasRenderingContext2D, camera: Camera2D, rocks: RockObstacle[]) {
  for (const rock of rocks) {
    if (!camera.isInView(rock.x, rock.y, rock.radius + 15)) continue
    const rScr = camera.worldToScreen(rock)
    const rockSprite = getRockSprite(rock.radius, rock.mossTint)
    ctx.drawImage(rockSprite.canvas, rScr.x - rockSprite.offsetX, rScr.y - rockSprite.offsetY)
  }
}

/**
 * 7. TREE TRUNKS & EXPOSED ROOTS (Drawn under canopies)
 */
export function drawTreeTrunksAndRoots(
  ctx: CanvasRenderingContext2D,
  camera: Camera2D,
  trees: TreeObstacle[]
) {
  for (const tree of trees) {
    if (!camera.isInView(tree.x, tree.y, tree.canopyRadius + 30)) continue
    const tScr = camera.worldToScreen(tree)

    // Base root flares creeping out into the loam
    ctx.strokeStyle = tree.type === 'twisted_birch' ? '#3e342a' : '#23140c'
    ctx.lineWidth = 3.5
    ctx.beginPath()
    ctx.moveTo(tScr.x, tScr.y)
    ctx.lineTo(tScr.x - tree.trunkRadius * 1.7, tScr.y + 5)
    ctx.moveTo(tScr.x, tScr.y)
    ctx.lineTo(tScr.x + tree.trunkRadius * 1.6, tScr.y + 6)
    ctx.moveTo(tScr.x, tScr.y)
    ctx.lineTo(tScr.x, tScr.y + tree.trunkRadius * 1.7)
    ctx.stroke()

    // Trunk drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)'
    ctx.beginPath()
    ctx.ellipse(tScr.x, tScr.y + 6, tree.trunkRadius * 1.6, tree.trunkRadius * 0.9, 0, 0, Math.PI * 2)
    ctx.fill()

    // Trunk base
    ctx.fillStyle = tree.type === 'twisted_birch' ? '#d8d2c2' : '#332014'
    ctx.beginPath()
    ctx.arc(tScr.x, tScr.y, tree.trunkRadius, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#180e07'
    ctx.lineWidth = 2
    ctx.stroke()

    // Birch horizontal bark markings
    if (tree.type === 'twisted_birch') {
      ctx.strokeStyle = '#2b2219'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(tScr.x - tree.trunkRadius * 0.6, tScr.y - 2)
      ctx.lineTo(tScr.x + tree.trunkRadius * 0.6, tScr.y - 2)
      ctx.moveTo(tScr.x - tree.trunkRadius * 0.5, tScr.y + 3)
      ctx.lineTo(tScr.x + tree.trunkRadius * 0.5, tScr.y + 3)
      ctx.stroke()
    }
  }
}

/**
 * 8. HUMAN EXPLORER CHARACTER (Prominent, Detailed Top-Down Adventurer)
 * Animated walking boots, traveller cloak with trailing flutter,
 * utility leather jerkin, rucksack with bedroll, directional lantern beam, and cyan amulet.
 */
export function drawExplorerCharacter(
  ctx: CanvasRenderingContext2D,
  camera: Camera2D,
  p: {
    x: number
    y: number
    facingAngle: number
    walkCycle: number
    isMoving: boolean
    isSprinting: boolean
  }
) {
  const pScr = camera.worldToScreen(p)

  // 1. Volumetric Warm Lantern Light Beam projecting forward
  ctx.save()
  const beamDist = 220
  const beamAngle = 0.55 // ~65 degrees
  const leftAngle = p.facingAngle - beamAngle / 2
  const rightAngle = p.facingAngle + beamAngle / 2

  const beamGrad = ctx.createRadialGradient(pScr.x, pScr.y, 10, pScr.x, pScr.y, beamDist)
  beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.35)')
  beamGrad.addColorStop(0.5, 'rgba(253, 186, 116, 0.18)')
  beamGrad.addColorStop(1, 'rgba(251, 146, 60, 0)')

  ctx.fillStyle = beamGrad
  ctx.beginPath()
  ctx.moveTo(pScr.x, pScr.y)
  ctx.arc(pScr.x, pScr.y, beamDist, leftAngle, rightAngle)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  // 2. Character Ground Drop Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)'
  ctx.beginPath()
  ctx.ellipse(pScr.x, pScr.y + 6, 26, 14, 0, 0, Math.PI * 2)
  ctx.fill()

  ctx.save()
  ctx.translate(pScr.x, pScr.y)
  ctx.rotate(p.facingAngle)

  // 3. Stride Animation (Leather explorer boots)
  const stride = p.isMoving ? Math.sin(p.walkCycle) * 10 : 0
  ctx.fillStyle = '#451a03' // Dark leather

  // Left boot
  ctx.beginPath()
  ctx.roundRect(-11 + stride, -16, 10, 12, 3)
  ctx.fill()

  // Right boot
  ctx.beginPath()
  ctx.roundRect(-11 - stride, 5, 10, 12, 3)
  ctx.fill()

  // 4. Cloak Hem Billowing (Animated cloth flutter trailing movement)
  const cloakFlutter = p.isMoving ? Math.sin(p.walkCycle * 1.5) * 6 : 0
  ctx.fillStyle = '#182f28' // Forest-scout deep teal cloak
  ctx.beginPath()
  ctx.moveTo(-18, -14)
  ctx.lineTo(-28 + cloakFlutter, 0)
  ctx.lineTo(-18, 14)
  ctx.closePath()
  ctx.fill()

  // 5. Explorer Jerkin / Tunic
  ctx.fillStyle = '#2c544b' // Visible emerald-slate tunic
  ctx.beginPath()
  ctx.ellipse(0, 0, 18, 15, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#132823'
  ctx.lineWidth = 2.2
  ctx.stroke()

  // 6. Leather Utility Belt & Shoulder Harness
  ctx.strokeStyle = '#854d0e'
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.moveTo(-10, -12)
  ctx.lineTo(10, 12)
  ctx.stroke()

  // Bronze Buckle
  ctx.fillStyle = '#d97706'
  ctx.fillRect(-2, -2, 5, 5)

  // 7. Explorer Framed Rucksack with Bedroll
  ctx.fillStyle = '#78350f'
  ctx.beginPath()
  ctx.roundRect(-16, -10, 12, 20, 4)
  ctx.fill()
  // Rolled camping blanket
  ctx.fillStyle = '#b45309'
  ctx.fillRect(-18, -8, 4, 16)

  // 8. Cloaked Hood (Head)
  ctx.fillStyle = '#162823'
  ctx.beginPath()
  ctx.arc(3, 0, 11, 0, Math.PI * 2)
  ctx.fill()

  // 9. Face / Profile Skin Highlight
  ctx.fillStyle = '#e5b078'
  ctx.beginPath()
  ctx.arc(7, 0, 5.5, -Math.PI / 2, Math.PI / 2)
  ctx.fill()

  // 10. Brass Hooded Lantern (Held in right hand)
  const lanternX = 16
  const lanternY = 10
  ctx.fillStyle = '#92400e'
  ctx.fillRect(lanternX - 3, lanternY - 3, 7, 8)
  // Radiant glowing flame
  ctx.fillStyle = '#fef08a'
  ctx.shadowColor = '#fef08a'
  ctx.shadowBlur = 14
  ctx.fillRect(lanternX - 2, lanternY - 2, 5, 6)
  ctx.shadowBlur = 0

  // 11. Aquifer Crystal Amulet on Chest (Pulsing Cyan Relic)
  ctx.fillStyle = '#00f2fe'
  ctx.shadowColor = '#00f2fe'
  ctx.shadowBlur = 14
  ctx.beginPath()
  ctx.arc(11, 0, 4, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0

  ctx.restore()
}

/**
 * 9. DETAILED 2.5D OVERHEAD TREE CANOPIES
 * Renders irregular, multi-tier organic foliage crowns from cached offscreen sprites.
 * Includes smooth proximity fade when player walks beneath.
 */
export function drawTreeCanopies(
  ctx: CanvasRenderingContext2D,
  camera: Camera2D,
  trees: TreeObstacle[],
  player: { x: number; y: number }
) {
  for (const tree of trees) {
    if (!camera.isInView(tree.x, tree.y, tree.canopyRadius + 35)) continue
    const tScr = camera.worldToScreen(tree)

    const distToPlayer = Math.hypot(player.x - tree.x, player.y - tree.y)
    const isUnderCanopy = distToPlayer < tree.canopyRadius + 18

    ctx.save()
    // Smooth transparency fade when player is beneath
    ctx.globalAlpha = isUnderCanopy ? 0.32 : 0.98

    // Select pre-rendered high-res sprite by tree type
    let sprite = null
    if (tree.type === 'pine') {
      sprite = getPineTreeSprite(tree.canopyRadius)
    } else if (tree.type === 'twisted_birch') {
      sprite = getBirchTreeSprite(tree.canopyRadius)
    } else {
      sprite = getOakTreeSprite(tree.canopyRadius)
    }

    ctx.drawImage(sprite.canvas, tScr.x - sprite.offsetX, tScr.y - sprite.offsetY)
    ctx.restore()
  }
}

/**
 * 10. BALANCED ATMOSPHERIC LIGHTING & SUNBEAMS
 * Balanced daylight with soft diagonal sunbeams filtering through the canopy,
 * gentle distant shade, and subtle screen vignette. NEVER COVERS SCREEN IN PITCH BLACK!
 */
export function drawAtmosphereAndLighting(
  ctx: CanvasRenderingContext2D,
  camera: Camera2D,
  viewWidth: number,
  viewHeight: number,
  player: { x: number; y: number },
  _sites: ForestSite[],
  _currentTime: number,
  isRaining: boolean
) {
  const pScr = camera.worldToScreen(player)

  ctx.save()

  // 1. Soft Natural Daylight Sunbeams filtering through canopy gaps
  if (!isRaining) {
    ctx.save()
    ctx.rotate(-0.35)
    const beamGrad = ctx.createLinearGradient(0, -viewHeight, 0, viewHeight * 2)
    beamGrad.addColorStop(0, 'rgba(254, 240, 138, 0.05)')
    beamGrad.addColorStop(0.5, 'rgba(254, 240, 138, 0.02)')
    beamGrad.addColorStop(1, 'rgba(254, 240, 138, 0.04)')

    ctx.fillStyle = beamGrad
    // 3 diagonal sunbeams
    ctx.fillRect(-viewWidth * 0.5, 80, 75, viewHeight * 2)
    ctx.fillRect(viewWidth * 0.2, 130, 95, viewHeight * 2)
    ctx.fillRect(viewWidth * 0.7, 60, 65, viewHeight * 2)
    ctx.restore()
  }

  // 2. Balanced ambient canopy shadow:
  // Crystal clear around player (radius 200px), gently softening to light forest shadow at edges
  const ambientLight = ctx.createRadialGradient(pScr.x, pScr.y, 70, pScr.x, pScr.y, 360)
  ambientLight.addColorStop(0, 'rgba(0, 0, 0, 0)')
  ambientLight.addColorStop(0.65, 'rgba(4, 12, 8, 0.16)')
  ambientLight.addColorStop(1, 'rgba(3, 9, 6, 0.28)')

  ctx.fillStyle = ambientLight
  ctx.fillRect(0, 0, viewWidth, viewHeight)

  // 3. Subtle edge vignette to frame the view
  const vig = ctx.createRadialGradient(
    viewWidth / 2,
    viewHeight / 2,
    viewWidth * 0.42,
    viewWidth / 2,
    viewHeight / 2,
    viewWidth * 0.75
  )
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)')
  vig.addColorStop(1, 'rgba(2, 6, 4, 0.32)')
  ctx.fillStyle = vig
  ctx.fillRect(0, 0, viewWidth, viewHeight)

  ctx.restore()
}

/**
 * 11. BIOLUMINESCENT SPORES & FIREFLIES
 */
export function drawBioluminescentSpores(
  ctx: CanvasRenderingContext2D,
  camera: Camera2D,
  spores: SporeParticle[],
  currentTime: number
) {
  for (const spore of spores) {
    if (!camera.isInView(spore.x, spore.y, 20)) continue
    const spScr = camera.worldToScreen(spore)
    const pulse = Math.sin(currentTime * 0.003 * spore.pulseSpeed)
    const alpha = Math.max(0.18, spore.baseAlpha + pulse * 0.38)

    ctx.fillStyle = spore.color
    ctx.globalAlpha = alpha
    ctx.beginPath()
    ctx.arc(spScr.x, spScr.y, spore.size, 0, Math.PI * 2)
    ctx.fill()
    ctx.globalAlpha = 1.0
  }
}

/**
 * 12. RAIN PARTICLES
 */
export function drawRainParticles(
  ctx: CanvasRenderingContext2D,
  viewWidth: number,
  viewHeight: number,
  raindrops: { x: number; y: number; length: number; speed: number }[],
  delta: number
) {
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.38)'
  ctx.lineWidth = 1.5
  for (const drop of raindrops) {
    drop.y += drop.speed * delta
    drop.x -= drop.speed * 0.25 * delta
    if (drop.y > viewHeight) {
      drop.y = -20
      drop.x = Math.random() * viewWidth
    }
    ctx.beginPath()
    ctx.moveTo(drop.x, drop.y)
    ctx.lineTo(drop.x - drop.length * 0.25, drop.y + drop.length)
    ctx.stroke()
  }
}
