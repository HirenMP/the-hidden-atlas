// A single foreground expedition. Storage, loading and UI keep browser time.
let stoppedAt: number | undefined
let offset = 0
const changes = new Set<() => void>()
export const gameNow = () => (stoppedAt ?? performance.now()) - offset
export function suspendGame(stop: boolean) {
  if (stop === (stoppedAt !== undefined)) return
  if (stop) {
    stoppedAt = performance.now()
    window.dispatchEvent(new Event('blur'))
    window.dispatchEvent(new Event('atlas-pause'))
  } else {
    offset += performance.now() - stoppedAt!
    stoppedAt = undefined
  }
  for (const notify of [...changes]) notify()
}

export function gameFrame(draw: FrameRequestCallback) {
  let id = 0
  function schedule() {
    cancelAnimationFrame(id)
    if (stoppedAt === undefined) id = requestAnimationFrame(() => {
      changes.delete(schedule)
      draw(gameNow())
    })
  }
  changes.add(schedule)
  schedule()
  return () => { changes.delete(schedule); cancelAnimationFrame(id) }
}

function timer(fn: () => void, ms: number, repeat: boolean) {
  let due = gameNow() + ms
  let id = 0
  function schedule() {
    window.clearTimeout(id)
    if (stoppedAt === undefined) id = window.setTimeout(() => {
      if (repeat) { due = gameNow() + ms; schedule() }
      else changes.delete(schedule)
      fn()
    }, Math.max(0, due - gameNow()))
  }
  changes.add(schedule)
  schedule()
  return () => { changes.delete(schedule); window.clearTimeout(id) }
}
export const gameTimeout = (fn: () => void, ms: number) => timer(fn, ms, false)
export const gameInterval = (fn: () => void, ms: number) => timer(fn, ms, true)
export const cancelGameTask = (cancel: () => void) => cancel()
