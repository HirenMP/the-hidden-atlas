/**
 * Presentation records for the global atlas. A continent has NO expeditions unless one is listed in
 * `expeditions`. Nothing here is persisted, and nothing here implies unimplemented content.
 * Master plan §3.2: Global Adventure Map → Continent → Region → Location → Mission → Discovery.
 */
export interface ContinentRecord {
  id: string
  name: string
  /** Natural survey tint; the name is always written out, colour is never the only cue. */
  tint: string
  /** Expedition ids charted on this continent. Empty for every continent today. */
  expeditions: readonly string[]
}

export const CONTINENTS: readonly ContinentRecord[] = [
  { id: 'africa', name: 'Africa', tint: '#a8996b', expeditions: [] },
  { id: 'antarctica', name: 'Antarctica', tint: '#d6dcdd', expeditions: [] },
  { id: 'asia', name: 'Asia', tint: '#98986a', expeditions: [] },
  { id: 'europe', name: 'Europe', tint: '#869470', expeditions: [] },
  { id: 'north-america', name: 'North America', tint: '#7d9066', expeditions: [] },
  { id: 'oceania', name: 'Australia / Oceania', tint: '#b09b6c', expeditions: [] },
  { id: 'south-america', name: 'South America', tint: '#6e8e60', expeditions: [] },
]

/**
 * The only expedition on file. It is fiction and is deliberately NOT attached to a continent:
 * no latitude, longitude or country has been approved for it.
 */
export const FOREST_BASIN_RECORD = {
  id: 'survey-01',
  title: 'Survey 01 — The Forest Basin',
  location: 'Fictional · geographic placement unconfirmed',
} as const
