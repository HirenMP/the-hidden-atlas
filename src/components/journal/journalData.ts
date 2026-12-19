/**
 * Explorer Journal — read-only presentation layer.
 *
 * Everything here is DERIVED from existing game data (CODEX_ENTRIES, RELIC_MEMORIES,
 * STORY_CHAPTERS, the quest list and StoryProgressState). Nothing is persisted and no storage
 * key is read or written here. (The player's own investigation notes live separately in
 * src/game/investigation and are never mixed into these canon relationships.)
 * Locked content is never returned: callers only ever receive records the player has unlocked,
 * plus bare counts.
 */
import { catalogue } from './catalogue.ts'
import type { Quest } from '../../game/quests/questTypes'
import { CODEX_ENTRIES, RELIC_MEMORIES, STORY_CHAPTERS } from '../../game/story/storyData.ts'
import type {
  ChapterId,
  CodexCategory,
  CodexEntry,
  RelicMemory,
  StoryProgressState,
} from '../../game/story/storyTypes'
import { ALLOCATIONS_ID, CLOSING_ORDER_ID, FLOOD_MARKS_ID, RETURN_ID } from '../../game/sanctuary/sanctuaryProgress.ts'
import { galleryCodex } from '../../game/sanctuary/convergence.ts'
import { SURVEY_CHART_ID } from '../../game/observatory/silentMeridian.ts'
import { memoryForRelic } from '../../game/discovery/discovery.ts'

/** Evidence class, as defined by master plan §4.4. Only classes the data supports are produced. */
export type EvidenceKind = 'observation' | 'claim' | 'artefact' | 'account'

export const KIND_BY_CATEGORY: Record<CodexCategory, EvidenceKind> = {
  discovery: 'observation',
  inscription: 'claim',
  relic: 'artefact',
  history: 'account',
}

export const KIND_LABEL: Record<EvidenceKind, string> = {
  observation: 'Field observation',
  claim: 'Inscription · source claim',
  artefact: 'Artefact record',
  account: 'Historical account',
}

export interface RecordLink {
  /** Id of the record at the other end (a codex id, or a relic-memory id). */
  targetId: string
  targetTitle: string
  kind: 'canon' | 'relic-memory' | 'same-site'
  /** The sentence in existing game text that establishes the link; undefined for same-site. */
  basis?: string
}

export interface JournalRecord {
  id: string
  category: CodexCategory
  kind: EvidenceKind
  /** Presentation-only catalogue number, e.g. "HA-INS-003". Independent of data order. */
  catalogueId: string
  title: string
  location: string
  site: string
  chapterId: ChapterId
  chapterLabel: string
  description: string
  significance: string
  symbol?: string
  memory?: RelicMemory
  memoryUnlocked: boolean
}

export interface CategoryCount {
  category: CodexCategory
  recorded: number
  total: number
}

const CHAPTER_LABEL: Record<string, string> = Object.fromEntries(
  STORY_CHAPTERS.map((c) => [c.id, c.numberLabel]),
)

const SITE_SPLIT = ' · '

function siteOf(location: string): string {
  return location.split(SITE_SPLIT)[0].trim()
}

function toRecord(entry: CodexEntry, story: StoryProgressState): JournalRecord {
  // Explicit relic → memory match: the Prism's codex title carries a longer name than its memory.
  const memory = memoryForRelic(entry)
  return {
    id: entry.id,
    category: entry.category,
    kind: KIND_BY_CATEGORY[entry.category],
    catalogueId: catalogue[entry.id] ?? entry.id,
    title: entry.id === 'history_great_silence' && story.chapters.final_chapter === 'completed'
      ? 'The Great Silence · Earlier fragment' : entry.title,
    location: entry.location,
    site: siteOf(entry.location),
    chapterId: entry.chapterId,
    chapterLabel: CHAPTER_LABEL[entry.chapterId] ?? entry.chapterId,
    description: entry.description,
    significance: entry.historicalSignificance,
    symbol: entry.symbol,
    memory,
    memoryUnlocked: Boolean(memory && story.unlockedMemories.includes(memory.id)),
  }
}

/** The survey chart is hidden entirely until recorded (existing behaviour), so it never counts
 *  toward totals either. */
function isVisibleEntry(entry: CodexEntry, story: StoryProgressState): boolean {
  if (entry.id !== SURVEY_CHART_ID) return true
  return story.unlockedCodexIds.includes(entry.id)
}

/** Unlocked records only. */
export function getRecordedRecords(story: StoryProgressState): JournalRecord[] {
  return CODEX_ENTRIES.filter(
    (e) => story.unlockedCodexIds.includes(e.id) && isVisibleEntry(e, story),
  ).map((e) => toRecord(e, story))
}

export function getCategoryCounts(story: StoryProgressState): CategoryCount[] {
  return (['discovery', 'inscription', 'relic', 'history'] as CodexCategory[]).map((category) => {
    const entries = CODEX_ENTRIES.filter((e) => e.category === category && isVisibleEntry(e, story))
    return {
      category,
      total: entries.length,
      recorded: entries.filter((e) => story.unlockedCodexIds.includes(e.id)).length,
    }
  })
}

/**
 * Explicit relationships that existing game data already states. Each carries the sentence that
 * establishes it. Add to this list ONLY when canon text states the link; never infer.
 */
interface CanonLink {
  a: string
  b: string
  /** Entry whose own text states the relationship. */
  statedIn: string
  /** Exact sentence from statedIn's text, when its significance alone is not the statement. */
  basis?: string
}
const CAP_ID = galleryCodex('cap')
export const CANON_LINKS: readonly CanonLink[] = [
  // "The matched seals confirm that all three groups listed in the departure allocations
  //  reached the high crossing."  (Seli's Crossing Return → Crossing Allocations)
  { a: ALLOCATIONS_ID, b: RETURN_ID, statedIn: RETURN_ID },
  // "The surviving measurements help explain Nera’s decision to leave the fractured return capped."
  { a: FLOOD_MARKS_ID, b: CLOSING_ORDER_ID, statedIn: FLOOD_MARKS_ID },
  { a: CAP_ID, b: CLOSING_ORDER_ID, statedIn: CAP_ID,
    basis: 'Two bronze bands bridge it, stamped with the seal on Nera’s closing order.' },
  { a: CAP_ID, b: RETURN_ID, statedIn: CAP_ID,
    basis: 'Seli counted all three ward seals at the high crossing.' },
]

/** The sentence that establishes a canon link: an explicit basis, else the stating record's significance. */
function linkBasis(link: CanonLink, src: JournalRecord): string {
  return link.basis ?? src.significance
}

export interface ConfirmedRelationship {
  key: string
  from: JournalRecord
  to: JournalRecord
  basis: string
  basisSource: string
  type: 'canon' | 'relic-memory'
}

/** Links whose BOTH ends the player has recorded. */
export function getConfirmedRelationships(
  records: JournalRecord[],
  story: StoryProgressState,
): ConfirmedRelationship[] {
  const byId = new Map(records.map((r) => [r.id, r]))
  const out: ConfirmedRelationship[] = []
  for (const link of CANON_LINKS) {
    const a = byId.get(link.a)
    const b = byId.get(link.b)
    const src = byId.get(link.statedIn)
    if (!a || !b || !src) continue
    out.push({
      key: `${link.a}__${link.b}`,
      from: b,
      to: a,
      basis: linkBasis(link, src),
      basisSource: src.title,
      type: 'canon',
    })
  }
  for (const r of records) {
    if (r.memory && story.unlockedMemories.includes(r.memory.id)) {
      out.push({
        key: `${r.id}__${r.memory.id}`,
        from: r,
        to: r,
        basis: r.memory.clue,
        basisSource: `Relic memory: ${r.memory.title}`,
        type: 'relic-memory',
      })
    }
  }
  return out
}

export function getRelatedLinks(record: JournalRecord, all: JournalRecord[]): RecordLink[] {
  const links: RecordLink[] = []
  const byId = new Map(all.map((r) => [r.id, r]))
  for (const l of CANON_LINKS) {
    const other = l.a === record.id ? byId.get(l.b) : l.b === record.id ? byId.get(l.a) : undefined
    if (!other) continue
    const src = byId.get(l.statedIn)
    if (!src) continue
    links.push({
      targetId: other.id,
      targetTitle: other.title,
      kind: 'canon',
      basis: linkBasis(l, src),
    })
  }
  for (const other of all) {
    if (other.id === record.id) continue
    if (other.site === record.site && !links.some((x) => x.targetId === other.id)) {
      links.push({ targetId: other.id, targetTitle: other.title, kind: 'same-site' })
    }
  }
  return links
}

export interface SiteSummary {
  site: string
  count: number
}

/** Places the player has actually recorded something, derived from unlocked entries only. */
export function getRecordedSites(records: JournalRecord[]): SiteSummary[] {
  const counts = new Map<string, number>()
  for (const r of records) counts.set(r.site, (counts.get(r.site) ?? 0) + 1)
  return [...counts.entries()]
    .map(([site, count]) => ({ site, count }))
    .sort((a, b) => a.site.localeCompare(b.site))
}

/** Missions the player can see. Locked missions are never exposed (title, lore or rewards). */
export function getVisibleQuests(quests: Quest[]): Quest[] {
  return quests.filter((q) => q.state !== 'locked')
}

/** Open objectives of visible, unfinished missions — the genuine "unresolved questions". */
export function getOpenObjectives(quests: Quest[]): { quest: Quest; open: Quest['objectives'] }[] {
  return getVisibleQuests(quests)
    .filter((q) => q.state !== 'completed')
    .map((quest) => ({ quest, open: quest.objectives.filter((o) => !o.isCompleted) }))
    .filter((x) => x.open.length > 0)
}

/** Relic-memory clues the player has unlocked. */
export function getKnownClues(story: StoryProgressState): { id: string; title: string; clue: string }[] {
  return RELIC_MEMORIES.filter((m) => story.unlockedMemories.includes(m.id)).map((m) => ({
    id: m.id,
    title: m.title,
    clue: m.clue,
  }))
}

export function matchesQuery(query: string, ...fields: (string | undefined)[]): boolean {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return fields.some((f) => f?.toLowerCase().includes(q))
}

export function chaptersWithRecords(records: JournalRecord[]): { id: ChapterId; label: string }[] {
  const seen = new Set(records.map((r) => r.chapterId))
  return STORY_CHAPTERS.filter((c) => seen.has(c.id)).map((c) => ({
    id: c.id,
    label: `${c.numberLabel} — ${c.title}`,
  }))
}
