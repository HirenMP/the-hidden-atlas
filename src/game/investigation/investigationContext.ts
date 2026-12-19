import { createContext, useContext } from 'react'
import { createInvestigation, type EditResult, type InvestigationState } from './investigation.ts'

/**
 * Derived from storage, not from the last button press:
 * 'saved'   the notes on screen match the notes in the last confirmed write;
 * 'unsaved' they differ (a refused write, no checkpoint yet, or the slot changed underneath);
 * 'idle'    they match and nothing has been edited in this session.
 */
export type InvestigationSaveStatus = 'idle' | 'saved' | 'unsaved'

/** An edit is applied to the latest notes, never to a render-time copy, so rapid edits cannot overwrite each other. */
export type InvestigationEdit = (current: InvestigationState) => EditResult | InvestigationState

export type CommitOutcome =
  | { ok: true; saved: boolean }
  | { ok: false; saved: false; reason: string }

export interface InvestigationApi {
  /** False outside a writer-owned expedition (default context): the board is read-only. */
  editable: boolean
  state: InvestigationState
  status: InvestigationSaveStatus
  /** Applies the edit in this tab and attempts an immediate save of the notes. */
  commit: (edit: InvestigationEdit) => CommitOutcome
}

const READ_ONLY: InvestigationApi = {
  editable: false,
  state: createInvestigation(),
  status: 'idle',
  commit: () => ({ ok: false, saved: false, reason: 'Read-only here. Start an expedition to keep notes on the board.' }),
}

export const InvestigationContext = createContext<InvestigationApi>(READ_ONLY)

export function useInvestigation(): InvestigationApi {
  return useContext(InvestigationContext)
}

/** The board's notice for a committed edit. */
export function commitNotice(outcome: CommitOutcome, done: string): string {
  if (!outcome.ok) return outcome.reason
  return outcome.saved ? done : `${done} Not saved: kept in this tab only.`
}
