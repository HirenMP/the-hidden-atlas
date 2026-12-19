/**
 * Discovery presentation model (PROJECT_MASTER_PLAN.md §5.2, §8.8).
 *
 * Everything here is DERIVED from existing canon: CODEX_ENTRIES, the Sanctuary gallery notes,
 * the Crossing Record account, the investigation deductions and the player's StoryProgressState.
 * Nothing is persisted and no storage is read or written. Every statement shown to the player is
 * an exact substring of the record's own description or significance (test-discovery.mjs checks
 * this), so the presentation can reorganise canon but never adds to it.
 *
 * Callers pass only records the player has recorded. Nothing in this module returns a locked
 * record's title, description or inspection detail.
 */
import { CODEX_ENTRIES, RELIC_MEMORIES } from '../story/storyData.ts'
import type { CodexEntry, RelicMemory, StoryProgressState } from '../story/storyTypes.ts'
import { account, CROSSING_RECORD } from '../ending/ending.ts'
import { galleryCodex, galleryNotes, inspections, type GalleryRecord } from '../sanctuary/convergence.ts'
import { ALLOCATIONS_ID, CLOSING_ORDER_ID, WARD_ROSTER } from '../sanctuary/sanctuaryProgress.ts'
import { SURVEY_CHART_ID } from '../observatory/silentMeridian.ts'
import {
  EMERGENCY_SPILL_ID, ROOT_FEED_ID, SOUTHERN_LEAD_ID, TRANSIT_ORDER_ID,
} from '../threshold/thresholdProgress.ts'

/** The five presentation classes. Four follow the codex category; `science` is an audited subset
 *  of field observations whose text records an instrument, a measurement or an engineered feature. */
export type DiscoveryClass = 'field' | 'inscription' | 'artefact' | 'account' | 'science'

export const CLASS_LABEL: Record<DiscoveryClass, string> = {
  field: 'Field observation',
  inscription: 'Inscription',
  artefact: 'Artefact and relic',
  account: 'Historical account',
  science: 'Scientific and engineering observation',
}

/** What the inspection step is called for each class. */
export const INSPECT_LABEL: Record<DiscoveryClass, string> = {
  field: 'Field notes',
  inscription: 'Read the inscription',
  artefact: 'Examine recorded features',
  account: 'Read the account',
  science: 'Readings and features',
}

export const SCIENCE_IDS: ReadonlySet<string> = new Set([
  SOUTHERN_LEAD_ID, // a restored pressure indicator
  ROOT_FEED_ID, // a feeder and isolation gate
  EMERGENCY_SPILL_ID, // high-water marks in a spillway lining
  SURVEY_CHART_ID, // a survey chart with bearings from fixed north
  // Sanctuary gallery: each records an observed hydraulic feature and its carved mark. They stay
  // filed under Inscriptions in the Journal and keep their evidence type on the board.
  ...(['roots', 'spill', 'lower', 'cap', 'basin'] as const).map((g) => galleryCodex(g)),
])

/** Major discoveries end a mission, recover a relic or carry the campaign's open question.
 *  Everything else is a routine record and never interrupts play. */
export const MAJOR_REASON: Readonly<Record<string, string>> = {
  relic_verdant_sluice_talisman: 'Relic recovered from the Sunken Water Gate sanctum',
  relic_prism_still_waters: 'Relic recovered from the Whispering Aqueduct sanctum',
  [SOUTHERN_LEAD_ID]: 'Result of the Silent Reservoir restoration; opens the southern lead',
  [TRANSIT_ORDER_ID]: 'Result of the Sentinel Bypass; opens the Chapter 5 lead',
  [CLOSING_ORDER_ID]: 'The order that sealed the Sanctuary core',
  [CROSSING_RECORD]: 'The closing record of the Forest Basin campaign',
  [SURVEY_CHART_ID]: 'Carries the unresolved 315° survey bearing',
}

export type Tier = 'observed' | 'stated' | 'canon' | 'explanation' | 'hypothesis'

/** Provenance tiers, always written out (never colour alone). */
export const TIER_LABEL: Record<Tier, string> = {
  observed: 'Directly observed',
  stated: 'Stated by the source',
  canon: 'Campaign history · fictional canon',
  explanation: 'Supported explanation',
  hypothesis: 'Hypothesis · not established',
}

export interface Statement {
  tier: Tier
  /** Optional more specific heading, e.g. "Stated by the inscription". */
  label?: string
  /** Exact substring of the record's description or significance. */
  text: string
}

export interface OpenQuestion {
  /** Exact substring of the record's text. */
  text: string
  /** 'open': still unanswered by any record. 'as-recorded': open when this record was written. */
  status: 'open' | 'as-recorded'
}

export interface InspectionDetail {
  /** Observable features or inscription lines, split from recorded text without rewording. */
  items: string[]
  /** Context words that precede the text in the record, e.g. "Crossing day · Dusk". */
  context?: string
  /** A carved mark recorded for this feature (Sanctuary gallery only). */
  mark?: string
  /** Structured roster recorded in canon (Crossing Allocations only). */
  roster?: readonly { ward: string; people: number; seal: string }[]
  /** An approved in-game drawing exists for this record. */
  drawing?: 'survey-chart'
}

export interface Discovery {
  id: string
  cls: DiscoveryClass
  major: boolean
  majorReason?: string
  /** "Recorded at" for a field site; "Compiled from" when the location is an archive, not a find site. */
  placeLabel: 'Recorded at' | 'Compiled from'
  statements: Statement[]
  open: OpenQuestion[]
  /** What the record does not establish. Written as absence, never as a guessed value. */
  notRecorded: string
  inspection: InspectionDetail
}

const COMPILED_IDS: ReadonlySet<string> = new Set([
  'history_aqualith_founding',
  'history_sacred_water',
  'history_great_silence',
  'history_rivers_beneath',
])

const NOT_RECORDED: Record<DiscoveryClass, string> = {
  field: 'Survey measurements, dates of construction and use, and builders’ names are not recorded beyond what the entry states.',
  science: 'No measurement series or instrument log is recorded beyond what the entry states.',
  inscription: 'The original script, language, carving date and reading method are not recorded. The text is shown as rendered in the field notebook.',
  artefact: 'Dimensions, mass, material analysis, maker and date of making are not recorded.',
  account: 'The primary sources behind this account are not reproduced. Only its own wording is recorded.',
}

const BY_ID: ReadonlyMap<string, CodexEntry> = new Map(CODEX_ENTRIES.map((e) => [e.id, e]))

export function classOf(entry: CodexEntry): DiscoveryClass {
  if (SCIENCE_IDS.has(entry.id)) return 'science'
  if (entry.category === 'inscription') return 'inscription'
  if (entry.category === 'relic') return 'artefact'
  if (entry.category === 'history') return 'account'
  return 'field'
}

/** Split recorded text into sentences without rewording. A closing quotation mark stays with its sentence. */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?][”’"]?)\s+(?=[“"A-Z0-9])/u)
    .map((s) => s.trim())
    .filter(Boolean)
}

const GALLERY_IDS = Object.keys(galleryNotes) as GalleryRecord[]
const galleryIdOf = (codexId: string): GalleryRecord | undefined =>
  GALLERY_IDS.find((g) => galleryCodex(g) === codexId)

/** The relic memory belonging to a relic record. Matched by explicit relic name, because the
 *  second relic's codex title carries a longer name than its memory does. */
export function memoryForRelic(entry: Pick<CodexEntry, 'id' | 'category' | 'title'>): RelicMemory | undefined {
  if (entry.category !== 'relic') return undefined
  return RELIC_MEMORIES.find((m) => m.relicName === entry.title || entry.title.includes(`(${m.relicName})`))
}

/** The relic memory a cinematic presents, if any. */
export function memoryForCinematic(cinematicId: string): RelicMemory | undefined {
  return RELIC_MEMORIES.find((m) => m.cinematicId === cinematicId)
}

function generic(entry: CodexEntry, cls: DiscoveryClass): Statement[] {
  const first: Statement =
    cls === 'inscription'
      ? { tier: 'stated', label: 'Stated by the inscription', text: entry.description }
      : cls === 'account'
        ? { tier: 'stated', label: 'Stated by the account', text: entry.description }
        : { tier: 'observed', text: entry.description }
  return [first, { tier: 'canon', label: 'Recorded significance · fictional canon', text: entry.historicalSignificance }]
}

function statementsFor(entry: CodexEntry, cls: DiscoveryClass): { statements: Statement[]; open: OpenQuestion[] } {
  const gallery = galleryIdOf(entry.id)
  if (entry.id === CROSSING_RECORD) {
    return {
      statements: [
        { tier: 'observed', text: account.observed },
        { tier: 'stated', label: 'Recorded by the wardens', text: account.recorded },
        { tier: 'hypothesis', label: 'The explorer’s own inference', text: account.inferred },
      ],
      open: [{ text: 'I do not know where the people went from there.', status: 'open' }],
    }
  }
  if (gallery) {
    const note = galleryNotes[gallery]
    return {
      statements: [
        { tier: 'observed', text: note.detail },
        gallery === 'cap'
          ? { tier: 'canon', label: 'Campaign history · fictional canon', text: note.lesson }
          : { tier: 'explanation', label: 'Supported explanation · hydraulics', text: note.lesson },
      ],
      open: [],
    }
  }
  if (entry.id === SURVEY_CHART_ID) {
    return {
      statements: [
        { tier: 'observed', text: entry.description },
        { tier: 'explanation', label: 'Supported by the chart', text: 'The fixed north reference distinguishes the survey from the seasonal sight.' },
        { tier: 'hypothesis', label: 'Possibility recorded · not established', text: 'The northwest bearing may lead to another survey station.' },
      ],
      open: [{ text: 'Its destination remains unknown.', status: 'open' }],
    }
  }
  if (entry.id === 'history_great_silence') {
    return {
      statements: [{ tier: 'stated', label: 'Stated by the account', text: entry.description }],
      open: [{ text: entry.historicalSignificance, status: 'as-recorded' }],
    }
  }
  if (entry.id === 'history_rivers_beneath') {
    return {
      statements: generic(entry, cls),
      open: [{ text: 'why its keepers sealed the core remains unknown', status: 'as-recorded' }],
    }
  }
  return { statements: generic(entry, cls), open: [] }
}

function inspectionFor(entry: CodexEntry, statements: Statement[]): InspectionDetail {
  const gallery = galleryIdOf(entry.id)
  if (entry.id === ALLOCATIONS_ID) {
    return { items: [], context: 'Crossing day · Dawn', roster: WARD_ROSTER }
  }
  let text = statements[0]?.text ?? entry.description
  let context: string | undefined
  const quote = text.indexOf('“')
  if (quote > 0 && text.slice(0, quote).includes(' · ')) {
    context = text.slice(0, quote).replace(/\s*·\s*$/, '').trim()
    text = text.slice(quote)
  }
  const detail: InspectionDetail = { items: splitSentences(text), context }
  if (gallery && gallery in inspections) detail.mark = inspections[gallery as keyof typeof inspections].mark
  if (entry.id === SURVEY_CHART_ID) detail.drawing = 'survey-chart'
  return detail
}

/** Presentation for one record, or undefined for an unknown id. Never call this for a record the
 *  player has not recorded; use getRecordedDiscovery for a guarded lookup. */
export function describeDiscovery(id: string): Discovery | undefined {
  const entry = BY_ID.get(id)
  if (!entry) return undefined
  const cls = classOf(entry)
  const { statements, open } = statementsFor(entry, cls)
  return {
    id,
    cls,
    major: id in MAJOR_REASON,
    majorReason: MAJOR_REASON[id],
    placeLabel: COMPILED_IDS.has(id) ? 'Compiled from' : 'Recorded at',
    statements,
    open,
    notRecorded: NOT_RECORDED[cls],
    inspection: inspectionFor(entry, statements),
  }
}

/** Guarded lookup: only records the player has actually recorded. */
export function getRecordedDiscovery(id: string, story: StoryProgressState): Discovery | undefined {
  return story.unlockedCodexIds.includes(id) ? describeDiscovery(id) : undefined
}

/** Ids recorded in `next` that were not in `previous`, in recording order. Unknown ids are dropped. */
export function newlyRecorded(previous: readonly string[], next: readonly string[]): string[] {
  const had = new Set(previous)
  return next.filter((id) => !had.has(id) && BY_ID.has(id))
}

export interface NoticeGroup {
  /** The record the notice names and inspects: the first major record, else the first recorded. */
  primary: string
  ids: string[]
  major: boolean
}

export function noticeFor(ids: readonly string[]): NoticeGroup | undefined {
  if (ids.length === 0) return undefined
  const primary = ids.find((id) => id in MAJOR_REASON) ?? ids[0]
  return { primary, ids: [...ids], major: primary in MAJOR_REASON }
}

/** The most recently recorded entries, newest first, derived from the recording order already
 *  held in StoryProgressState.unlockedCodexIds. */
export function latestRecorded(story: StoryProgressState, count: number): string[] {
  const out: string[] = []
  for (let i = story.unlockedCodexIds.length - 1; i >= 0 && out.length < count; i--) {
    const id = story.unlockedCodexIds[i]
    if (BY_ID.has(id) && !out.includes(id)) out.push(id)
  }
  return out
}
