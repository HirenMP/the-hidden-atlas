import { createContext, useContext } from 'react'
import { createInvestigation, type InvestigationState } from './investigation.ts'

/** 'saved' after a confirmed write, 'unsaved' when the last change stayed in this tab only. */
export type InvestigationSaveStatus = 'idle' | 'saved' | 'unsaved'

export interface InvestigationApi {
  /** False outside a writer-owned expedition (default context): the board is read-only. */
  editable: boolean
  state: InvestigationState
  status: InvestigationSaveStatus
  /** Applies the change in this tab and attempts an immediate save. Returns whether it was saved. */
  commit: (next: InvestigationState) => boolean
}

const READ_ONLY: InvestigationApi = {
  editable: false,
  state: createInvestigation(),
  status: 'idle',
  commit: () => false,
}

export const InvestigationContext = createContext<InvestigationApi>(READ_ONLY)

export function useInvestigation(): InvestigationApi {
  return useContext(InvestigationContext)
}
