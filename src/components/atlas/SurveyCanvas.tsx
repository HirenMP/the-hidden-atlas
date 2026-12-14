import { useEffect, useRef } from 'react'
import { paintSurveySheet } from './surveyTerrain'

export function SurveyCanvas(props: Parameters<typeof paintSurveySheet>[1] & { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const { className, x0, y0, span, px, contourStep } = props
  useEffect(() => {
    if (ref.current) paintSurveySheet(ref.current, { x0, y0, span, px, contourStep })
  }, [x0, y0, span, px, contourStep])
  return <canvas ref={ref} className={className} aria-hidden="true" />
}
