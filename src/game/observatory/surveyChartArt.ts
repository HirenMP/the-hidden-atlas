import { SURVEY_INSCRIPTION } from './silentMeridian.ts'

export const CHART_WIDTH = 780
export const CHART_HEIGHT = 500

export function paintSurveyChart(canvas: HTMLCanvasElement) {
  canvas.width = CHART_WIDTH
  canvas.height = CHART_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  ctx.fillStyle = '#d5bc8d'
  ctx.fillRect(0, 0, CHART_WIDTH, CHART_HEIGHT)
  ctx.strokeStyle = '#493b29'
  ctx.lineWidth = 3
  ctx.strokeRect(15, 15, 750, 470)
  ctx.strokeRect(22, 22, 736, 456)
  ctx.textAlign = 'center'
  ctx.fillStyle = '#221d18'
  ctx.font = 'bold 39px Georgia, serif'
  ctx.fillText(SURVEY_INSCRIPTION[0], 390, 73)
  ctx.font = '20px monospace'
  ctx.fillText(SURVEY_INSCRIPTION[1], 390, 108)

  const stroke = (points: [number, number][], dashed = false) => {
    ctx.setLineDash(dashed ? [10, 8] : [])
    ctx.beginPath()
    for (const [x, y] of points) ctx.lineTo(x, y)
    ctx.stroke()
    ctx.setLineDash([])
  }

  // Fixed north is up. Only the seasonal line carries a destination marker.
  stroke([[96, 215], [96, 143]])
  stroke([[87, 155], [96, 143], [105, 155]])
  ctx.fillText('N', 96, 136)
  stroke([[391, 311], [255, 175]])
  stroke([[391, 311], [488, 286], [558, 228]], true)
  stroke([[558, 218], [568, 228], [558, 238], [548, 228], [558, 218]])
  ctx.fillText('SKYFALL GAUGE', 589, 205)
  ctx.fillText('315°', 236, 219)
  ctx.fillText('OBSERVATORY', 392, 346)
  ctx.beginPath()
  ctx.arc(391, 311, 7, 0, 2 * Math.PI)
  ctx.fill()
  for (const [x, y] of [[303, 204], [465, 244]]) {
    for (const offset of [-7, 0, 7]) stroke([[x + offset, y], [x + offset, y + 13]])
  }

  SURVEY_INSCRIPTION.slice(2).forEach((line, i) => ctx.fillText(line, 390, 387 + 31 * i))
}
