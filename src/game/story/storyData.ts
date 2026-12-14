import { account, CROSSING_RECORD } from '../ending/ending.ts'
import { galleryCodex, galleryNotes, type GalleryRecord } from '../sanctuary/convergence.ts'
import { ALLOCATIONS_ID, CLOSING_ORDER_ID, FLOOD_MARKS_ID, NERA_ORDER, RETURN_ID, SELI_RETURN, WARD_ROSTER } from '../sanctuary/sanctuaryProgress.ts'
import { SURVEY_CHART_ID, SURVEY_CHART_LOCATION, SURVEY_CHART_TITLE } from '../observatory/silentMeridian.ts'
import {
  CHAPTER5_LEAD, EMERGENCY_SPILL_ID, ROOT_FEED_ID, SOUTHERN_LEAD, SOUTHERN_LEAD_ID, TRANSIT_ORDER_ID,
} from '../threshold/thresholdProgress.ts'
import type {
  ChapterId,
  ChapterState,
  CodexEntry,
  ContextualDialogue,
  RelicMemory,
  StoryChapter,
} from './storyTypes.ts'

export const GAME_TITLE = 'THE HIDDEN ATLAS'
export const GAME_TAGLINE = 'Every river remembers.'

export const STORY_CHAPTERS: Omit<StoryChapter, 'state'>[] = [
  {
    id: 'prologue',
    numberLabel: 'Prologue',
    title: 'Into the Unknown',
    subtitle: 'The Aquifer Crystal Awakens',
    summary:
      'Guided by a resonant crystal fragment and fragmented expedition notes, you enter the Verdant Woods where an ancient civilization once tamed the valley waters.',
    implementedInPhase5: true,
  },
  {
    id: 'chapter_1',
    numberLabel: 'Chapter 1',
    title: 'The Awakening of the Sluice',
    subtitle: 'The Sunken Water Gate',
    summary:
      'Beneath overgrown megalithic arches lies a dormant subterranean sluice. Restoring its conduits awakens the first node of the Aqualith water network.',
    implementedInPhase5: true,
  },
  {
    id: 'chapter_2',
    numberLabel: 'Chapter 2',
    title: 'Whispers Across the Chasm',
    subtitle: 'The Whispering Aqueduct',
    summary:
      'Following the Verdant Sluice Talisman, you descend into the subterranean distribution halls beneath the Whispering Aqueduct to restore its twin hydraulic branches.',
    implementedInPhase5: true,
  },
  {
    id: 'chapter_3',
    numberLabel: 'Chapter 3',
    title: 'Heart of the Primeval Cistern',
    subtitle: 'The Silent Reservoir',
    summary:
      'Deep beneath the Forgotten Ruins rests the central pressure vault that once balanced every tributary in the basin.',
    implementedInPhase5: false,
  },
  {
    id: 'chapter_4',
    numberLabel: 'Chapter 4',
    title: 'Beyond the Forbidden Forest',
    subtitle: 'Uncharted Tributaries',
    summary:
      'Records hint at outer sentinel gates beyond the ridge where the Aqualiths diverted the mountain meltwater.',
    implementedInPhase5: false,
  },
  {
    id: 'chapter_5',
    numberLabel: 'Chapter 5',
    title: 'The Last Sanctuary',
    subtitle: 'The Sealed Core',
    summary:
      'Ancient warnings speak of a sealed sanctuary built during the final days before the Great Silence.',
    implementedInPhase5: false,
  },
  {
    id: 'final_chapter',
    numberLabel: 'Final Chapter',
    title: 'The Return of the Tide',
    subtitle: 'Convergence of the Basin',
    summary:
      'Compare the three safe outlets in the Convergence Gallery. Follow Nera’s order and keep the damaged central return sealed.',
    implementedInPhase5: false,
  },
]

export const INITIAL_CHAPTER_STATES: Record<ChapterId, ChapterState> = {
  prologue: 'available',
  chapter_1: 'available',
  chapter_2: 'locked',
  chapter_3: 'locked',
  chapter_4: 'locked',
  chapter_5: 'locked',
  final_chapter: 'locked',
}

export const CODEX_ENTRIES: CodexEntry[] = [
  {
    id: ALLOCATIONS_ID, category: 'inscription', title: 'Crossing Allocations',
    location: 'Forgotten Catacombs · Archive Annex', chapterId: 'chapter_5',
    description: 'Crossing day · Dawn · ' + WARD_ROSTER.map(({ ward, people, seal }) => `${ward} · ${people} people · ${seal} seal`).join(' · '),
    historicalSignificance: 'Seli logged the three groups assigned to the high crossing before the lower conduits were isolated.',
  },
  {
    id: RETURN_ID, category: 'inscription', title: 'Seli’s Crossing Return',
    location: 'The Last Sanctuary · Record Gallery', chapterId: 'chapter_5',
    description: `Crossing day · Dusk · ${SELI_RETURN}`,
    historicalSignificance: 'The matched seals confirm that all three groups listed in the departure allocations reached the high crossing.',
  },
  {
    id: CLOSING_ORDER_ID, category: 'inscription', title: 'The Last Closing Order',
    location: 'The Last Sanctuary · Sealed Core', chapterId: 'chapter_5',
    description: NERA_ORDER,
    historicalSignificance: 'Nera and the wardens deliberately isolated the damaged return after the crossing. The dry maintenance exit remained open. Safe outlets serve the root beds, spillway and lower channel.',
  },
  {
    id: FLOOD_MARKS_ID, category: 'history', title: 'Reading the Flood Marks',
    location: 'The Last Sanctuary · Record Gallery', chapterId: 'chapter_5',
    description: 'The keepers paired wet rings on the wall with incised height lines. A broken ring across shifted masonry showed that the channels no longer agreed.',
    historicalSignificance: 'The surviving measurements help explain Nera’s decision to leave the fractured return capped.',
  },
  {
    id: SOUTHERN_LEAD_ID,
    category: 'discovery',
    title: 'The Southern Overflow',
    location: 'Silent Reservoir · Restored pressure indicator',
    description: 'The cistern is holding. The southern channel is answering. The revived indicator points to the wardens’ sentinel relay.',
    historicalSignificance: SOUTHERN_LEAD,
    chapterId: 'chapter_3',
  },
  {
    id: ROOT_FEED_ID,
    category: 'discovery',
    title: 'Root Feed',
    location: 'Eternal Grove · Isolation gate',
    description: 'A dry feeder runs beside living root basins to a shut isolation gate. The wardens marked it with a branching root.',
    historicalSignificance: 'The feeder was isolated to protect the Grove catchment after the southern stonework shifted.',
    chapterId: 'chapter_4',
  },
  {
    id: EMERGENCY_SPILL_ID,
    category: 'discovery',
    title: 'Emergency Spill',
    location: 'Blackwater Basin · Causeway',
    description: 'High-water marks break at an offset in the spillway lining. The wardens marked the safe overflow with three wave cuts.',
    historicalSignificance: 'The sump held excess water while the wardens isolated damaged southern conduits.',
    chapterId: 'chapter_4',
  },
  {
    id: TRANSIT_ORDER_ID,
    category: 'inscription',
    title: "The Warden's Transit Order",
    location: 'Monolith of Echoes · Sentinel Bypass',
    description: 'Nera sealed the southern conduits after deep tectonic shifts. The sentinel’s return signal confirms the bypass can hold without opening the damaged return.',
    historicalSignificance: '“If the bypass holds, send the next keeper to the crossing rolls.” ' + CHAPTER5_LEAD,
    chapterId: 'chapter_4',
  },
  // Discoveries
  {
    id: 'codex_camp_crystal',
    category: 'discovery',
    title: 'The Resonant Aquifer Crystal',
    location: 'Explorer Base Camp · The Verdant Woods',
    description:
      'A translucent cyan mineral prism recovered from the valley rim. It pulses faintly whenever oriented toward buried Aqualith stonework.',
    historicalSignificance:
      'Suggests the Aqualiths embedded harmonic mineral beacons into their hydraulic architecture to guide stewards across dense canopy.',
    symbol: '◈',
    chapterId: 'prologue',
  },
  {
    id: 'codex_sunken_gate_site',
    category: 'discovery',
    title: 'The Sunken Water Gate',
    location: 'Grid α-14 · Northern Riverbank',
    description:
      'A moss-draped megalithic archway descending into a vaulted subterranean sluice hall carved straight into living bedrock.',
    historicalSignificance:
      'Served as the western intake valve regulating spring runoff between the upper valley and the forest root basins.',
    symbol: '⛩',
    chapterId: 'chapter_1',
  },
  {
    id: 'codex_twin_channels',
    category: 'discovery',
    title: 'Twin Subterranean Sluice Channels',
    location: 'Sunken Water Gate · Hypostyle Hall',
    description:
      'Symmetrical stone aqueducts flanking a central processional walkway, engineered with precision granite counterweights.',
    historicalSignificance:
      'Demonstrates that Aqualith temples functioned simultaneously as civic waterworks and sacred ceremonial halls.',
    symbol: '≈',
    chapterId: 'chapter_1',
  },
  {
    id: 'codex_emerald_cascade',
    category: 'discovery',
    title: 'The Emerald Cascade Waterfall',
    location: 'The Drowned Valley · Eastern Gorge',
    description:
      'A 13-meter waterfall plunging over mossy basalt cliffs into a turquoise plunge pool feeding the eastern basin.',
    historicalSignificance:
      'Aqualith surveyors carved an overlook parapet directly facing the falls to monitor seasonal snowmelt surges.',
    symbol: '🌊',
    chapterId: 'chapter_2',
  },
  {
    id: 'codex_waterfall_cave',
    category: 'discovery',
    title: 'Grotto Behind the Cascade',
    location: 'The Drowned Valley · Waterfall Cave',
    description:
      'A lantern-lit natural cavern tucked beside the plunge pool, housing a dormant Aqualith survey crystal.',
    historicalSignificance:
      'Indicates explorers or Aqualith caretakers used sheltered grottos as dry archives near high-moisture sluices.',
    symbol: '🕯',
    chapterId: 'chapter_2',
  },
  {
    id: 'codex_gateway_ancients',
    category: 'discovery',
    title: 'Gateway of Ancients',
    location: 'The Forgotten Ruins · Northern Threshold',
    description:
      'A monumental double-archway flanked by weathered stone pillars and lantern plinths marking the entrance to the abandoned Aqualith city.',
    historicalSignificance:
      'Served as the ceremonial threshold where pilgrims and hydraulic engineers entered the lower cistern district.',
    symbol: '⛩',
    chapterId: 'chapter_3',
  },
  {
    id: 'codex_forgotten_streets',
    category: 'discovery',
    title: 'The Forgotten Streets',
    location: 'The Forgotten Ruins · Central Avenue',
    description:
      'Paved stone avenues lined with collapsed residences, overgrown courtyards, and broken staircases reclaimed by roots.',
    historicalSignificance:
      'Reveals an organized urban settlement built directly around subterranean water distribution corridors.',
    symbol: '🏘',
    chapterId: 'chapter_3',
  },
  {
    id: 'codex_guardians_hall',
    category: 'discovery',
    title: 'Hall of Ancient Guardians',
    location: 'The Forgotten Ruins · Western Courtyard',
    description:
      'A ceremonial circular plaza ringed by towering stone monoliths and fallen pillars, bathed in filtered forest light.',
    historicalSignificance:
      'Honored the early Aqualith stewards who maintained harmony between the surface forest and deep bedrock cisterns.',
    symbol: '🗿',
    chapterId: 'chapter_3',
  },
  {
    id: 'codex_temple_currents',
    category: 'discovery',
    title: 'Temple of Currents',
    location: 'The Forgotten Ruins · Eastern Hydraulic Wing',
    description:
      'A stone water-distribution sanctuary spanned by an arched footbridge above carved bedrock channels.',
    historicalSignificance:
      'Regulated seasonal overflow between the Silent Reservoir and southern basin tributaries.',
    symbol: '💧',
    chapterId: 'chapter_3',
  },
  {
    id: 'codex_silent_reservoir_portal',
    category: 'discovery',
    title: 'The Silent Reservoir Entrance',
    location: 'The Forgotten Ruins · Central Cistern',
    description:
      'A grand staircase descending into a ringed stone cistern and sealed subterranean vault.',
    historicalSignificance:
      'Houses the master pressure conduits of the lower basin; its inner chamber remains sealed awaiting investigation.',
    symbol: '🏛',
    chapterId: 'chapter_3',
  },
  {
    id: 'codex_lost_city_overlook',
    category: 'discovery',
    title: 'Lost City Overlook',
    location: 'The Forgotten Ruins · Southern Ridge',
    description:
      'An elevated stone terrace commanding a sweeping panorama over the reclaimed Aqualith city and Verdant Woods canopy.',
    historicalSignificance:
      'Used by Aqualith surveyors to inspect the entire urban water grid from a single vantage point.',
    symbol: '🔭',
    chapterId: 'chapter_3',
  },
  {
    id: 'codex_ascending_wilds',
    category: 'discovery',
    title: 'The Ascending Wilds',
    location: 'Cloudspire Ridge · Lower Switchbacks',
    description:
      'A winding alpine forest trail climbing past tall firs, exposed roots, and mossy cairns into the northern mountains.',
    historicalSignificance:
      'Formed the ancient pilgrimage route linking the Verdant Woods to the high-altitude Aqualith observatories.',
    symbol: '⛰',
    chapterId: 'chapter_4',
  },
  {
    id: 'codex_bridge_of_winds',
    category: 'discovery',
    title: 'The Bridge of Winds',
    location: 'Cloudspire Ridge · Mountain Ravine',
    description:
      'A weathered rope-and-timber suspension bridge anchored between stone piers above a rushing mountain stream.',
    historicalSignificance:
      'Engineered to withstand alpine gusts while carrying surveyors across the Skyfall runoff gorge.',
    symbol: '🌉',
    chapterId: 'chapter_4',
  },
  {
    id: 'codex_skyfall_cascade',
    category: 'discovery',
    title: 'The Skyfall Cascade',
    location: 'Cloudspire Ridge · High Cliffs',
    description:
      'A towering mountain waterfall plunging down sheer granite cliffs into an emerald plunge pool.',
    historicalSignificance:
      'Primary alpine meltwater source feeding the northern tributaries of the Forgotten Basin.',
    symbol: '💦',
    chapterId: 'chapter_4',
  },
  {
    id: 'codex_hollow_peak',
    category: 'discovery',
    title: 'The Hollow Peak',
    location: 'Cloudspire Ridge · Eastern Grotto',
    description:
      'A lantern-lit cavern carved beneath the upper ridge, preserving weather-worn Aqualith sky-charts.',
    historicalSignificance:
      'Sheltered mountain astronomers during severe monsoon storms.',
    symbol: '🕯',
    chapterId: 'chapter_4',
  },
  {
    id: 'codex_celestial_observatory',
    category: 'discovery',
    title: 'The Celestial Observatory',
    location: 'Cloudspire Ridge · Upper Terrace',
    description:
      'A circular colonnade surrounding a bronze-and-stone armillary alignment mechanism.',
    historicalSignificance:
      'Aqualith scholars tracked lunar and solar cycles here to forecast seasonal rainfall and regulate valley reservoirs.',
    symbol: '✨',
    chapterId: 'chapter_4',
  },
  {
    id: SURVEY_CHART_ID,
    category: 'discovery',
    title: SURVEY_CHART_TITLE,
    location: SURVEY_CHART_LOCATION,
    description:
      'The chart shows the same three-notch mark on two lines. The seasonal sight ends at the Skyfall Gauge. The survey line leaves the Observatory at 315° from fixed north, and its endpoint is blank.',
    historicalSignificance:
      'The fixed north reference distinguishes the survey from the seasonal sight. The northwest bearing may lead to another survey station. Its destination remains unknown.',
    chapterId: 'chapter_3',
  },
  {
    id: 'codex_crown_of_cloudspire',
    category: 'discovery',
    title: 'The Crown of Cloudspire',
    location: 'Cloudspire Ridge · Highest Summit',
    description:
      'The highest vantage point in the Forgotten Basin, commanding a panoramic view over every forest, ruin, and river below.',
    historicalSignificance:
      'Reveals the unified geographic design of the Aqualith civilization across the entire watershed.',
    symbol: '🏔',
    chapterId: 'chapter_4',
  },
  {
    id: 'codex_forbidden_threshold',
    category: 'discovery',
    title: 'The Forbidden Threshold',
    location: 'The Abyssal Wilds · Northern Gate',
    description:
      'Colossal root-strangled basalt arches and twin weathered obelisks marking the southern descent beyond the Forgotten Ruins.',
    historicalSignificance:
      'Aqualith wardens sealed this boundary after deep tectonic shifts destabilized the southern conduits.',
    symbol: '⛩',
    chapterId: 'chapter_4',
  },
  {
    id: 'codex_eternal_grove',
    category: 'discovery',
    title: 'The Eternal Grove',
    location: 'The Abyssal Wilds · Primeval Clearing',
    description:
      'A hushed sanctuary beneath towering ancient oaks where emerald shrine lanterns still illuminate carved root altars.',
    historicalSignificance:
      'Tended by Aqualith botanists who cultivated deep-rooting trees to stabilize the southern basin.',
    symbol: '🌿',
    chapterId: 'chapter_4',
  },
  {
    id: 'codex_hollow_labyrinth',
    category: 'discovery',
    title: 'The Hollow Labyrinth',
    location: 'The Abyssal Wilds · Western Maze',
    description:
      'Concentric mossy stone walls and sunken corridors converging upon a carved hydraulic compass dais.',
    historicalSignificance:
      'Designed as an initiatory test for sanctuary keepers navigating the mist-choked southern canopy.',
    symbol: '🌀',
    chapterId: 'chapter_4',
  },
  {
    id: 'codex_blackwater_basin',
    category: 'discovery',
    title: 'The Blackwater Basin',
    location: 'The Abyssal Wilds · Sunken Lagoon',
    description:
      'A still, obsidian-dark pool reflecting half-submerged Aqualith columns and a stone causeway.',
    historicalSignificance:
      'The lowest subterranean sump of the southern watershed, storing mineral-rich runoff before it reaches the Sanctuary.',
    symbol: '🌊',
    chapterId: 'chapter_4',
  },
  {
    id: 'codex_monolith_echoes',
    category: 'discovery',
    title: 'The Monolith of Echoes',
    location: 'The Abyssal Wilds · Eastern Ridge',
    description:
      'A towering basalt obelisk etched with luminescent cyan hydraulic glyphs that hum faintly in the damp air.',
    historicalSignificance:
      'Served as an acoustic relay tower transmitting water-pressure harmonics across the southern basin.',
    symbol: '🗿',
    chapterId: 'chapter_4',
  },
  {
    id: 'codex_forgotten_catacombs',
    category: 'discovery',
    title: 'The Forgotten Catacombs',
    location: 'The Abyssal Wilds · Southeastern Vault',
    description:
      'A half-buried stone vault entrance flanked by mossy columns and amber-lit braziers.',
    historicalSignificance:
      'Housed the bronze archive cylinders recording the final days before the Great Silence.',
    symbol: '🕯',
    chapterId: 'chapter_4',
  },
  {
    id: 'codex_last_sanctuary',
    category: 'discovery',
    title: 'The Last Sanctuary',
    location: 'The Abyssal Wilds · Southern Citadel',
    description:
      'A monumental tiered Aqualith temple facade crowned with twin conduit pylons and sealed bronze sanctuary doors.',
    historicalSignificance:
      'The final ceremonial citadel of the Aqualith civilization, awaiting the full restoration of all three basin aquifers.',
    symbol: '🏛',
    chapterId: 'chapter_4',
  },
  {
    id: 'codex_flooded_settlement',
    category: 'discovery',
    title: 'The Flooded Aqualith Settlement',
    location: 'The Drowned Valley · Southern Lagoon',
    description:
      'Submerged stone plazas, weathered arches, and broken courtyard walls reclaimed by the expanding valley lagoon.',
    historicalSignificance:
      'When the downstream sluices locked during the Great Silence, rising basin waters gradually inundated this outer settlement.',
    symbol: '🏛',
    chapterId: 'chapter_2',
  },
  {
    id: 'codex_shadow_thicket',
    category: 'discovery',
    title: 'The Shadow Thicket',
    location: 'Northeast Canopy · Whispering Trail',
    description:
      'A dense, mist-draped broadleaf forest where colossal roots and overlapping crowns shelter ancient Aqualith stonework.',
    historicalSignificance:
      'Aqualith builders routed elevated aqueducts high above these humid ravines to carry mountain spring water without felling the sacred grove.',
    symbol: '🌲',
    chapterId: 'chapter_2',
  },
  {
    id: 'codex_giant_root_tunnel',
    category: 'discovery',
    title: 'The Giant Root Tunnel',
    location: 'The Shadow Thicket · Western Approach',
    description:
      'Interlaced fallen trunks and buttress roots forming a natural archway along the ancient maintenance trail.',
    historicalSignificance:
      'Marks the historical boundary between the sunlit Verdant Woods and the deep Aqualith aqueduct corridor.',
    symbol: '🪵',
    chapterId: 'chapter_2',
  },
  {
    id: 'codex_whispering_ravine',
    category: 'discovery',
    title: 'Whispering Ravine & Aqueduct',
    location: 'The Shadow Thicket · Central Gorge',
    description:
      'A 5-arch stone aqueduct spanning a carved forest ravine, complete with maintenance stairs, glyph stelae, and a sealed hydraulic chamber.',
    historicalSignificance:
      'Mountain drafts funneling beneath the arches gave the structure its name; its upper flume remains dormant awaiting valve realignment.',
    symbol: '🌉',
    chapterId: 'chapter_2',
  },
  {
    id: 'codex_shadow_cave',
    category: 'discovery',
    title: 'Hidden Forest Cave',
    location: 'The Shadow Thicket · Northeast Cliff',
    description:
      'A mossy spring grotto tucked beneath the northeastern ridge, feeding a clear tributary stream into Whispering Ravine.',
    historicalSignificance:
      'Served as a natural headwater shrine where Aqualith hydrologists monitored spring flow into the aqueduct.',
    symbol: '🕯',
    chapterId: 'chapter_2',
  },

  // Inscriptions
  {
    id: 'stela_chronicles',
    category: 'inscription',
    title: 'Chronicles of the High Tide Sluice',
    location: 'Sunken Water Gate · Vestibule Arch',
    description:
      '“Carved from the living bedrock of Sylva Prima, this vaulted sluice channeled mountain runoff through subterranean veins to nourish the Great Elder Pines during the Great Drought.”',
    historicalSignificance:
      'Establishes the Aqualith founding covenant: water engineering was treated as a living pact between city and forest.',
    symbol: '⌘',
    chapterId: 'chapter_1',
  },
  {
    id: 'stela_seal',
    category: 'inscription',
    title: 'The Seal of Hydrostatic Equilibrium',
    location: 'Sunken Water Gate · Central Colonnade',
    description:
      '“The Great Water Gate remains sealed by counterweights forged of granite and lead. The gates shall answer only when the quadrant conduits unite in continuous alignment.”',
    historicalSignificance:
      'Explains the fail-safe locking mechanism designed to preserve underground pressure during centuries of abandonment.',
    symbol: '⟐',
    chapterId: 'chapter_1',
  },
  {
    id: 'stela_sanctum',
    category: 'inscription',
    title: 'Sanctuary of the Verdant Sluice',
    location: 'Sunken Water Gate · Inner Chamber',
    description:
      '“To the steward who harmonizes the veins of the earth, the Verdant Sluice Talisman is bestowed — yet heed the sealed sanctuary beyond the deep cistern.”',
    historicalSignificance:
      'First recorded warning referencing a sealed inner sanctuary and hinting at deliberate containment before the Aqualiths vanished.',
    symbol: '✦',
    chapterId: 'chapter_1',
  },

  // Relics
  {
    id: 'relic_verdant_sluice_talisman',
    category: 'relic',
    title: 'Verdant Sluice Talisman',
    location: 'Sunken Water Gate · Inner Sanctum',
    description:
      'A petrified jade disk intricately etched with sacred water-flow vectors. It hums with pristine hydrostatic resonance.',
    historicalSignificance:
      'Acts as a hydraulic key attuning the bearer to the valley aquifer network and awakening dormant downstream signals.',
    symbol: '💠',
    chapterId: 'chapter_1',
  },
  {
    id: 'stela_chasm_sluice',
    category: 'inscription',
    title: 'Chronicle of the Chasm Sluice',
    location: 'Whispering Aqueduct · Descent Staircase',
    description:
      '“From mountain snowmelt into twin vaulted arteries, the Aqualiths divided the high current so no distant terrace might thirst.”',
    historicalSignificance:
      'Documents how the Whispering Aqueduct served as the primary water splitter supplying multiple southern districts.',
    symbol: '⌘',
    chapterId: 'chapter_2',
  },
  {
    id: 'stela_dual_tributaries',
    category: 'inscription',
    title: 'Diagram of the Twin Branches',
    location: 'Whispering Aqueduct · Distribution Hall',
    description:
      '“Neither west nor east may run dry before the Master Regulator yields. Harmonize both arms first, then awaken the southern seal.”',
    historicalSignificance:
      'Explains the dual-branch fail-safe engineering protecting the central aqueduct hub against pressure surges.',
    symbol: '⟐',
    chapterId: 'chapter_2',
  },
  {
    id: 'stela_west_valves',
    category: 'inscription',
    title: 'Valve Harmonic Tablet',
    location: 'Whispering Aqueduct · Western Valve Chamber',
    description:
      '“Quarter-turn the Triad Wheels to mirror the mountain fall: ONE notch for the Intake Wheel, TWO notches for the Split Weir, ONE notch for the Chasm Seal.”',
    historicalSignificance:
      'Preserves the exact mechanical calibration sequence used by aqueduct wardens.',
    symbol: '⚙',
    chapterId: 'chapter_2',
  },
  {
    id: 'stela_east_pressure',
    category: 'inscription',
    title: 'Tablet of Hydrostatic Balance',
    location: 'Whispering Aqueduct · Eastern Pressure Chamber',
    description:
      '“Three cisterns uphold six measures of living head: Medium (2) stands the Intake, Highest (3) climbs the Central Spire, and Low (1) rests the South Weir.”',
    historicalSignificance:
      'Reveals how balanced differential water columns actuated heavy limestone counterweights.',
    symbol: '⚖',
    chapterId: 'chapter_2',
  },
  {
    id: 'stela_aqueduct_sanctum',
    category: 'inscription',
    title: 'Vow of the Distribution Keepers',
    location: 'Whispering Aqueduct · Relic Sanctum',
    description:
      '“What enters through the chasm descends further still — down toward the Primeval Cistern where the Silent Reservoir awaits.”',
    historicalSignificance:
      'Points directly from the Whispering Aqueduct toward a vast subterranean reservoir beneath the Forgotten Ruins.',
    symbol: '✦',
    chapterId: 'chapter_2',
  },
  {
    id: 'relic_prism_still_waters',
    category: 'relic',
    title: 'Aqualith Current Sigil (Prism of Still Waters)',
    location: 'Whispering Aqueduct · Relic Sanctum',
    description:
      'A faceted cyan hydraulic sigil crystal harvested from the Sanctum altar. Light refracts through its core in undulating river bands.',
    historicalSignificance:
      'Unlocked deep hydrostatic visions linking the Shadow Thicket aqueduct to an immense underground cistern further south.',
    symbol: '🔷',
    chapterId: 'chapter_2',
  },
  {
    id: 'history_rivers_beneath',
    category: 'history',
    title: 'The Rivers Beneath',
    location: 'Aqualith Hydraulic Archives · Chapter 2',
    description:
      'Subterranean channels beneath the Whispering Aqueduct never terminated in the valley soil; they plunged deeper toward a colossal buried reservoir.',
    historicalSignificance:
      'Proves the valley settlements shared one continuous underground water grid — though why its keepers sealed the core remains unknown.',
    symbol: '♒',
    chapterId: 'chapter_2',
  },

  // Civilization History
  {
    id: 'history_aqualith_founding',
    category: 'history',
    title: 'The Founding of the Aqualiths',
    location: 'Expedition Archive · Preliminary Notes',
    description:
      'Millennia before modern settlements, the Aqualiths raised stone sanctuaries harmonized with subterranean rivers beneath the primeval forest.',
    historicalSignificance:
      'Rather than clearing the wilderness, they routed aqueducts beneath root systems, sustaining colossal trees and thriving subterranean halls.',
    symbol: '🌿',
    chapterId: 'prologue',
    unlockedByDefault: true,
  },
  {
    id: 'history_sacred_water',
    category: 'history',
    title: 'The Importance of Living Water',
    location: 'Aqualith Epigraphy · Synthesis',
    description:
      'In Aqualith doctrine, stagnant water signified severing the memory of the land. Every temple recorded seasonal tides in stone conduits.',
    historicalSignificance:
      'Explains why the Aqualiths built interconnected sluices, elevated flumes, and deep cisterns across the entire basin.',
    symbol: '💧',
    chapterId: 'chapter_1',
  },
  {
    id: 'history_great_silence',
    category: 'history',
    title: 'The Great Silence (Unresolved Mystery)',
    location: 'Aqualith Epigraphy · Fragmentary Record',
    description:
      'All recorded inscriptions abruptly cease around the era termed the Great Silence. No signs of warfare or siege appear on the outer gates.',
    historicalSignificance:
      'Why an advanced hydraulic civilization vanished overnight — and why their deepest sanctuary was sealed from within — remains unknown.',
    symbol: '❓',
    chapterId: 'chapter_1',
  },
  // Append new entries to preserve the published catalogue numbers.
  {
    id: CROSSING_RECORD, category: 'history', title: account.title,
    location: 'Convergence Gallery', chapterId: 'final_chapter',
    description: account.observed + ' ' + account.recorded,
    historicalSignificance: account.inferred,
  },
  ...Object.entries(galleryNotes).map(([id, note]): CodexEntry => ({
    id: galleryCodex(id as GalleryRecord), category: 'inscription', title: note.title,
    location: 'Convergence Gallery', chapterId: 'final_chapter',
    description: note.detail, historicalSignificance: note.lesson,
  })),
]

export const RELIC_MEMORIES: RelicMemory[] = [
  {
    id: 'memory_verdant_sluice',
    relicName: 'Verdant Sluice Talisman',
    title: 'Echo of the First Current',
    chapterId: 'chapter_1',
    symbol: '💠',
    fragments: [
      'As your fingers brush the jade lattice, cool light ripples outward through the chamber.',
      'A fleeting vision surfaces: hundreds of glowing aqueducts branching far beneath the forest floor, linking distant temples into one living pulse.',
      'Then the resonance fades — leaving only an unanswered question of why the stewards sealed the deep sanctuary and vanished.',
    ],
    clue: 'Clue Discovered: The Sunken Water Gate is only one intake of a vast interconnected underground network stretching northeast toward the Whispering Aqueduct.',
    cinematicId: 'sanctum_relic_memory',
  },
  {
    id: 'memory_rivers_beneath',
    relicName: 'Prism of Still Waters',
    title: 'The Rivers Beneath',
    chapterId: 'chapter_2',
    symbol: '🔷',
    fragments: [
      'Golden-cyan light surges upward from the Current Sigil, tracing hidden channels far beneath the Shadow Thicket.',
      'In the memory, twin mountain torrents pour through the Distribution Hall and plunge south into a colossal subterranean cavern — the Silent Reservoir.',
      'Yet the final gate of the ancient stewards stands empty and unscarred, leaving the cause of the Great Silence shrouded in mystery.',
    ],
    clue: 'Clue Discovered: The restored aqueduct channels feed directly toward the Silent Reservoir beneath the Forgotten Ruins.',
    cinematicId: 'aqueduct_relic_memory',
  },
]

export const CONTEXTUAL_DIALOGUES: Record<string, ContextualDialogue> = {
  campsite_crystal: {
    id: 'dlg_campsite_crystal',
    triggerKey: 'first_crystal_activation',
    speaker: 'Explorer',
    line: 'The crystal is reacting to something nearby... there is buried stonework along the northern river.',
    durationMs: 5200,
  },
  temple_entrance: {
    id: 'dlg_temple_entrance',
    triggerKey: 'ancient_site_discovered',
    speaker: 'Explorer',
    line: 'These ruins are older than anything recorded in my expedition notes.',
    durationMs: 4800,
  },
  inscription_read: {
    id: 'dlg_inscription_read',
    triggerKey: 'archaeological_inscription_read',
    speaker: 'Explorer',
    line: "They didn't just build channels. They connected entire cities through water.",
    durationMs: 5200,
  },
  hydraulic_console: {
    id: 'dlg_hydraulic_console',
    triggerKey: 'hydraulic_mechanism_activated',
    speaker: 'Explorer',
    line: 'This mechanism is still intact. If I can restore its flow, the gate might open.',
    durationMs: 4800,
  },
  water_restored: {
    id: 'dlg_water_restored',
    triggerKey: 'water_puzzle_solved',
    speaker: 'Explorer',
    line: 'After centuries of silence, the water is moving again.',
    durationMs: 4500,
  },
  approaching_relic: {
    id: 'dlg_approaching_relic',
    triggerKey: 'relic_collected',
    speaker: 'Explorer',
    line: 'Something about this crystal feels familiar... the network is waking up.',
    durationMs: 5000,
  },
  forest_return: {
    id: 'dlg_forest_return',
    triggerKey: 'returned_to_forest',
    speaker: 'Explorer',
    line: 'The river is flowing again—and the talisman is picking up a faint pulse from the northeast aqueduct.',
    durationMs: 5400,
  },
  aqueduct_locked: {
    id: 'dlg_aqueduct_locked',
    triggerKey: 'first_crystal_activation',
    speaker: 'Explorer',
    line: 'The Whispering Aqueduct chamber is sealed by hydrostatic locks. I need the Verdant Sluice Talisman from the Sunken Water Gate first.',
    durationMs: 5600,
  },
  aqueduct_return: {
    id: 'dlg_aqueduct_return',
    triggerKey: 'aqueduct_returned_to_forest',
    speaker: 'Explorer',
    line: 'Mountain water is roaring across the Whispering Aqueduct again—and the Current Sigil points south toward the Silent Reservoir.',
    durationMs: 5600,
  },
}
