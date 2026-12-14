/**
 * Procedural establishing shot for the Adventure Home.
 *
 * Original technique, no image assets: a seeded, layered landscape rendered once to a
 * canvas with atmospheric perspective (distant layers are lighter, bluer and lower in
 * contrast), conifer-textured ridgelines, a rim-lit ruined aqueduct, a lit river and
 * dark foreground framing. It is a TEMPORARY treatment: final key art should be a
 * photographic/painted plate (see VISUAL_DIRECTION.md §9).
 */
type Rgb = [number, number, number]

function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function makeNoise(seed: number) {
  const r = rng(seed)
  const lattice = Array.from({ length: 512 }, r)
  const at = (i: number) => lattice[((i % 512) + 512) % 512]
  const smooth = (t: number) => t * t * (3 - 2 * t)
  const n1 = (x: number) => {
    const i = Math.floor(x)
    return at(i) + (at(i + 1) - at(i)) * smooth(x - i)
  }
  const n2 = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y)
    const h = (a: number, b: number) => at(a * 31 + b * 57)
    const u = smooth(x - xi), v = smooth(y - yi)
    const top = h(xi, yi) + (h(xi + 1, yi) - h(xi, yi)) * u
    const bot = h(xi, yi + 1) + (h(xi + 1, yi + 1) - h(xi, yi + 1)) * u
    return top + (bot - top) * v
  }
  const fbm1 = (x: number, oct = 5) => {
    let s = 0, a = 0.5, f = 1
    for (let o = 0; o < oct; o++) { s += n1(x * f + o * 17.3) * a; a *= 0.5; f *= 2.03 }
    return s
  }
  const fbm2 = (x: number, y: number, oct = 5) => {
    let s = 0, a = 0.5, f = 1
    for (let o = 0; o < oct; o++) { s += n2(x * f + o * 9.1, y * f + o * 4.7) * a; a *= 0.5; f *= 2.05 }
    return s
  }
  return { fbm1, fbm2 }
}

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const css = (c: Rgb, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`

export function paintEstablishingShot(canvas: HTMLCanvasElement) {
  const W = 1600, H = 900
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const { fbm1, fbm2 } = makeNoise(1907)
  const rnd = rng(42)
  const SUN = { x: W * 0.64, y: H * 0.5 }

  // ---- Sky: low golden-hour sun, cool zenith ----
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.62)
  sky.addColorStop(0, css([22, 36, 48]))
  sky.addColorStop(0.45, css([78, 102, 112]))
  sky.addColorStop(0.8, css([196, 160, 118]))
  sky.addColorStop(1, css([232, 190, 132]))
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, H)

  // Clouds: low-res fBm, stretched, lit from beneath near the sun
  const cw = 260, ch = 90
  const cloud = ctx.createImageData(cw, ch)
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const d = fbm2(x * 0.018, y * 0.06 + 3) * 1.15 - 0.42
      const alpha = Math.max(0, Math.min(1, d * 2.4)) * (1 - y / ch) * 0.55
      const sx = (x / cw) * W
      const near = Math.max(0, 1 - Math.hypot(sx - SUN.x, (y / ch) * H * 0.45 - SUN.y * 0.2) / 900)
      const c = mix([86, 104, 116], [244, 196, 138], near * near * 1.2)
      const i = (y * cw + x) * 4
      cloud.data[i] = c[0]; cloud.data[i + 1] = c[1]; cloud.data[i + 2] = c[2]; cloud.data[i + 3] = alpha * 255
    }
  }
  const tmp = document.createElement('canvas')
  tmp.width = cw; tmp.height = ch
  tmp.getContext('2d')!.putImageData(cloud, 0, 0)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(tmp, 0, 0, W, H * 0.5)

  // Sun: small, hot core with a physically modest halo
  const halo = ctx.createRadialGradient(SUN.x, SUN.y, 0, SUN.x, SUN.y, 420)
  halo.addColorStop(0, css([255, 226, 170, ], 0.85))
  halo.addColorStop(0.08, css([248, 200, 140], 0.45))
  halo.addColorStop(0.4, css([226, 160, 100], 0.12))
  halo.addColorStop(1, css([226, 160, 100], 0))
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, W, H)

  // ---- Ridge layers (far → near) ----
  const HAZE_WARM: Rgb = [214, 170, 124]
  const HAZE_COOL: Rgb = [112, 134, 142]
  interface Layer { base: number; amp: number; freq: number; seed: number; col: Rgb; haze: number; trees: number }
  const layers: Layer[] = [
    { base: 0.5, amp: 0.1, freq: 0.0032, seed: 1, col: [70, 92, 96], haze: 0.7, trees: 0 },
    { base: 0.56, amp: 0.085, freq: 0.0042, seed: 2, col: [52, 76, 78], haze: 0.52, trees: 0 },
    { base: 0.63, amp: 0.07, freq: 0.0058, seed: 3, col: [38, 60, 60], haze: 0.36, trees: 5 },
    { base: 0.72, amp: 0.06, freq: 0.0075, seed: 4, col: [24, 42, 42], haze: 0.2, trees: 9 },
  ]
  const ridgeY = (L: Layer, x: number) => (L.base + (fbm1(x * L.freq + L.seed * 31, 6) - 0.5) * 2 * L.amp) * H

  const paintRidge = (L: Layer) => {
    const midX = W * 0.5
    // Colour: the sun-side is warmer; distance mixes toward haze.
    const g = ctx.createLinearGradient(0, L.base * H - L.amp * H, 0, H)
    const lit = mix(L.col, HAZE_WARM, L.haze * 0.9)
    const cool = mix(L.col, HAZE_COOL, L.haze * 0.8)
    g.addColorStop(0, css(mix(cool, lit, 0.5)))
    g.addColorStop(0.5, css(mix(L.col, HAZE_COOL, L.haze * 0.55)))
    g.addColorStop(1, css(mix(L.col, [10, 20, 22], 0.35)))
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(0, H)
    for (let x = 0; x <= W; x += 4) ctx.lineTo(x, ridgeY(L, x))
    ctx.lineTo(W, H)
    ctx.closePath()
    ctx.fill()

    // Conifer serration + sun-side rim light on the ridge line
    if (L.trees) {
      ctx.fillStyle = css(mix(L.col, [8, 18, 18], 0.25))
      for (let x = 0; x < W; x += 1.5 + rnd() * 3.5) {
        const clump = fbm1(x * 0.035 + L.seed * 7, 3)          // stands of trees, clearings between
        if (clump < 0.38) continue
        const y = ridgeY(L, x)
        const h = L.trees * (0.3 + rnd() * 1.1) * (0.4 + 1.6 * (clump - 0.3))
        const w = 1.2 + rnd() * 1.6 + h * 0.08
        ctx.fillStyle = css(mix(L.col, [8, 18, 18], 0.15 + rnd() * 0.3))
        ctx.beginPath()
        ctx.moveTo(x - w, y + 4)
        ctx.lineTo(x + (rnd() - 0.5) * 1.2, y - h)
        ctx.lineTo(x + w, y + 4)
        ctx.fill()
      }
    }
    const rim = Math.max(0, 1 - Math.abs(midX - SUN.x) / W)
    ctx.strokeStyle = css(mix([255, 214, 150], HAZE_WARM, 0.3), 0.18 * rim * (1 - L.haze * 0.5))
    ctx.lineWidth = 1.2
    ctx.beginPath()
    for (let x = 0; x <= W; x += 4) {
      const y = ridgeY(L, x) - (L.trees ? L.trees * 0.8 : 0)
      if (x === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }

  // Atmospheric veil between layers
  const veil = (y0: number, y1: number, a: number) => {
    const g = ctx.createLinearGradient(0, y0, 0, y1)
    g.addColorStop(0, css(HAZE_WARM, 0))
    g.addColorStop(1, css(HAZE_WARM, a))
    ctx.fillStyle = g
    ctx.fillRect(0, y0, W, y1 - y0)
  }

  paintRidge(layers[0]); veil(H * 0.42, H * 0.62, 0.3)
  paintRidge(layers[1]); veil(H * 0.5, H * 0.7, 0.26)
  paintRidge(layers[2])

  // ---- Lost aqueduct standing on the third ridge (rim-lit, partly collapsed, hazed) ----
  {
    const spans = 11, span = 62, x0 = W * 0.4, deckH = 20, pierW = 17, archH = 54
    const base = ridgeY(layers[2], x0 + 300) + 14
    const deckY = base - archH - deckH - 20
    const stone = mix([78, 68, 54], HAZE_COOL, 0.34)
    ctx.save()
    ctx.fillStyle = css(stone)
    ctx.beginPath()
    for (let i = 0; i < spans; i++) {
      const x = x0 + i * span
      const broken = i >= 6 && i <= 7
      const top = broken ? deckY + 12 + (i - 6) * 14 : deckY
      ctx.rect(x, top + (broken ? rnd() * 6 : 0), span, base + 16 - top)
      // archway cutout (evenodd)
      const ax = x + pierW / 2, aw = span - pierW
      ctx.moveTo(ax, base + 16)
      ctx.lineTo(ax, base - archH + aw / 2)
      ctx.arc(ax + aw / 2, base - archH + aw / 2, aw / 2, Math.PI, 0)
      ctx.lineTo(ax + aw, base + 16)
      ctx.closePath()
    }
    ctx.fill('evenodd')
    // sun-side rim and shadowed faces
    ctx.fillStyle = css([236, 190, 130], 0.16)
    for (let i = 0; i < spans; i++) if (i < 6 || i > 7) ctx.fillRect(x0 + i * span, deckY + 1, 2, deckH + 4)
    ctx.fillStyle = css([8, 16, 18], 0.28)
    ctx.fillRect(x0, deckY + deckH, 6 * span, 5)
    ctx.fillRect(x0 + 8 * span, deckY + deckH, 3 * span, 5)
    // vegetation reclaiming the deck
    ctx.fillStyle = css([28, 46, 42], 0.85)
    for (let x = x0; x < x0 + spans * span; x += 2) {
      if (x > x0 + 6 * span && x < x0 + 8 * span) continue
      const c = fbm1(x * 0.06, 2)
      if (c < 0.5) continue
      const h = (c - 0.45) * 38 * (0.5 + rnd())
      ctx.fillRect(x, deckY - h + 2, 2 + rnd() * 2, h + 3)
    }
    ctx.restore()
  }
  veil(H * 0.56, H * 0.76, 0.2)
  paintRidge(layers[3])

  // ---- River in the valley: reflects the sky, darkens into the foreground ----
  {
    const top = H * 0.74
    const water = ctx.createLinearGradient(0, top, 0, H)
    water.addColorStop(0, css([214, 176, 130], 0.9))
    water.addColorStop(0.35, css([112, 124, 120], 0.95))
    water.addColorStop(1, css([14, 28, 30], 1))
    ctx.fillStyle = water
    ctx.beginPath()
    ctx.moveTo(W * 0.5, top)
    ctx.bezierCurveTo(W * 0.56, H * 0.8, W * 0.46, H * 0.86, W * 0.58, H)
    ctx.lineTo(W * 0.18, H)
    ctx.bezierCurveTo(W * 0.36, H * 0.88, W * 0.44, H * 0.8, W * 0.5, top)
    ctx.fill()
    // glints cluster toward the sun
    for (let i = 0; i < 160; i++) {
      const y = top + Math.pow(rnd(), 1.6) * (H - top)
      const x = SUN.x * 0.82 + (rnd() - 0.5) * (80 + (y - top) * 0.9)
      ctx.fillStyle = css([255, 226, 176], 0.08 + rnd() * 0.22 * (1 - (y - top) / (H - top)))
      ctx.fillRect(x, y, 6 + rnd() * 26, 1)
    }
  }

  // ---- Foreground framing: rock, roots and ferns in near-black, rim-lit edges ----
  const dark: Rgb = [7, 14, 14]
  ctx.fillStyle = css(dark)
  ctx.beginPath()
  ctx.moveTo(0, H)
  ctx.lineTo(0, H * 0.74)
  for (let x = 0; x <= W * 0.3; x += 12) ctx.lineTo(x, H * (0.78 + 0.22 * (x / (W * 0.3)) ** 1.4) - fbm1(x * 0.02, 3) * 40)
  ctx.lineTo(W * 0.3, H)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(W, H)
  ctx.lineTo(W, H * 0.8)
  for (let x = W; x >= W * 0.72; x -= 12) ctx.lineTo(x, H * (0.84 + 0.16 * ((W - x) / (W * 0.28)) ** 1.3) - fbm1(x * 0.02 + 40, 3) * 30)
  ctx.lineTo(W * 0.72, H)
  ctx.fill()
  // ferns: arching fronds
  const fern = (fx: number, fy: number, size: number, dir: number) => {
    for (let k = 0; k < 14; k++) {
      const ang = -Math.PI / 2 + dir * (0.2 + k * 0.17) + (rnd() - 0.5) * 0.2
      const len = size * (0.6 + rnd() * 0.5)
      const ex = fx + Math.cos(ang) * len, ey = fy + Math.sin(ang) * len + len * 0.35
      ctx.strokeStyle = css(mix(dark, [24, 44, 38], rnd() * 0.5))
      ctx.lineWidth = 2 + rnd() * 2
      ctx.beginPath()
      ctx.moveTo(fx, fy)
      ctx.quadraticCurveTo(fx + Math.cos(ang) * len * 0.5, fy + Math.sin(ang) * len * 0.9, ex, ey)
      ctx.stroke()
    }
  }
  fern(W * 0.05, H * 0.96, 190, 1); fern(W * 0.17, H * 0.99, 150, -1)
  fern(W * 0.95, H * 0.98, 210, -1); fern(W * 0.84, H, 150, 1)
}
