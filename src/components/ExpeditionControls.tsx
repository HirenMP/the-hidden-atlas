import { useContext } from 'react'

import { Expedition } from '../game/expeditionContext'

export function PauseButton({inline = false}: {inline?: boolean}) {
  const { pause } = useContext(Expedition)
  return <button type="button" className={'atlas-pause' + (inline ? ' inline' : '')}
    aria-label="Pause expedition" aria-keyshortcuts="P" onClick={pause}>Ⅱ Pause</button>
}
