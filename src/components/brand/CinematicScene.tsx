import { useEffect, useRef } from 'react'
import { paintEstablishingShot } from './cinematicScene'

/**
 * Layered establishing shot: one static canvas (painted once, no animation loop) plus
 * cheap CSS layers for haze, light shafts, grain and vignette. Decorative, so hidden from AT.
 */
export function CinematicScene() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (canvas.current) paintEstablishingShot(canvas.current)
  }, [])
  return (
    <div className="cine" aria-hidden="true">
      <canvas ref={canvas} className="cine__plate" />
      <div className="cine__haze cine__haze--a" />
      <div className="cine__haze cine__haze--b" />
      <div className="cine__shafts" />
      <div className="cine__grain" />
      <div className="cine__vignette" />
    </div>
  )
}
