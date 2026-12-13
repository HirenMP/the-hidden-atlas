import { useEffect } from 'react'
import type { RefObject } from 'react'

const controls = [
  { code: 'KeyW', label: 'Move forward', glyph: '↑' },
  { code: 'KeyA', label: 'Move left', glyph: '←' },
  { code: 'KeyS', label: 'Move backward', glyph: '↓' },
  { code: 'KeyD', label: 'Move right', glyph: '→' },
  { code: 'Space', label: 'Jump', glyph: 'Jump' },
] as const

export default function TempleTouchControls({
  keysRef, jump = true,
}: {
  keysRef: RefObject<Record<string, boolean>>
  jump?: boolean
}) {
  useEffect(() => () => {
    keysRef.current = {}
  }, [keysRef])

  return (
    <div className="temple-touch-controls" role="group" aria-label="Temple movement">
      {(jump ? controls : controls.slice(0, -1)).map(({ code, label, glyph }) => (
        <button
          key={code}
          type="button"
          aria-label={label}
          onPointerDown={(event) => {
            event.preventDefault()
            event.currentTarget.setPointerCapture(event.pointerId)
            keysRef.current[code] = true
          }}
          onLostPointerCapture={() => { keysRef.current[code] = false }}
        >
          {glyph}
        </button>
      ))}
    </div>
  )
}
