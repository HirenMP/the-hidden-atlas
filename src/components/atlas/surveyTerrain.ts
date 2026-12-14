import { getTerrainHeight } from '../../game/forestData'

/**
 * Paints a survey-sheet window (hillshade + contours + watercourse) from the game's own terrain
 * function — no external map data. Painted once per canvas; no animation.
 */
export const SHEET_SIZE = 3200
const PAPER: [number, number, number] = [217, 214, 196]
const RIVER_X = (z: number) => 800 + Math.sin(z * 0.005) * 120

export function paintSurveySheet(
  canvas: HTMLCanvasElement,
  { x0 = 0, y0 = 0, span = SHEET_SIZE, px = 960, contourStep = 1 }: { x0?: number; y0?: number; span?: number; px?: number; contourStep?: number } = {},
) {
  canvas.width = px
  canvas.height = px
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const N = Math.max(60, Math.round(px / 3))
  const cell = span / N
  const h = new Float32Array((N + 1) * (N + 1))
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) h[j * (N + 1) + i] = getTerrainHeight(x0 + i * cell, y0 + j * cell)
  const at = (i: number, j: number) => h[Math.min(N, Math.max(0, j)) * (N + 1) + Math.min(N, Math.max(0, i))]

  // Hillshade (light from the north-west) on a small buffer, upscaled smoothly.
  const shade = document.createElement('canvas')
  shade.width = N + 1
  shade.height = N + 1
  const sctx = shade.getContext('2d')!
  const img = sctx.createImageData(N + 1, N + 1)
  const EX = 2.2
  const L = [-0.55, -0.55, 0.63]
  for (let j = 0; j <= N; j++) {
    for (let i = 0; i <= N; i++) {
      const dx = (at(i + 1, j) - at(i - 1, j)) / (2 * cell)
      const dy = (at(i, j + 1) - at(i, j - 1)) / (2 * cell)
      const nx = -dx * EX * 10, ny = -dy * EX * 10
      const len = Math.hypot(nx, ny, 1)
      const s = (nx * L[0] + ny * L[1] + L[2]) / len
      const elev = (at(i, j) + 5) / 12 // ≈ 0..1
      const m = 0.95 + 0.22 * (s - 0.62)
      const r = (PAPER[0] - 10 * (1 - elev) + 8 * elev) * m
      const g = (PAPER[1] - 2 * (1 - elev)) * m
      const b = (PAPER[2] - 14 * elev + 4 * (1 - elev)) * m
      const k = (j * (N + 1) + i) * 4
      img.data[k] = r; img.data[k + 1] = g; img.data[k + 2] = b; img.data[k + 3] = 255
    }
  }
  sctx.putImageData(img, 0, 0)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(shade, 0, 0, px, px)

  // Watercourse implied by the terrain model's riverbed depression (centre line + banks).
  const toPx = (wx: number, wy: number): [number, number] => [((wx - x0) / span) * px, ((wy - y0) / span) * px]
  const riverWidth = (50 * 2 / span) * px
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const [w, col] of [[riverWidth, 'rgba(120,142,146,0.55)'], [riverWidth * 0.55, 'rgba(142,164,166,0.9)']] as const) {
    ctx.strokeStyle = col
    ctx.lineWidth = w
    ctx.beginPath()
    for (let y = y0 - 80; y <= y0 + span + 80; y += 40) {
      const [x, yy] = toPx(RIVER_X(y), y)
      if (y === y0 - 80) ctx.moveTo(x, yy)
      else ctx.lineTo(x, yy)
    }
    ctx.stroke()
  }

  // Contours via marching squares.
  const seg = (a: [number, number], b: [number, number]) => { ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]) }
  const sc = px / N
  for (let level = -5; level <= 9; level += contourStep) {
    const index = Math.round(level) % 5 === 0
    ctx.strokeStyle = index ? 'rgba(112,82,48,0.85)' : 'rgba(128,98,62,0.5)'
    ctx.lineWidth = index ? 1.5 : 0.8
    ctx.beginPath()
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1)
        const code = (a > level ? 8 : 0) | (b > level ? 4 : 0) | (c > level ? 2 : 0) | (d > level ? 1 : 0)
        if (code === 0 || code === 15) continue
        const lerp = (p: number, q: number) => (level - p) / (q - p)
        const top: [number, number] = [(i + lerp(a, b)) * sc, j * sc]
        const right: [number, number] = [(i + 1) * sc, (j + lerp(b, c)) * sc]
        const bottom: [number, number] = [(i + lerp(d, c)) * sc, (j + 1) * sc]
        const left: [number, number] = [i * sc, (j + lerp(a, d)) * sc]
        switch (code) {
          case 1: case 14: seg(left, bottom); break
          case 2: case 13: seg(bottom, right); break
          case 3: case 12: seg(left, right); break
          case 4: case 11: seg(top, right); break
          case 5: seg(top, left); seg(bottom, right); break
          case 6: case 9: seg(top, bottom); break
          case 7: case 8: seg(top, left); break
          case 10: seg(top, right); seg(left, bottom); break
        }
      }
    }
    ctx.stroke()
  }
}
