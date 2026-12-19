import { useLayoutEffect, useRef } from 'react'

export function useGameDialog(open: boolean) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    if (!open || !dialog) return
    const opener = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      // React may remove the dialog before the browser restores its opener.
      queueMicrotask(() => {
        if (opener instanceof HTMLElement && opener.isConnected && document.activeElement === document.body) {
          opener.focus({ preventScroll: true })
        }
      })
    }
  }, [open])
  return ref
}

/** The open modal dialog, if any. Focus may have left it (to <body> or a removed control), so
 *  `event.target.closest('dialog')` alone cannot tell whether a modal owns the screen. */
export function topModalDialog(): HTMLDialogElement | null {
  try {
    return document.querySelector<HTMLDialogElement>('dialog:modal')
  } catch {
    // Browsers without :modal: treat any open dialog as owning the screen.
    return document.querySelector<HTMLDialogElement>('dialog[open]')
  }
}
