/**
 * Investigation state and canonical deductions (master plan §4.4, §5.2).
 *
 * The investigation layer never creates history. It works only with records the player has
 * recorded, keeps player-authored material visibly separate from canon, and verifies a deduction
 * only when existing record text states its conclusion. Every basis quotation below is an exact
 * substring of an existing record, which test-investigation.mjs enforces.
 *
 * Persisted shape (save v6 `investigation`, schema version 1), written in this key order:
 *   { version: 1, links: [{a, b, note}], hypotheses: [{id, text, cites, status}], deductions: [id] }
 */
import { CODEX_ENTRIES } from '../story/storyData.ts'
import {
  ALLOCATIONS_ID,
  CLOSING_ORDER_ID,
  FLOOD_MARKS_ID,
  RETURN_ID,
} from '../sanctuary/sanctuaryProgress.ts'
import { galleryCodex } from '../sanctuary/convergence.ts'
import { CROSSING_RECORD } from '../ending/ending.ts'
import { EMERGENCY_SPILL_ID, ROOT_FEED_ID, TRANSIT_ORDER_ID } from '../threshold/thresholdProgress.ts'
import { SURVEY_CHART_ID } from '../observatory/silentMeridian.ts'

export const INVESTIGATION_VERSION = 1

/** Bounds for user-authored material. The UI enforces them; the reader rejects anything larger. */
export const INVESTIGATION_LIMITS = {
  links: 40,
  hypotheses: 24,
  note: 240,
  hypothesis: 480,
  cites: 6,
} as const

export interface PlayerLink {
  /** Canonical record ids, stored with a < b so each pair has exactly one representation. */
  a: string
  b: string
  note: string
}

export type HypothesisStatus = 'open' | 'set_aside'

export interface Hypothesis {
  id: number
  text: string
  cites: string[]
  status: HypothesisStatus
}

export interface InvestigationState {
  version: typeof INVESTIGATION_VERSION
  links: PlayerLink[]
  hypotheses: Hypothesis[]
  deductions: DeductionId[]
}

const RECORD_IDS: ReadonlySet<string> = new Set(CODEX_ENTRIES.map((entry) => entry.id))
const STATUSES: readonly HypothesisStatus[] = ['open', 'set_aside']

export function isRecordId(id: unknown): id is string {
  return typeof id === 'string' && RECORD_IDS.has(id)
}

export function createInvestigation(): InvestigationState {
  return { version: INVESTIGATION_VERSION, links: [], hypotheses: [], deductions: [] }
}

export function isEmptyInvestigation(state: InvestigationState): boolean {
  return state.links.length === 0 && state.hypotheses.length === 0 && state.deductions.length === 0
}

// ---------------------------------------------------------------------------------------------
// Canonical deductions
// ---------------------------------------------------------------------------------------------

export interface DeductionReading {
  id: string
  text: string
  /** Restrained feedback for a reading the cited records do not support. Empty for the supported reading. */
  feedback: string
}

export interface DeductionBasis {
  recordId: string
  /** Exact substring of the record's description or significance. */
  quote: string
}

export interface Deduction {
  id: string
  question: string
  /** Records that must be recorded for the line of inquiry to appear, and cited to verify it. */
  requires: readonly string[]
  /** Records that are relevant if cited, but not needed. */
  supports: readonly string[]
  readings: readonly DeductionReading[]
  supported: string
  /** Shown when the supported reading is chosen without the records that establish it. */
  missing: string
  /** 'established' = the records state the conclusion; 'unresolved' = the records support only "unknown". */
  outcome: 'established' | 'unresolved'
  conclusion: string
  basis: readonly DeductionBasis[]
  /** The open question the verified deduction leaves, phrased only from the same records. */
  followUp: string
}

export const DEDUCTIONS = [
  {
    id: 'crossing_arrivals',
    question: 'Did every group assigned to the high crossing arrive?',
    requires: [ALLOCATIONS_ID, RETURN_ID],
    supports: [],
    readings: [
      { id: 'all', text: 'Yes. All three wards listed at dawn returned their seals at the high crossing.', feedback: '' },
      { id: 'missing', text: 'No. One ward is missing from the dusk return.',
        feedback: 'Seli’s return reads “All three ward seals received.” No ward is missing from it.' },
      { id: 'beyond', text: 'The records follow the wards beyond the crossing.',
        feedback: 'Neither record goes past the high crossing. Where the wards went next is not written here.' },
    ],
    supported: 'all',
    missing: 'That reading fits, but it rests on both ends of the crossing day. Cite the dawn list and the dusk return together.',
    outcome: 'established',
    conclusion: 'All three wards named in the dawn allocations reached the high crossing.',
    basis: [
      { recordId: ALLOCATIONS_ID, quote: 'Seli logged the three groups assigned to the high crossing before the lower conduits were isolated.' },
      { recordId: RETURN_ID, quote: 'All three ward seals received.' },
      { recordId: RETURN_ID, quote: 'The matched seals confirm that all three groups listed in the departure allocations reached the high crossing.' },
    ],
    followUp: 'Neither record follows the wards past the high crossing.',
  },
  {
    id: 'bypass_holds',
    question: 'Did the wardens have to reopen the damaged return to keep water moving?',
    requires: [TRANSIT_ORDER_ID, EMERGENCY_SPILL_ID],
    supports: [ROOT_FEED_ID],
    readings: [
      { id: 'bypass', text: 'No. The sentinel bypass held, and the sump took the excess while the damaged southern conduits stayed isolated.', feedback: '' },
      { id: 'reopened', text: 'Yes. The bypass failed and the return was reopened.',
        feedback: 'The transit order says the sentinel’s return signal confirms the bypass can hold without opening the damaged return.' },
      { id: 'roots', text: 'The excess water was released into the root basins.',
        feedback: 'The Emergency Spill record says the sump held the excess water. Nothing cited sends it into the root basins.' },
    ],
    supported: 'bypass',
    missing: 'The order explains the bypass. Cite the record that shows where the excess water went.',
    outcome: 'established',
    conclusion: 'The damaged return was not needed: the bypass held and the sump took the excess while the southern conduits stayed isolated.',
    basis: [
      { recordId: TRANSIT_ORDER_ID, quote: 'The sentinel’s return signal confirms the bypass can hold without opening the damaged return.' },
      { recordId: EMERGENCY_SPILL_ID, quote: 'The sump held excess water while the wardens isolated damaged southern conduits.' },
    ],
    followUp: 'The transit order sends the next keeper to the crossing rolls.',
  },
  {
    id: 'return_sealed',
    question: 'Why was the central return kept shut?',
    requires: [CLOSING_ORDER_ID, FLOOD_MARKS_ID],
    supports: [galleryCodex('cap'), TRANSIT_ORDER_ID],
    readings: [
      { id: 'damaged', text: 'Shifting stone had damaged it. The flood marks showed the channels no longer agreed, and Nera ordered it kept shut.', feedback: '' },
      { id: 'attack', text: 'It was sealed against attackers.',
        feedback: 'The closing order names shifting stone, not an attack. None of the cited records describes one.' },
      { id: 'dry', text: 'It had run dry and was no longer needed.',
        feedback: 'The same order says to feed the crossing until the last mark comes back. The water had not gone; the return was damaged.' },
    ],
    supported: 'damaged',
    missing: 'The order records what Nera decided. Cite the measurements that show why.',
    outcome: 'established',
    conclusion: 'The return was kept shut because shifting stone had damaged it, as Nera’s order and the flood marks both record.',
    basis: [
      { recordId: CLOSING_ORDER_ID, quote: 'The stone has shifted again. Keep the return shut.' },
      { recordId: FLOOD_MARKS_ID, quote: 'A broken ring across shifted masonry showed that the channels no longer agreed.' },
      { recordId: FLOOD_MARKS_ID, quote: 'The surviving measurements help explain Nera’s decision to leave the fractured return capped.' },
    ],
    followUp: 'The order also says to feed the crossing until the last mark comes back.',
  },
  {
    id: 'safe_outlets',
    question: 'What did the wardens leave running when they sealed the core?',
    requires: [CLOSING_ORDER_ID, galleryCodex('basin')],
    supports: [galleryCodex('roots'), galleryCodex('spill'), galleryCodex('lower'), galleryCodex('cap'), CROSSING_RECORD],
    readings: [
      { id: 'together', text: 'The three safe outlets — root beds, spillway and lower channel — together from one layout, with the damaged return left shut.', feedback: '' },
      { id: 'one', text: 'One outlet at a time, switched as each was needed.',
        feedback: 'The basin note says turning one route off to serve another breaks the balance.' },
      { id: 'return', text: 'The central return, alongside the other three.',
        feedback: 'The basin note ends: “The central return stays sealed.”' },
    ],
    supported: 'together',
    missing: 'The basin note describes the layout. Cite the order that names the safe outlets.',
    outcome: 'established',
    conclusion: 'The safe outlets were meant to run together from one layout, while the damaged return stayed sealed.',
    basis: [
      { recordId: CLOSING_ORDER_ID, quote: 'Safe outlets serve the root beds, spillway and lower channel.' },
      { recordId: galleryCodex('basin'), quote: 'One layout must feed the roots, carry the overflow and sustain the lower current at the same time.' },
      { recordId: galleryCodex('basin'), quote: 'The central return stays sealed.' },
    ],
    followUp: 'The records explain how the water was left. They do not say where the people went after the crossing.',
  },
  {
    id: 'meridian_bearing',
    question: 'Where does the 315° survey line lead?',
    requires: [SURVEY_CHART_ID],
    supports: ['codex_celestial_observatory'],
    readings: [
      { id: 'unknown', text: 'The records do not say. The endpoint is blank, so the destination stays unresolved.', feedback: '' },
      { id: 'gauge', text: 'To the Skyfall Gauge.',
        feedback: 'The seasonal sight ends at the Skyfall Gauge. The survey line is a separate line fixed to north, and its endpoint is blank.' },
      { id: 'named', text: 'To a destination named on the chart.',
        feedback: 'Nothing on the chart names one. The endpoint of the survey line is blank.' },
    ],
    supported: 'unknown',
    missing: 'Cite the chart itself.',
    outcome: 'unresolved',
    conclusion: 'The records support no destination for the 315° bearing. It remains an open question.',
    basis: [
      { recordId: SURVEY_CHART_ID, quote: 'The survey line leaves the Observatory at 315° from fixed north, and its endpoint is blank.' },
      { recordId: SURVEY_CHART_ID, quote: 'Its destination remains unknown.' },
    ],
    followUp: 'The bearing may lead to another survey station. Nothing recorded confirms it.',
  },
] as const satisfies readonly Deduction[]

export type DeductionId = (typeof DEDUCTIONS)[number]['id']
const DEDUCTION_IDS: readonly string[] = DEDUCTIONS.map((d) => d.id)

export function isDeductionId(id: unknown): id is DeductionId {
  return typeof id === 'string' && DEDUCTION_IDS.includes(id)
}

export function getDeduction(id: DeductionId): Deduction {
  return DEDUCTIONS.find((d) => d.id === id) as Deduction
}

/** Lines of inquiry whose required records are all recorded. Others stay concealed. */
export function availableDeductions(recorded: readonly string[]): Deduction[] {
  const have = new Set(recorded)
  return (DEDUCTIONS as readonly Deduction[]).filter((d) => d.requires.every((id) => have.has(id)))
}

export type DeductionResult =
  | { result: 'verified'; message: string }
  | { result: 'needs_evidence'; message: string }
  | { result: 'not_supported'; message: string }
  | { result: 'unavailable'; message: string }

/**
 * Tests a reading against cited records. Only recorded records count as citations, so an
 * unrecorded id can never verify anything. Nothing here awards XP, relics or progress.
 */
export function testDeduction(
  deduction: Deduction,
  readingId: string,
  cited: readonly string[],
  recorded: readonly string[],
): DeductionResult {
  const have = new Set(recorded)
  if (!deduction.requires.every((id) => have.has(id))) {
    return { result: 'unavailable', message: 'This line of inquiry needs records you have not made yet.' }
  }
  const reading = deduction.readings.find((r) => r.id === readingId)
  if (!reading) return { result: 'not_supported', message: 'Choose a reading to test.' }
  if (reading.id !== deduction.supported) return { result: 'not_supported', message: reading.feedback }
  const citedRecorded = new Set(cited.filter((id) => have.has(id)))
  if (!deduction.requires.every((id) => citedRecorded.has(id))) {
    return { result: 'needs_evidence', message: deduction.missing }
  }
  return {
    result: 'verified',
    message: deduction.outcome === 'unresolved'
      ? 'Verified as unresolved. The records support leaving this open.'
      : 'Verified. The cited records state this.',
  }
}

// ---------------------------------------------------------------------------------------------
// State operations (pure; return the same object when nothing changes)
// ---------------------------------------------------------------------------------------------

const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`)

export function findLink(state: InvestigationState, a: string, b: string): PlayerLink | undefined {
  const key = pairKey(a, b)
  return state.links.find((l) => pairKey(l.a, l.b) === key)
}

export type EditResult = { ok: true; state: InvestigationState } | { ok: false; reason: string }

export function addLink(state: InvestigationState, a: string, b: string, note: string): EditResult {
  if (!isRecordId(a) || !isRecordId(b)) return { ok: false, reason: 'Both ends must be recorded evidence.' }
  if (a === b) return { ok: false, reason: 'A record cannot be connected to itself.' }
  if (findLink(state, a, b)) return { ok: false, reason: 'These records are already connected. Edit the existing connection instead.' }
  if (state.links.length >= INVESTIGATION_LIMITS.links) return { ok: false, reason: `The board holds at most ${INVESTIGATION_LIMITS.links} connections.` }
  const trimmed = note.trim()
  if (trimmed.length > INVESTIGATION_LIMITS.note) return { ok: false, reason: `Keep the note under ${INVESTIGATION_LIMITS.note} characters.` }
  const [x, y] = a < b ? [a, b] : [b, a]
  return { ok: true, state: normalizeInvestigation({ ...state, links: [...state.links, { a: x, b: y, note: trimmed }] }) }
}

export function editLinkNote(state: InvestigationState, a: string, b: string, note: string): EditResult {
  const link = findLink(state, a, b)
  if (!link) return { ok: false, reason: 'That connection no longer exists.' }
  const trimmed = note.trim()
  if (trimmed.length > INVESTIGATION_LIMITS.note) return { ok: false, reason: `Keep the note under ${INVESTIGATION_LIMITS.note} characters.` }
  return { ok: true, state: { ...state, links: state.links.map((l) => (l === link ? { ...l, note: trimmed } : l)) } }
}

export function removeLink(state: InvestigationState, a: string, b: string): InvestigationState {
  const link = findLink(state, a, b)
  return link ? { ...state, links: state.links.filter((l) => l !== link) } : state
}

function checkHypothesis(text: string, cites: readonly string[]): string | null {
  const trimmed = text.trim()
  if (!trimmed) return 'Write the hypothesis before recording it.'
  if (trimmed.length > INVESTIGATION_LIMITS.hypothesis) return `Keep the hypothesis under ${INVESTIGATION_LIMITS.hypothesis} characters.`
  if (cites.length > INVESTIGATION_LIMITS.cites) return `Cite at most ${INVESTIGATION_LIMITS.cites} records.`
  if (!cites.every(isRecordId) || new Set(cites).size !== cites.length) return 'Citations must be distinct recorded evidence.'
  return null
}

export function addHypothesis(state: InvestigationState, text: string, cites: readonly string[]): EditResult {
  const problem = checkHypothesis(text, cites)
  if (problem) return { ok: false, reason: problem }
  if (state.hypotheses.length >= INVESTIGATION_LIMITS.hypotheses) {
    return { ok: false, reason: `The notebook holds at most ${INVESTIGATION_LIMITS.hypotheses} hypotheses. Delete one first.` }
  }
  const id = state.hypotheses.reduce((max, h) => Math.max(max, h.id), 0) + 1
  return { ok: true, state: { ...state, hypotheses: [...state.hypotheses, { id, text: text.trim(), cites: [...cites], status: 'open' }] } }
}

export function updateHypothesis(
  state: InvestigationState,
  id: number,
  changes: Partial<Pick<Hypothesis, 'text' | 'cites' | 'status'>>,
): EditResult {
  const current = state.hypotheses.find((h) => h.id === id)
  if (!current) return { ok: false, reason: 'That hypothesis no longer exists.' }
  const next = { ...current, ...changes }
  const problem = checkHypothesis(next.text, next.cites)
  if (problem) return { ok: false, reason: problem }
  if (!STATUSES.includes(next.status)) return { ok: false, reason: 'Unknown status.' }
  return {
    ok: true,
    state: { ...state, hypotheses: state.hypotheses.map((h) => (h.id === id ? { ...next, text: next.text.trim() } : h)) },
  }
}

export function removeHypothesis(state: InvestigationState, id: number): InvestigationState {
  return state.hypotheses.some((h) => h.id === id)
    ? { ...state, hypotheses: state.hypotheses.filter((h) => h.id !== id) }
    : state
}

export function recordDeduction(state: InvestigationState, id: DeductionId): InvestigationState {
  if (state.deductions.includes(id)) return state
  return normalizeInvestigation({ ...state, deductions: [...state.deductions, id] })
}

/** Canonical ordering so identical investigations always serialize to identical bytes. */
export function normalizeInvestigation(state: InvestigationState): InvestigationState {
  return {
    version: INVESTIGATION_VERSION,
    links: [...state.links]
      .map((l) => (l.a < l.b ? { a: l.a, b: l.b, note: l.note } : { a: l.b, b: l.a, note: l.note }))
      .sort((x, y) => (x.a === y.a ? (x.b < y.b ? -1 : 1) : x.a < y.a ? -1 : 1)),
    hypotheses: [...state.hypotheses]
      .sort((x, y) => x.id - y.id)
      .map((h) => ({ id: h.id, text: h.text, cites: [...h.cites], status: h.status })),
    deductions: DEDUCTION_IDS.filter((id): id is DeductionId => state.deductions.includes(id as DeductionId)),
  }
}

// ---------------------------------------------------------------------------------------------
// Save reader
// ---------------------------------------------------------------------------------------------

export type InvestigationRead =
  | { status: 'ok'; value: InvestigationState }
  | { status: 'invalid' }
  | { status: 'unsupported' }

const isPlain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const hasOnly = (v: Record<string, unknown>, keys: string[]) => Object.keys(v).every((k) => keys.includes(k))

/**
 * Strict reader for the persisted shape. Structural damage is `invalid`; anything a newer writer
 * could legitimately produce (higher schema version, unknown keys, unknown record or deduction ids,
 * unknown statuses) is `unsupported`, so the existing save gate preserves the bytes untouched.
 */
export function readInvestigation(raw: unknown): InvestigationRead {
  if (!isPlain(raw)) return { status: 'invalid' }
  if (!hasOnly(raw, ['version', 'links', 'hypotheses', 'deductions'])) return { status: 'unsupported' }
  if (typeof raw.version !== 'number' || !Number.isInteger(raw.version)) return { status: 'invalid' }
  if (raw.version > INVESTIGATION_VERSION) return { status: 'unsupported' }
  if (raw.version !== INVESTIGATION_VERSION) return { status: 'invalid' }
  const { links, hypotheses, deductions } = raw
  if (!Array.isArray(links) || !Array.isArray(hypotheses) || !Array.isArray(deductions)) return { status: 'invalid' }
  if (links.length > INVESTIGATION_LIMITS.links || hypotheses.length > INVESTIGATION_LIMITS.hypotheses) return { status: 'invalid' }

  let unsupported = false
  const seenPairs = new Set<string>()
  for (const link of links) {
    if (!isPlain(link) || typeof link.a !== 'string' || typeof link.b !== 'string' || typeof link.note !== 'string') return { status: 'invalid' }
    if (!hasOnly(link, ['a', 'b', 'note'])) unsupported = true
    if (link.a === link.b || link.note.length > INVESTIGATION_LIMITS.note) return { status: 'invalid' }
    const key = pairKey(link.a, link.b)
    if (seenPairs.has(key)) return { status: 'invalid' }
    seenPairs.add(key)
    if (!isRecordId(link.a) || !isRecordId(link.b)) unsupported = true
  }
  const seenIds = new Set<number>()
  for (const h of hypotheses) {
    if (!isPlain(h) || typeof h.id !== 'number' || !Number.isInteger(h.id) || h.id < 1 ||
      typeof h.text !== 'string' || !Array.isArray(h.cites) || typeof h.status !== 'string') return { status: 'invalid' }
    if (!hasOnly(h, ['id', 'text', 'cites', 'status'])) unsupported = true
    if (seenIds.has(h.id)) return { status: 'invalid' }
    seenIds.add(h.id)
    const text = h.text
    if (!text.trim() || text.length > INVESTIGATION_LIMITS.hypothesis || h.cites.length > INVESTIGATION_LIMITS.cites) return { status: 'invalid' }
    if (!h.cites.every((c) => typeof c === 'string') || new Set(h.cites).size !== h.cites.length) return { status: 'invalid' }
    if (!h.cites.every(isRecordId)) unsupported = true
    if (!STATUSES.includes(h.status as HypothesisStatus)) unsupported = true
  }
  if (!deductions.every((d) => typeof d === 'string') || new Set(deductions).size !== deductions.length) return { status: 'invalid' }
  if (!deductions.every(isDeductionId)) unsupported = true
  if (unsupported) return { status: 'unsupported' }

  return {
    status: 'ok',
    value: normalizeInvestigation({
      version: INVESTIGATION_VERSION,
      links: links as PlayerLink[],
      hypotheses: hypotheses as Hypothesis[],
      deductions: deductions as DeductionId[],
    }),
  }
}

/** Value to place in the save envelope: omitted entirely while the notebook is empty. */
export function toSaved(state: InvestigationState): InvestigationState | undefined {
  return isEmptyInvestigation(state) ? undefined : normalizeInvestigation(state)
}
