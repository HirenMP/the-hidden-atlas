import type { KeyboardEvent } from 'react'
import type { InvestigationSaveStatus } from '../../game/investigation/investigationContext'

/** Most records the comparison table holds at once; also the citation limit of a hypothesis. */
export { INVESTIGATION_LIMITS } from '../../game/investigation/investigation'

/**
 * Escape in a draft field must not throw away what the player is writing. The first Escape
 * leaves the field (the draft stays); Escape with an empty field, or a second Escape, closes the
 * Journal as everywhere else.
 */
export function keepDraftOnEscape(event: KeyboardEvent<HTMLTextAreaElement | HTMLInputElement>) {
  if (event.key !== 'Escape' || !event.currentTarget.value) return
  event.preventDefault()
  event.stopPropagation()
  event.currentTarget.blur()
}

export function saveStatusText(editable: boolean, status: InvestigationSaveStatus): string {
  if (!editable) return 'Read-only here. Start an expedition to keep notes on the board.'
  if (status === 'saved') return 'Your notes are saved with this expedition.'
  if (status === 'unsaved') {
    return 'Not saved. The change is kept in this tab only: this tab does not hold the save, or storage refused the write.'
  }
  return 'Notes you add here are saved with this expedition.'
}
