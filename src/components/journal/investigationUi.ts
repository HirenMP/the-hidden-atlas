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

/**
 * After an action replaces the control that had focus (a deleted row, a submitted form, a verified
 * question), move focus to a stable target once React has rendered, so keyboard and screen-reader
 * users are not dropped to the top of the document. Leaves focus alone when it is still in place.
 */
export function restoreFocus(target: () => HTMLElement | null | undefined) {
  requestAnimationFrame(() => {
    const active = document.activeElement
    // A control that has just been disabled still reports as focused until the browser's next
    // focus fix-up moves focus to <body>, outside the Journal; treat it as lost already.
    const lost = !active || active === document.body || !active.isConnected ||
      (active as HTMLButtonElement).disabled === true
    if (lost) target()?.focus()
  })
}

/** Describes the confirmed state of storage: 'saved' only when the stored notes match the screen. */
export function saveStatusText(editable: boolean, status: InvestigationSaveStatus): string {
  if (!editable) return 'Read-only here. Start an expedition to keep notes on the board.'
  if (status === 'saved') return 'Your notes are saved with this expedition.'
  if (status === 'unsaved') {
    return 'Not saved. The latest notes are kept in this tab only until a save succeeds: storage refused the write, this tab does not hold the save, or the expedition has no checkpoint yet.'
  }
  return 'Notes you add here are saved with this expedition.'
}
