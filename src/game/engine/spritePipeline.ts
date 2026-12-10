/**
 * SPRITE & TEXTURE ASSET PIPELINE V2
 * High-performance offscreen canvas sprite generation and caching.
 * Pre-renders detailed, irregular, organic environmental art assets:
 * - Seamless woodland floor texture pattern (loam, moss, leaf litter, grass)
 * - Authentic 2.5D tree sprites with branch forks, textured leaf bunches & crevices (NO circles!)
 * - Moss-covered granite boulders with 3D clefts
 * - Explorer canvas tent & supply crates
 * - Ancient mossy stone water gate ruins
 */

export interface CachedSprite {
  canvas: HTMLCanvasElement
  width: number
  height: number
  offsetX: number
  offsetY: number
}

// Global sprite caches
let cachedGroundPattern: CanvasPattern | null = null
const oakSpriteCache = new Map<number, CachedSprite>()
const pineSpriteCache = new Map<number, CachedSprite>()
const birchSpriteCache = new Map<number, CachedSprite>()
const rockSpriteCache = new Map<string, CachedSprite>()
let cachedTentSprite: CachedSprite | null = null
let cachedAncientGateSprite: CachedSprite | null = null
let cachedAncientGateRestoredSprite: CachedSprite | null = null

function createOffscreen(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width)
  canvas.height = Math.ceil(height)
  const ctx = canvas.getContext('2d')!
  return { canvas, ctx }
}

function pseudoRandom(seed: number): number {
  const x = Math.sin(seed++) * 10000
  return x - Math.floor(x)
}

/**
 * 1. SEAMLESS TEXTURED WOODLAND GROUND PATTERN
 */
export function getGroundTexturePattern(mainCtx: CanvasRenderingContext2D): CanvasPattern | null {
  if (cachedGroundPattern) return cachedGroundPattern

  const size = 512
  const { canvas, ctx } = createOffscreen(size, size)

  // 1. Base deep forest loam
  ctx.fillStyle = '#14251a'
  ctx.fillRect(0, 0, size, size)

  // 2. Organic soil & humus variegation
  for (let i = 0; i < 350; i++) {
    const seed = i * 17.31
    const x = pseudoRandom(seed) * size
    const y = pseudoRandom(seed + 1) * size
    const r = 10 + pseudoRandom(seed + 2) * 26
    const alpha = 0.18 + pseudoRandom(seed + 3) * 0.22
    ctx.fillStyle = pseudoRandom(seed + 4) > 0.5 ? `rgba(18, 38, 24, ${alpha})` : `rgba(28, 20, 14, ${alpha})`
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
    if (x - r < 0) {
      ctx.beginPath()
      ctx.arc(x + size, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    if (x + r > size) {
      ctx.beginPath()
      ctx.arc(x - size, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    if (y - r < 0) {
      ctx.beginPath()
      ctx.arc(x, y + size, r, 0, Math.PI * 2)
      ctx.fill()
    }
    if (y + r > size) {
      ctx.beginPath()
      ctx.arc(x, y - size, r, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // 3. Velvet emerald moss carpets
  for (let i = 0; i < 80; i++) {
    const seed = i * 43.19 + 700
    const x = pseudoRandom(seed) * size
    const y = pseudoRandom(seed + 1) * size
    const rx = 16 + pseudoRandom(seed + 2) * 32
    const ry = 12 + pseudoRandom(seed + 3) * 22
    const rot = pseudoRandom(seed + 4) * Math.PI
    const shade = pseudoRandom(seed + 5) > 0.5 ? '#1a3a27' : '#224830'

    ctx.fillStyle = shade
    ctx.beginPath()
    ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2)
    ctx.fill()

    // Moss highlight
    ctx.fillStyle = 'rgba(52, 211, 153, 0.15)'
    ctx.beginPath()
    ctx.ellipse(x - 2, y - 2, rx * 0.6, ry * 0.6, rot, 0, Math.PI * 2)
    ctx.fill()
  }

  // 4. Scattered autumn leaf litter (russet, amber, ochre, brown)
  const leafColors = ['#78350f', '#92400e', '#b45309', '#a16207', '#451a03', '#5c3d28']
  for (let i = 0; i < 300; i++) {
    const seed = i * 31.73 + 1200
    const x = pseudoRandom(seed) * size
    const y = pseudoRandom(seed + 1) * size
    const length = 3.5 + pseudoRandom(seed + 2) * 4
    const width = 2 + pseudoRandom(seed + 3) * 2.2
    const angle = pseudoRandom(seed + 4) * Math.PI * 2
    const color = leafColors[Math.floor(pseudoRandom(seed + 5) * leafColors.length)]

    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(angle)
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)'
    ctx.beginPath()
    ctx.ellipse(0.8, 0.8, length, width, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(0, 0, length, width, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  // 5. Pine needles & fine grass
  ctx.strokeStyle = '#2d6a4f'
  ctx.lineWidth = 1.2
  for (let i = 0; i < 150; i++) {
    const seed = i * 59.2 + 2500
    const x = pseudoRandom(seed) * size
    const y = pseudoRandom(seed + 1) * size
    const len = 4 + pseudoRandom(seed + 2) * 6
    const dir = pseudoRandom(seed + 3) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + Math.cos(dir) * len, y + Math.sin(dir) * len)
    ctx.stroke()
  }

  // 6. Smooth tiny forest pebbles
  for (let i = 0; i < 60; i++) {
    const seed = i * 83.1 + 4000
    const x = pseudoRandom(seed) * size
    const y = pseudoRandom(seed + 1) * size
    const pr = 1.5 + pseudoRandom(seed + 2) * 2
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)'
    ctx.beginPath()
    ctx.arc(x + 0.8, y + 0.8, pr, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#475569'
    ctx.beginPath()
    ctx.arc(x, y, pr, 0, Math.PI * 2)
    ctx.fill()
  }

  cachedGroundPattern = mainCtx.createPattern(canvas, 'repeat')
  return cachedGroundPattern
}

/**
 * Helper: Draws an organic textured leaf puff (cluster of overlapping small leaf blades)
 */
function drawTexturedLeafPuff(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  baseColor: string,
  highlightColor: string,
  shadowColor: string,
  seed: number
) {
  const petals = 9
  // 1. Under-shadow leaves
  ctx.fillStyle = shadowColor
  for (let p = 0; p < petals; p++) {
    const ang = (p / petals) * Math.PI * 2 + pseudoRandom(seed + p) * 0.4
    const d = radius * (0.6 + pseudoRandom(seed + p * 3) * 0.35)
    const lx = cx + Math.cos(ang) * d
    const ly = cy + Math.sin(ang) * d + 2
    const lr = radius * (0.35 + pseudoRandom(seed + p * 5) * 0.2)
    ctx.beginPath()
    ctx.ellipse(lx, ly, lr * 1.1, lr * 0.75, ang, 0, Math.PI * 2)
    ctx.fill()
  }

  // 2. Main body leaves
  ctx.fillStyle = baseColor
  for (let p = 0; p < petals; p++) {
    const ang = (p / petals) * Math.PI * 2
    const d = radius * (0.5 + pseudoRandom(seed + p * 7) * 0.3)
    const lx = cx + Math.cos(ang) * d
    const ly = cy + Math.sin(ang) * d
    const lr = radius * (0.32 + pseudoRandom(seed + p * 2) * 0.18)
    ctx.beginPath()
    ctx.ellipse(lx, ly, lr * 1.1, lr * 0.75, ang + 0.3, 0, Math.PI * 2)
    ctx.fill()
  }

  // 3. Sunlit top-left leaf crests
  ctx.fillStyle = highlightColor
  for (let p = 0; p < 4; p++) {
    const ang = -Math.PI * 0.65 + (p / 4) * Math.PI * 0.7 + pseudoRandom(seed + p * 11) * 0.3
    const d = radius * (0.35 + pseudoRandom(seed + p * 13) * 0.3)
    const lx = cx + Math.cos(ang) * d - 2
    const ly = cy + Math.sin(ang) * d - 2
    const lr = radius * (0.24 + pseudoRandom(seed + p * 4) * 0.15)
    ctx.beginPath()
    ctx.ellipse(lx, ly, lr * 1.1, lr * 0.7, ang, 0, Math.PI * 2)
    ctx.fill()
  }
}

/**
 * 2. ANCIENT ELDER OAK SPRITE
 * Magnificent sprawling ancient oak with:
 * - Thick gnarled woody branches visible weaving through deep canopy crevices
 * - Organic, textured leaf clusters with notched edges (NO simple circles!)
 * - Deep 3D volume shading and sunlit crown crests
 */
export function getOakTreeSprite(canopyRadius: number): CachedSprite {
  const key = Math.round(canopyRadius)
  const cached = oakSpriteCache.get(key)
  if (cached) return cached

  const r = canopyRadius
  const padding = 32
  const width = r * 2 + padding * 2
  const height = r * 2 + padding * 2
  const cx = width / 2
  const cy = height / 2

  const { canvas, ctx } = createOffscreen(width, height)

  // 1. Gnarled Woody Main Branches
  ctx.strokeStyle = '#22140b'
  ctx.lineCap = 'round'
  const limbs = 7
  const branchCoords: { x: number; y: number; r: number }[] = []

  for (let b = 0; b < limbs; b++) {
    const ang = (b / limbs) * Math.PI * 2 + pseudoRandom(b * 19) * 0.3
    const len = r * (0.65 + pseudoRandom(b * 23) * 0.28)
    const bx = cx + Math.cos(ang) * len
    const by = cy + Math.sin(ang) * len

    ctx.lineWidth = 8
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.quadraticCurveTo(
      cx + Math.cos(ang + 0.35) * (len * 0.5),
      cy + Math.sin(ang + 0.35) * (len * 0.5),
      bx,
      by
    )
    ctx.stroke()

    // Sub-branches
    ctx.lineWidth = 4
    const subAng = ang + (pseudoRandom(b * 31) > 0.5 ? 0.5 : -0.5)
    const subLen = len * 0.4
    ctx.beginPath()
    ctx.moveTo(bx * 0.7 + cx * 0.3, by * 0.7 + cy * 0.3)
    ctx.lineTo(bx + Math.cos(subAng) * subLen, by + Math.sin(subAng) * subLen)
    ctx.stroke()

    branchCoords.push({ x: bx, y: by, r: r * (0.35 + pseudoRandom(b * 41) * 0.15) })
  }

  // 2. Deep Shadow Leaf Undersides (creates realistic depth and crevices between limbs)
  for (const b of branchCoords) {
    drawTexturedLeafPuff(
      ctx,
      b.x,
      b.y + 4,
      b.r * 1.15,
      '#0a1d12',
      '#133822',
      '#05110a',
      Math.round(b.x * 13 + b.y * 7)
    )
  }

  // 3. Middle Tier Foliage Clusters
  for (const b of branchCoords) {
    drawTexturedLeafPuff(
      ctx,
      b.x,
      b.y,
      b.r,
      '#1a4327',
      '#2a693e',
      '#0f2817',
      Math.round(b.x * 17 + b.y * 11)
    )
  }

  // 4. Central Trunk Crown Leaf Mass (bridges the center)
  drawTexturedLeafPuff(
    ctx,
    cx,
    cy,
    r * 0.55,
    '#205230',
    '#34824d',
    '#112919',
    1024
  )

  // 5. Sunlit Leaf Crests (Upper-left sun highlights)
  for (let i = 0; i < 4; i++) {
    const ang = -Math.PI * 0.75 + (i / 4) * Math.PI * 0.8
    const d = r * (0.35 + pseudoRandom(i * 53) * 0.25)
    const hx = cx + Math.cos(ang) * d
    const hy = cy + Math.sin(ang) * d
    drawTexturedLeafPuff(
      ctx,
      hx,
      hy,
      r * 0.32,
      '#2f7a47',
      '#52b76e',
      '#1a4427',
      i * 300
    )
  }

  // 6. Hanging Moss / Vine Tendrils
  ctx.strokeStyle = 'rgba(74, 222, 128, 0.3)'
  ctx.lineWidth = 1.8
  for (let m = 0; m < 5; m++) {
    const mang = (m / 5) * Math.PI * 2 + 0.3
    const mdist = r * 0.72
    const mx = cx + Math.cos(mang) * mdist
    const my = cy + Math.sin(mang) * mdist
    ctx.beginPath()
    ctx.moveTo(mx, my)
    ctx.quadraticCurveTo(mx + 4, my + 8, mx - 2, my + 15)
    ctx.stroke()
  }

  const sprite: CachedSprite = {
    canvas,
    width,
    height,
    offsetX: cx,
    offsetY: cy,
  }
  oakSpriteCache.set(key, sprite)
  return sprite
}

/**
 * 3. PRIMEVAL SPRUCE / PINE SPRITE
 * Coniferous evergreen with:
 * - Jagged needle star boughs pointing outward in tiers
 * - Frosted spruce needle tip highlights
 * - Central spire apex
 */
export function getPineTreeSprite(canopyRadius: number): CachedSprite {
  const key = Math.round(canopyRadius)
  const cached = pineSpriteCache.get(key)
  if (cached) return cached

  const r = canopyRadius
  const padding = 24
  const width = r * 2 + padding * 2
  const height = r * 2 + padding * 2
  const cx = width / 2
  const cy = height / 2

  const { canvas, ctx } = createOffscreen(width, height)

  const drawNeedleRing = (radius: number, count: number, fill: string, tipHighlight: string, yOff: number, seed: number) => {
    ctx.fillStyle = fill
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + pseudoRandom(seed + i) * 0.2
      const len = radius * (0.88 + pseudoRandom(seed + i * 3) * 0.22)
      const tipX = cx + Math.cos(ang) * len
      const tipY = cy + Math.sin(ang) * len + yOff
      const baseL = ang - 0.24
      const baseR = ang + 0.24
      const bRad = radius * 0.45

      ctx.beginPath()
      ctx.moveTo(cx + Math.cos(baseL) * bRad, cy + Math.sin(baseL) * bRad + yOff)
      ctx.lineTo(tipX, tipY)
      ctx.lineTo(cx + Math.cos(baseR) * bRad, cy + Math.sin(baseR) * bRad + yOff)
      ctx.closePath()
      ctx.fill()

      // Frosted spruce needle crest
      ctx.strokeStyle = tipHighlight
      ctx.lineWidth = 1.4
      ctx.beginPath()
      ctx.moveTo(cx + Math.cos(ang) * (radius * 0.4), cy + Math.sin(ang) * (radius * 0.4) + yOff)
      ctx.lineTo(tipX, tipY)
      ctx.stroke()
    }
  }

  // 1. Lower Boughs (Dark teal-black shadow)
  drawNeedleRing(r, 12, '#091c13', 'rgba(16, 185, 129, 0.15)', 4, 100)

  // 2. Mid Boughs (Spruce Green)
  drawNeedleRing(r * 0.85, 11, '#113524', 'rgba(52, 211, 153, 0.35)', 1, 200)

  // 3. Upper Boughs (Emerald Green)
  drawNeedleRing(r * 0.68, 9, '#1a4a33', 'rgba(52, 211, 153, 0.55)', -2, 300)

  // 4. Crown Apex (Frosty Conifer Tip)
  drawNeedleRing(r * 0.45, 7, '#246142', '#86efac', -4, 400)

  // Spire peak
  ctx.fillStyle = '#34d399'
  ctx.beginPath()
  ctx.arc(cx - 2, cy - 5, r * 0.16, 0, Math.PI * 2)
  ctx.fill()

  const sprite: CachedSprite = {
    canvas,
    width,
    height,
    offsetX: cx,
    offsetY: cy,
  }
  pineSpriteCache.set(key, sprite)
  return sprite
}

/**
 * 4. TWISTED BIRCH SPRITE
 * Slender, winding white bark limbs visible with black bark lenticels,
 * and fluttery golden-green / chartreuse leaf bunches.
 */
export function getBirchTreeSprite(canopyRadius: number): CachedSprite {
  const key = Math.round(canopyRadius)
  const cached = birchSpriteCache.get(key)
  if (cached) return cached

  const r = canopyRadius
  const padding = 26
  const width = r * 2 + padding * 2
  const height = r * 2 + padding * 2
  const cx = width / 2
  const cy = height / 2

  const { canvas, ctx } = createOffscreen(width, height)

  // 1. Distinctive White/Cream Birch Limbs
  ctx.strokeStyle = '#e2ded4'
  ctx.lineWidth = 5
  ctx.lineCap = 'round'
  const limbs = 5
  const branchTips: { x: number; y: number }[] = []

  for (let i = 0; i < limbs; i++) {
    const ang = (i / limbs) * Math.PI * 2 + 0.3
    const len = r * (0.68 + pseudoRandom(i * 17) * 0.22)
    const bx = cx + Math.cos(ang) * len
    const by = cy + Math.sin(ang) * len

    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.quadraticCurveTo(
      cx + Math.cos(ang + 0.4) * (len * 0.5),
      cy + Math.sin(ang + 0.4) * (len * 0.5),
      bx,
      by
    )
    ctx.stroke()
    branchTips.push({ x: bx, y: by })
  }

  // Black lenticels / bark marks
  ctx.strokeStyle = '#271f18'
  ctx.lineWidth = 1.8
  for (let i = 0; i < limbs; i++) {
    const ang = (i / limbs) * Math.PI * 2 + 0.3
    const len = r * 0.38
    const bx = cx + Math.cos(ang) * len
    const by = cy + Math.sin(ang) * len
    ctx.beginPath()
    ctx.moveTo(bx - 3, by - 1)
    ctx.lineTo(bx + 3, by + 1)
    ctx.stroke()
  }

  // 2. Fluttery Golden-Green Leaf Bunches at branch nodes
  for (const tip of branchTips) {
    drawTexturedLeafPuff(
      ctx,
      tip.x,
      tip.y,
      r * 0.48,
      '#2b5c28',
      '#65a30d',
      '#132b12',
      Math.round(tip.x * 19 + tip.y)
    )
  }

  // Central crown leaf bunch
  drawTexturedLeafPuff(
    ctx,
    cx,
    cy,
    r * 0.52,
    '#367032',
    '#84cc16',
    '#183816',
    888
  )

  const sprite: CachedSprite = {
    canvas,
    width,
    height,
    offsetX: cx,
    offsetY: cy,
  }
  birchSpriteCache.set(key, sprite)
  return sprite
}

/**
 * 5. MOSS-COVERED GRANITE BOULDER SPRITE
 */
export function getRockSprite(radius: number, mossTint: string): CachedSprite {
  const key = `${Math.round(radius)}_${mossTint}`
  const cached = rockSpriteCache.get(key)
  if (cached) return cached

  const r = radius
  const padding = 14
  const width = r * 2 + padding * 2
  const height = r * 2 + padding * 2
  const cx = width / 2
  const cy = height / 2

  const { canvas, ctx } = createOffscreen(width, height)

  // Drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
  ctx.beginPath()
  ctx.ellipse(cx, cy + 4, r * 1.15, r * 0.75, 0, 0, Math.PI * 2)
  ctx.fill()

  // Irregular boulder silhouette
  ctx.fillStyle = '#334139'
  ctx.beginPath()
  const rockPoints = 8
  for (let i = 0; i < rockPoints; i++) {
    const ang = (i / rockPoints) * Math.PI * 2
    const dist = r * (0.85 + pseudoRandom(i * 19 + 50) * 0.3)
    const px = cx + Math.cos(ang) * dist
    const py = cy + Math.sin(ang) * dist * 0.85
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fill()

  // Facet highlight
  ctx.fillStyle = '#42554a'
  ctx.beginPath()
  ctx.ellipse(cx - r * 0.25, cy - r * 0.2, r * 0.55, r * 0.4, -0.3, 0, Math.PI * 2)
  ctx.fill()

  // Moss blanket
  ctx.fillStyle = mossTint || '#1e5234'
  ctx.beginPath()
  ctx.ellipse(cx - r * 0.2, cy - r * 0.25, r * 0.5, r * 0.35, 0.2, 0, Math.PI * 2)
  ctx.fill()

  ctx.strokeStyle = '#18241d'
  ctx.lineWidth = 1.4
  ctx.stroke()

  const sprite: CachedSprite = {
    canvas,
    width,
    height,
    offsetX: cx,
    offsetY: cy,
  }
  rockSpriteCache.set(key, sprite)
  return sprite
}

/**
 * 6. EXPLORER CAMPSITE TENT SPRITE
 */
export function getCampsiteTentSprite(): CachedSprite {
  if (cachedTentSprite) return cachedTentSprite

  const width = 160
  const height = 130
  const cx = width / 2
  const cy = height / 2

  const { canvas, ctx } = createOffscreen(width, height)

  // Drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)'
  ctx.beginPath()
  ctx.ellipse(cx - 4, cy + 16, 52, 28, 0, 0, Math.PI * 2)
  ctx.fill()

  // Canvas tent A-frame
  ctx.fillStyle = '#453526'
  ctx.beginPath()
  ctx.moveTo(cx - 44, cy + 30)
  ctx.lineTo(cx, cy - 36)
  ctx.lineTo(cx + 44, cy + 30)
  ctx.closePath()
  ctx.fill()

  // Canvas shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)'
  ctx.beginPath()
  ctx.moveTo(cx - 44, cy + 30)
  ctx.lineTo(cx, cy - 36)
  ctx.lineTo(cx, cy + 30)
  ctx.closePath()
  ctx.fill()

  ctx.strokeStyle = '#261c14'
  ctx.lineWidth = 2.5
  ctx.stroke()

  // Open doorway
  ctx.fillStyle = '#17110c'
  ctx.beginPath()
  ctx.moveTo(cx - 16, cy + 30)
  ctx.lineTo(cx, cy - 4)
  ctx.lineTo(cx + 16, cy + 30)
  ctx.closePath()
  ctx.fill()

  // Ridgepole
  ctx.strokeStyle = '#854d0e'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(cx, cy - 36)
  ctx.lineTo(cx, cy + 30)
  ctx.stroke()

  // Guy ropes
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(cx - 44, cy + 30)
  ctx.lineTo(cx - 62, cy + 38)
  ctx.moveTo(cx + 44, cy + 30)
  ctx.lineTo(cx + 62, cy + 38)
  ctx.stroke()

  cachedTentSprite = {
    canvas,
    width,
    height,
    offsetX: cx,
    offsetY: cy,
  }
  return cachedTentSprite
}

/**
 * 7. ANCIENT MOSSY STONE WATER GATE RUIN SPRITE
 */
export function getAncientGateSprite(isRestored: boolean): CachedSprite {
  if (isRestored && cachedAncientGateRestoredSprite) return cachedAncientGateRestoredSprite
  if (!isRestored && cachedAncientGateSprite) return cachedAncientGateSprite

  const width = 220
  const height = 220
  const cx = width / 2
  const cy = height / 2

  const { canvas, ctx } = createOffscreen(width, height)

  // 1. Plinth Drop Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)'
  ctx.beginPath()
  ctx.ellipse(cx, cy + 12, 82, 54, 0, 0, Math.PI * 2)
  ctx.fill()

  // 2. Weathered Octagonal Megalithic Foundation (Granite & Moss)
  ctx.fillStyle = isRestored ? '#1d382b' : '#222f28'
  ctx.beginPath()
  const sides = 8
  const platR = 72
  for (let s = 0; s < sides; s++) {
    const a = (s / sides) * Math.PI * 2 + Math.PI / 8
    const px = cx + Math.cos(a) * platR
    const py = cy + Math.sin(a) * platR
    if (s === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = isRestored ? '#2f6d4d' : '#141d19'
  ctx.lineWidth = 3
  ctx.stroke()

  // 3. Cracked Flagstones & Masonry Joints
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)'
  ctx.lineWidth = 1.5
  for (let s = 0; s < 6; s++) {
    const a = (s / 6) * Math.PI * 2
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(a) * 30, cy + Math.sin(a) * 30)
    ctx.lineTo(cx + Math.cos(a + 0.2) * 65, cy + Math.sin(a + 0.2) * 65)
    ctx.stroke()
  }

  // 4. Clinging Ivy & Moss Overgrowth patches
  ctx.fillStyle = '#1e5234'
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + 0.15
    const mx = cx + Math.cos(a) * 58
    const my = cy + Math.sin(a) * 58
    ctx.beginPath()
    ctx.ellipse(mx, my, 12, 7, a, 0, Math.PI * 2)
    ctx.fill()
  }

  // 5. Carved Hydraulic Conduit Groove
  ctx.strokeStyle = '#0f1714'
  ctx.lineWidth = 6
  ctx.beginPath()
  ctx.arc(cx, cy, 42, 0, Math.PI * 2)
  ctx.stroke()

  // Subtle aquatic rune inlay
  ctx.strokeStyle = isRestored ? 'rgba(52, 211, 153, 0.65)' : 'rgba(34, 211, 238, 0.45)'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.arc(cx, cy, 42, 0, Math.PI * 2)
  ctx.stroke()

  // 6. 4 Carved Monolith Stone Pillars with Capstones
  const pillarCoords = [
    { x: -42, y: -42 },
    { x: 42, y: -42 },
    { x: -42, y: 42 },
    { x: 42, y: 42 },
  ]
  for (const p of pillarCoords) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)'
    ctx.fillRect(cx + p.x - 10, cy + p.y - 4, 24, 18)

    ctx.fillStyle = '#2b3635'
    ctx.fillRect(cx + p.x - 12, cy + p.y - 12, 24, 24)
    ctx.strokeStyle = '#121817'
    ctx.lineWidth = 2
    ctx.strokeRect(cx + p.x - 12, cy + p.y - 12, 24, 24)

    ctx.fillStyle = '#3a4a48'
    ctx.fillRect(cx + p.x - 14, cy + p.y - 14, 28, 6)

    ctx.fillStyle = '#225934'
    ctx.fillRect(cx + p.x - 10, cy + p.y - 8, 8, 12)

    ctx.fillStyle = isRestored ? '#34d399' : '#38bdf8'
    ctx.fillRect(cx + p.x - 3, cy + p.y - 3, 6, 6)
  }

  // 7. Central Sacred Submerged Water Basin
  ctx.fillStyle = '#06282d'
  ctx.beginPath()
  ctx.arc(cx, cy, 26, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#164e63'
  ctx.lineWidth = 2
  ctx.stroke()

  const sprite: CachedSprite = {
    canvas,
    width,
    height,
    offsetX: cx,
    offsetY: cy,
  }

  if (isRestored) cachedAncientGateRestoredSprite = sprite
  else cachedAncientGateSprite = sprite

  return sprite
}
