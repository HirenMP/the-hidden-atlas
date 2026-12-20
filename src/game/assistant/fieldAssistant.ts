/**
 * Field notes assistant (premium programme, Phase 12). OFFLINE and DETERMINISTIC.
 *
 * This is not a language model and must never be presented as one. Every answer is assembled by
 * fixed rules from data the player can already see: their recorded Journal entries, their active
 * mission's objective, and the lines of inquiry their records have opened. The same question and
 * the same game state always give the same answer.
 *
 * Guarantees (checked by test-field-assistant.mjs):
 *  - Read-only: nothing here writes storage, mutates the context, or awards anything.
 *  - Spoiler-safe: only recorded records are named or cited; a locked record's title, text or
 *    catalogue number never appears. A line of inquiry is shown only once its required records are
 *    recorded, and never with its supported reading or its conclusion.
 *  - No solving: the assistant names records to reread; it never chooses a reading, never answers a
 *    puzzle and never states a conclusion the player has not verified.
 *  - Private: the question is matched locally and is not stored or sent anywhere.
 *
 * Provider-independent: the panel talks to an AssistantProvider. Only the offline provider below
 * ships. AI_ASSISTANCE_ARCHITECTURE.md describes the conditions any future model-backed provider
 * would have to meet; none exists in this build.
 */
import { getRecordedRecords, type JournalRecord } from '../../components/journal/journalData.ts'
import { describeDiscovery, latestRecorded } from '../discovery/discovery.ts'
import { availableDeductions, type InvestigationState } from '../investigation/investigation.ts'
import { getActiveQuest } from '../quests/questManager.ts'
import type { Quest } from '../quests/questTypes'
import type { StoryProgressState } from '../story/storyTypes'

export type AssistantIntent = 'next' | 'recent' | 'inquiries' | 'nudge' | 'record' | 'about'

/** Everything the assistant may read. Callers pass the live state; it is never modified. */
export interface AssistantContext {
  readonly story: StoryProgressState
  readonly quests: readonly Quest[]
  readonly activeQuestId: string | null
  readonly investigation: Pick<InvestigationState, 'deductions'>
}

export interface AssistantCitation {
  id: string
  catalogueId: string
  title: string
}

export interface AssistantAnswer {
  intent: AssistantIntent
  /** Plain sentences. Never markup. */
  paragraphs: string[]
  /** Recorded Journal entries the answer draws on, each one inspectable. */
  citations: AssistantCitation[]
  /** Questions worth asking next, as intents the panel can offer as buttons. */
  followUps: AssistantIntent[]
  /** Always 'offline-rules' in this build. */
  source: 'offline-rules'
}

export interface AssistantProvider {
  readonly id: string
  /** 'offline-rules': deterministic, on-device. 'language-model' is reserved; no such provider ships. */
  readonly mode: 'offline-rules' | 'language-model'
  /** Shown in the panel, so the player always knows what is answering. */
  readonly label: string
  readonly disclosure: string
  ask(question: string, context: AssistantContext): AssistantAnswer
}

/** The fixed questions the panel offers as buttons. */
export const SUGGESTED: ReadonlyArray<{ intent: Exclude<AssistantIntent, 'record'>; question: string }> = [
  { intent: 'next', question: 'What is my current objective?' },
  { intent: 'recent', question: 'What have I recorded lately?' },
  { intent: 'inquiries', question: 'Which questions are still open?' },
  { intent: 'nudge', question: 'Which records should I reread?' },
  { intent: 'about', question: 'How do these field notes work?' },
]

const CATALOGUE_PATTERN = /\bHA-[A-Z]{3}-\d{3}\b/i
const MAX_LIST = 4

function cite(r: JournalRecord): AssistantCitation {
  return { id: r.id, catalogueId: r.catalogueId, title: r.title }
}

function normalise(text: string): string {
  return text.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim()
}

function firstSentence(text: string): string {
  const match = text.match(/^.*?[.!?](?=\s|$)/)
  return (match ? match[0] : text).trim()
}

function answer(intent: AssistantIntent, paragraphs: string[], citations: AssistantCitation[] = [],
  followUps: AssistantIntent[] = []): AssistantAnswer {
  return { intent, paragraphs, citations, followUps, source: 'offline-rules' }
}

/** Lines of inquiry the player's records have opened and that they have not yet verified. */
function openInquiries(ctx: AssistantContext) {
  const verified = new Set<string>(ctx.investigation.deductions)
  return availableDeductions(ctx.story.unlockedCodexIds).filter((d) => !verified.has(d.id))
}

function answerNext(ctx: AssistantContext): AssistantAnswer {
  const quest = getActiveQuest([...ctx.quests], ctx.activeQuestId)
  if (!quest || quest.state === 'completed') {
    return answer('next', [
      'No mission is active in your notebook.',
      'Set one in the Missions section of the Journal, or close the Journal and open the Map [M] to choose a recorded site.',
    ], [], ['recent', 'inquiries'])
  }
  const step = quest.objectives.find((o) => !o.isCompleted)
  const lines = [`Active mission: ${quest.title} (${quest.regionName}).`]
  lines.push(step ? `Next step in your notebook: ${step.description.replace(/[.!?]?$/, '.')}` : 'Every step of this mission is marked done in your notebook.')
  lines.push('The compass in the field shows the bearing to the nearest recorded site from its mapped position.')
  return answer('next', lines, [], ['nudge', 'recent'])
}

function answerRecent(ctx: AssistantContext, records: ReadonlyMap<string, JournalRecord>): AssistantAnswer {
  const ids = latestRecorded(ctx.story, MAX_LIST).filter((id) => records.has(id))
  if (ids.length === 0) {
    return answer('recent', ['Nothing is recorded in the Journal yet. Records appear here as you make them in the field.'], [], ['next'])
  }
  const cites = ids.map((id) => cite(records.get(id)!))
  return answer('recent', [
    `Your ${ids.length === 1 ? 'latest entry is' : `latest ${ids.length} entries are`} listed below, newest first.`,
    'Open any of them to read it in full.',
  ], cites, ['inquiries', 'nudge'])
}

function answerInquiries(ctx: AssistantContext): AssistantAnswer {
  const open = openInquiries(ctx)
  if (open.length === 0) {
    return answer('inquiries', [
      ctx.investigation.deductions.length > 0
        ? 'Every line of inquiry your records have opened is verified in your Evidence section.'
        : 'Your records have not opened a line of inquiry yet.',
    ], [], ['recent'])
  }
  const lines = [`${open.length} ${open.length === 1 ? 'line of inquiry is' : 'lines of inquiry are'} open in Evidence → Lines of inquiry:`]
  for (const d of open.slice(0, MAX_LIST)) lines.push(`• ${d.question}`)
  if (open.length > MAX_LIST) lines.push(`…and ${open.length - MAX_LIST} more in the Journal.`)
  lines.push('The notes will not choose a reading for you. Test one against the records you cite.')
  return answer('inquiries', lines, [], ['nudge'])
}

function answerNudge(ctx: AssistantContext, records: ReadonlyMap<string, JournalRecord>): AssistantAnswer {
  const open = openInquiries(ctx)
  if (open.length === 0) return answerNext(ctx)
  const first = open[0]
  const cites = first.requires.filter((id) => records.has(id)).map((id) => cite(records.get(id)!))
  return answer('nudge', [
    `For “${first.question}”, reread the records below before you choose a reading.`,
    'A reading is verified only when you cite the records that state it.',
  ], cites, ['inquiries'])
}

function answerAbout(provider: AssistantProvider): AssistantAnswer {
  return answer('about', [
    provider.disclosure,
    'Ask about your objective, your latest entries, the questions still open, or a recorded entry by its title or the HA- catalogue number on its Journal line.',
    'It never solves a puzzle, never chooses a reading for you, and never shows a record you have not made.',
  ], [], ['next', 'recent'])
}

function answerRecord(r: JournalRecord): AssistantAnswer {
  const lines = [`${r.catalogueId} · ${r.title}. Recorded at ${r.location}.`, firstSentence(r.description)]
  const d = describeDiscovery(r.id)
  const open = d?.open.find((q) => q.status === 'open')
  if (open) lines.push(`Still open in this record: ${open.text}`)
  if (d) lines.push(d.notRecorded)
  return answer('record', lines, [cite(r)], ['inquiries'])
}

function findRecord(question: string, recorded: readonly JournalRecord[]): JournalRecord | undefined {
  const cat = question.match(CATALOGUE_PATTERN)?.[0].toUpperCase()
  if (cat) return recorded.find((r) => r.catalogueId === cat)
  const q = normalise(question)
  if (q.length < 4) return undefined
  // Longest recorded title contained in the question wins, so "the last closing order" beats "closing".
  return [...recorded]
    .filter((r) => normalise(r.title).length >= 4 && q.includes(normalise(r.title)))
    .sort((a, b) => b.title.length - a.title.length)[0]
}

const KEYWORDS: ReadonlyArray<[AssistantIntent, RegExp]> = [
  ['about', /\b(how do (you|these)|who are you|what are you|are you (an? )?(ai|bot|robot|human)|about)\b/],
  ['nudge', /\b(stuck|nudge|hint|reread|re-read|which records?)\b/],
  ['inquiries', /\b(unresolved|inquir\w*|questions?|deduc\w*|myster\w*|open (lines?|questions?|leads?))\b/],
  ['recent', /\b(recent\w*|latest|lately|recorded|what (did|have) i (found|find|recorded|record))\b/],
  ['next', /\b(next|objective|where|goal|mission|what now|do now|go)\b/],
]

function classify(question: string): AssistantIntent | undefined {
  const exact = SUGGESTED.find((s) => s.question === question)
  if (exact) return exact.intent
  const q = normalise(question)
  return KEYWORDS.find(([, re]) => re.test(q))?.[0]
}

export function createOfflineProvider(): AssistantProvider {
  const provider: AssistantProvider = {
    id: 'offline-field-notes',
    mode: 'offline-rules',
    label: 'Offline field notes',
    disclosure: 'These are offline field notes: answers are put together by fixed rules from your own Journal, on this device. No AI model and no network are involved, and your save never leaves the browser.',
    ask(question, ctx) {
      const recordedList = getRecordedRecords(ctx.story)
      const records = new Map(recordedList.map((r) => [r.id, r]))
      const trimmed = question.trim().slice(0, 200)
      const byRecord = findRecord(trimmed, recordedList)
      if (byRecord) return answerRecord(byRecord)
      switch (classify(trimmed)) {
        case 'next': return answerNext(ctx)
        case 'recent': return answerRecent(ctx, records)
        case 'inquiries': return answerInquiries(ctx)
        case 'nudge': return answerNudge(ctx, records)
        case 'about': return answerAbout(provider)
        default:
          if (CATALOGUE_PATTERN.test(trimmed)) {
            return answer('record', ['No entry in your Journal has that catalogue number. Records you have not made are not shown.'], [], ['recent'])
          }
          return answer('about', [
            'The field notes did not match that question to anything in your Journal.',
            'Try one of the questions below, or name a recorded entry by its title or catalogue number.',
          ], [], ['next', 'recent', 'inquiries'])
      }
    },
  }
  return provider
}

export function questionFor(intent: AssistantIntent): string | undefined {
  return SUGGESTED.find((s) => s.intent === intent)?.question
}
