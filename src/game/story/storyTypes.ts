export type ChapterId =
  | 'prologue'
  | 'chapter_1'
  | 'chapter_2'
  | 'chapter_3'
  | 'chapter_4'
  | 'chapter_5'
  | 'final_chapter'

export type ChapterState =
  | 'locked'
  | 'available'
  | 'started'
  | 'in_progress'
  | 'completed'

export type StoryEventId =
  | 'intro_cinematic_completed'
  | 'first_crystal_activation'
  | 'ancient_site_discovered'
  | 'archaeological_inscription_read'
  | 'temple_entered'
  | 'hydraulic_mechanism_activated'
  | 'water_puzzle_solved'
  | 'gate_opened'
  | 'relic_collected'
  | 'returned_to_forest'
  | 'aqueduct_entered'
  | 'aqueduct_west_restored'
  | 'aqueduct_east_restored'
  | 'aqueduct_master_restored'
  | 'aqueduct_relic_collected'
  | 'aqueduct_returned_to_forest'
  | 'reservoir_entered'
  | 'reservoir_restored'
  | 'threshold_entered'
  | 'sentinel_bypass_restored'
  | 'last_sanctuary_entered'
  | 'sealed_core_restored'

export type CodexCategory = 'discovery' | 'inscription' | 'relic' | 'history'

export type CinematicId =
  | 'opening_prologue'
  | 'temple_entrance'
  | 'temple_restoration'
  | 'sanctum_relic_memory'
  | 'forest_return_epilogue'
  | 'aqueduct_entrance'
  | 'aqueduct_branch_restored'
  | 'aqueduct_master_restoration'
  | 'aqueduct_relic_memory'
  | 'aqueduct_return_epilogue'
  | 'viewpoint_drowned_overlook'
  | 'viewpoint_waterfall_cave'
  | 'viewpoint_flooded_settlement'
  | 'viewpoint_drowned_panorama'
  | 'viewpoint_shadow_thicket_entrance'
  | 'viewpoint_giant_root_tunnel'
  | 'viewpoint_whispering_ravine'
  | 'viewpoint_aqueduct_overlook'
  | 'viewpoint_hidden_forest_cave'
  | 'viewpoint_gateway_ancients'
  | 'viewpoint_forgotten_streets'
  | 'viewpoint_guardians_hall'
  | 'viewpoint_temple_currents'
  | 'viewpoint_silent_reservoir'
  | 'viewpoint_lost_city_overlook'
  | 'viewpoint_ascending_wilds'
  | 'viewpoint_bridge_of_winds'
  | 'viewpoint_skyfall_cascade'
  | 'viewpoint_hollow_peak'
  | 'viewpoint_celestial_observatory'
  | 'viewpoint_crown_of_cloudspire'
  | 'viewpoint_forbidden_threshold'
  | 'viewpoint_eternal_grove'
  | 'viewpoint_hollow_labyrinth'
  | 'viewpoint_blackwater_basin'
  | 'viewpoint_monolith_echoes'
  | 'viewpoint_forgotten_catacombs'
  | 'viewpoint_last_sanctuary'

export interface StoryChapter {
  id: ChapterId
  numberLabel: string
  title: string
  subtitle: string
  summary: string
  state: ChapterState
  implementedInPhase5: boolean
}

export interface CodexEntry {
  id: string
  category: CodexCategory
  title: string
  location: string
  description: string
  historicalSignificance: string
  symbol?: string
  chapterId: ChapterId
  unlockedByDefault?: boolean
}

export interface RelicMemory {
  id: string
  relicName: string
  title: string
  chapterId: ChapterId
  symbol: string
  fragments: string[]
  clue: string
  cinematicId: CinematicId
}

export interface ContextualDialogue {
  id: string
  triggerKey: string
  speaker: string
  line: string
  durationMs: number
}

export interface StoryProgressState {
  currentChapterId: ChapterId
  chapters: Record<ChapterId, ChapterState>
  triggeredEvents: StoryEventId[]
  discoveredInscriptions: string[]
  unlockedCodexIds: string[]
  viewedCinematics: CinematicId[]
  unlockedMemories: string[]
  openingCinematicCompleted: boolean
}
