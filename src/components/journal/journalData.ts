/**
 * Explorer Journal — read-only presentation layer.
 *
 * Everything here is DERIVED from existing game data (CODEX_ENTRIES, RELIC_MEMORIES,
 * STORY_CHAPTERS, the quest list and StoryProgressState). Nothing is persisted, no storage
 * key is read or written, and no identifier is created that the game would need to remember.
 * Locked content is never returned: callers only ever receive records the player has unlocked,
 * plus bare counts.
 */
import type { Quest } from '../../game/quests/questTypes'
import { CODEX_ENTRIES, RELIC_MEMORIES, STORY_CHAPTERS } from '../../game/story/storyData'
import type {
  ChapterId,
  CodexCategory,
  CodexEntry,
  RelicMemory,
  StoryProgressState,
} from '../../game/story/storyTypes'
import { ALLOCATIONS_ID, RETURN_ID } from '../../game/sanctuary/sanctuaryProgress'
import { SURVEY_CHART_ID } from '../../game/observatory/silentMeridian'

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

const CATALOGUE_PREFIX: Record<CodexCategory, string> = {
  discovery: 'OBS',
  inscription: 'INS',
  relic: 'ART',
  history: 'HIS',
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
  /** Presentation-only catalogue number, e.g. "HA-INS-003". Derived from data order. */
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

/** Catalogue ordinals come from position within the FULL category list, so unlocking an entry
 *  never renumbers another. Gaps in the sequence are normal in a field catalogue. */
const ORDINALS: Map<string, number> = (() => {
  const counters: Record<string, number> = {}
  const map = new Map<string, number>()
  for (const e of CODEX_ENTRIES) {
    counters[e.category] = (counters[e.category] ?? 0) + 1
    map.set(e.id, counters[e.category])
  }
  return map
})()

function toRecord(entry: CodexEntry, story: StoryProgressState): JournalRecord {
  const memory =
    entry.category === 'relic' ? RELIC_MEMORIES.find((m) => m.relicName === entry.title) : undefined
  return {
    id: entry.id,
    category: entry.category,
    kind: KIND_BY_CATEGORY[entry.category],
    catalogueId: `HA-${CATALOGUE_PREFIX[entry.category]}-${String(ORDINALS.get(entry.id) ?? 0).padStart(3, '0')}`,
    title: entry.title,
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
}
const CANON_LINKS: CanonLink[] = [
  // "The matched seals confirm that all three groups listed in the departure allocations
  //  reached the high crossing."  (Seli's Crossing Return → Crossing Allocations)
  { a: ALLOCATIONS_ID, b: RETURN_ID, statedIn: RETURN_ID },
]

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
    const src = CODEX_ENTRIES.find((e) => e.id === link.statedIn)
    if (!a || !b || !src) continue
    out.push({
      key: `${link.a}__${link.b}`,
      from: b,
      to: a,
      basis: src.historicalSignificance,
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
    const src = CODEX_ENTRIES.find((e) => e.id === l.statedIn)
    links.push({
      targetId: other.id,
      targetTitle: other.title,
      kind: 'canon',
      basis: src?.historicalSignificance,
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
