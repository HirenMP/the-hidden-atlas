import { useEffect, useRef } from 'react'
import { paintSurveyChart, CHART_HEIGHT, CHART_WIDTH } from './surveyChartArt.ts'
import {
  BOARD_MAX, BOARD_MIN, EMITTER, MIRRORS, RECEIVER, RECEIVER_SURFACE,
  SURVEY_CHART_ALT, SURVEY_CHART_TITLE, SURVEY_INSCRIPTION,
  mirrorSurface, normalAngle,
  type SurveyAlignment, type SurveyBeam,
} from './silentMeridian.ts'
import './SilentMeridian.css'

export function SurveyChartImage() {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (ref.current) paintSurveyChart(ref.current)
  }, [])
  return <canvas ref={ref} className="survey-chart-image" role="img" aria-label={SURVEY_CHART_ALT}
    width={CHART_WIDTH} height={CHART_HEIGHT} />
}

interface Props {
  alignment: SurveyAlignment
  beam: SurveyBeam
  recorded: boolean
  onTurn: (mirror: keyof SurveyAlignment, step: -1 | 1) => void
  onReset: () => void
  onRecord: () => void
  onClose: () => void
}

const mirrorNames = { mirrorA: 'Mirror A', mirrorB: 'Mirror B' } as const
const mirrorIds = ['mirrorA', 'mirrorB'] as const

export function SilentMeridianPanel({ alignment, beam, recorded, onTurn, onReset, onRecord, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  const chartVisible = recorded || beam.solved
  const status = beam.solved ? 'Receiver lit' : beam.reachedMirrorB ? 'Mirror B reached' : 'Receiver dark'
  const [minU, minV] = BOARD_MIN
  const [maxU, maxV] = BOARD_MAX

  return (
    <dialog
      className="silent-meridian-dialog"
      ref={ref}
      aria-labelledby="silent-meridian-title"
      onCancel={(event) => { event.preventDefault(); onClose() }}
    >
      <div className="silent-meridian-header">
        <h2 id="silent-meridian-title">The Silent Meridian</h2>
        <button type="button" onClick={onClose}>Back</button>
      </div>
      {!recorded && (
        <>
          <p>The same three-notch mark is etched on both rings. The season ring follows the Skyfall Gauge. Use the armillary’s fixed north reference to light the survey receiver.</p>
          <p>Turn the mirrors so the light reflects at equal angles on either side of each mirror’s normal.</p>
          <svg className="silent-meridian-board" viewBox={`${minU} ${-maxV} ${maxU - minU} ${maxV - minV}`}
            role="img" aria-label={`Top-down alignment diagram. ${status}.`}>
            <rect x={minU} y={-maxV} width={maxU - minU} height={maxV - minV} fill="#112420" />
            {beam.segments.map(({ from, to }, i) => (
              <line key={i} x1={from[0]} y1={-from[1]} x2={to[0]} y2={-to[1]}
                stroke="#fbe29f" strokeWidth=".065" strokeLinecap="round" />
            ))}
            <circle cx={EMITTER[0]} cy={-EMITTER[1]} r=".13" fill="#fbe29f" />
            <text x={EMITTER[0]} y={-EMITTER[1] + 0.5} textAnchor="middle">Emitter</text>
            {mirrorIds.map((id) => {
              const { start, end } = mirrorSurface(id, alignment[id])
              return (
                <g key={id}>
                  <line x1={start[0]} y1={-start[1]} x2={end[0]} y2={-end[1]}
                    stroke="#d1f5ee" strokeWidth=".13" strokeLinecap="round" />
                  <text x={MIRRORS[id][0] + 0.59} y={-MIRRORS[id][1] + 0.1}>{id === 'mirrorA' ? 'A' : 'B'}</text>
                </g>
              )
            })}
            <line x1={RECEIVER_SURFACE.start[0]} y1={-RECEIVER_SURFACE.start[1]}
              x2={RECEIVER_SURFACE.end[0]} y2={-RECEIVER_SURFACE.end[1]}
              stroke={beam.solved ? '#fbe29f' : '#abbab3'} strokeWidth=".15" strokeLinecap="round" />
            <text x={RECEIVER[0] + 0.45} y={-RECEIVER[1] + 0.1}>Receiver</text>
          </svg>
          <p role="status" className="silent-meridian-feedback">{beam.solved ? '◆' : '◇'} {status}</p>
          <div className="silent-meridian-controls">
            {mirrorIds.map((id) => (
              <div key={id} role="group" aria-label={mirrorNames[id]}>
                <span>{mirrorNames[id]} · {Math.round(normalAngle(alignment[id]) * 1800 / Math.PI) / 10}°</span>
                <button type="button" onClick={() => onTurn(id, 1)} aria-label={`Turn ${mirrorNames[id]} counterclockwise`}>↶</button>
                <button type="button" onClick={() => onTurn(id, -1)} aria-label={`Turn ${mirrorNames[id]} clockwise`}>↷</button>
              </div>
            ))}
          </div>
          <button type="button" className="silent-meridian-reset" onClick={onReset}>Reset alignment</button>
        </>
      )}
      {chartVisible && (
        <section className="silent-meridian-chart" aria-label={SURVEY_CHART_TITLE}>
          <h3>{SURVEY_CHART_TITLE}</h3>
          <SurveyChartImage />
          <div className="silent-meridian-inscription">
            {SURVEY_INSCRIPTION.map((line) => <div key={line}>{line}</div>)}
          </div>
          {recorded
            ? <p role="status">Survey chart recorded in the Journal.</p>
            : <button type="button" onClick={onRecord}>Record survey chart</button>}
        </section>
      )}
    </dialog>
  )
}
