import { FINAL_QUEST, FINAL_SITE } from '../ending/ending.ts'
import { SANCTUARY_QUEST, SANCTUARY_REWARD, SANCTUARY_SITE } from '../sanctuary/sanctuaryProgress.ts'
import type { Quest } from './questTypes'
import {
  SOUTHERN_LEAD, THRESHOLD_LOCATION_ID, THRESHOLD_QUEST_ID, THRESHOLD_REWARD, THRESHOLD_SITE_ID,
} from '../threshold/thresholdProgress.ts'

export const INITIAL_QUESTS: Quest[] = [
  {
    id: 'quest_sunken_gate',
    locationId: 1,
    siteId: 'site_sunken_gate',
    title: 'The Awakening of the Sluice',
    category: 'Hydraulic Restoration',
    difficulty: 'Novice',
    regionName: 'The Verdant Woods',
    summary:
      'Century-old roots and river mud have choked the primary sluice of the lower woods. Realign the ancient valves to restore the spring current.',
    lore:
      'The architects of the Lost Civilization engineered colossal subterranean sluice valves to nourish the forest soil. When the Great Silence descended centuries ago, the sluices locked shut, leaving the ancient rivers stagnant.',
    state: 'available', // Starting quest available near camp
    objectives: [
      {
        id: 'obj_sg_1',
        description: 'Explore east along the river path to find the Sunken Water Gate',
        isCompleted: false,
        targetSiteId: 'site_sunken_gate',
      },
      {
        id: 'obj_sg_2',
        description: 'Align the ancient stone channel valves and awaken the Sunken Water Gate',
        isCompleted: false,
        targetSiteId: 'site_sunken_gate',
      },
    ],
    rewards: {
      xp: 300,
      relicName: 'Verdant Sluice Talisman',
      relicDescription:
        'A petrified jade disk carved with water flow glyphs that harmonizes with river currents.',
    },
  },
  {
    id: 'quest_whispering_aqueduct',
    locationId: 2,
    siteId: 'site_whispering_aqueduct',
    title: 'Whispers Across the Chasm',
    category: 'Hydraulic Restoration',
    difficulty: 'Adept',
    regionName: 'The Shadow Thicket',
    summary:
      'An elevated flume hangs cracked over a shadowy gorge. Bridge the aqueduct chasm to restore mountain snowmelt flow.',
    lore:
      'Carved from dark basalt, the Whispering Aqueduct carried mountain snowmelt over the treacherous Shadow Thicket. Wind howling through its empty arches gave the structure its name.',
    state: 'locked', // Discovered upon exploration or after Gate 1
    objectives: [
      {
        id: 'obj_wa_1',
        description: 'Trek east across the forest trails into the foggy Shadow Thicket',
        isCompleted: false,
        targetSiteId: 'site_whispering_aqueduct',
      },
      {
        id: 'obj_wa_2',
        description: 'Align the elevated flume valves to bridge the aqueduct chasm',
        isCompleted: false,
        targetSiteId: 'site_whispering_aqueduct',
      },
    ],
    rewards: {
      xp: 500,
      relicName: 'Prism of Still Waters',
      relicDescription:
        'A faceted cyan crystal that reveals hidden hydraulic pressure conduits.',
    },
  },
  {
    id: 'quest_silent_reservoir',
    locationId: 3,
    siteId: 'site_silent_reservoir',
    title: 'Heart of the Primeval Cistern',
    category: 'Hydraulic Restoration',
    difficulty: 'Master',
    regionName: 'The Forgotten Ruins',
    summary:
      'A cavernous subterranean basin carved into bedrock beneath collapsed temple arches rests in silence. Calibrate the master pressure conduits.',
    lore:
      'The master cistern supplied the sacred water temples. Its stillness is the final lock preserving the forgotten civilization’s central vault.',
    state: 'locked',
    objectives: [
      {
        id: 'obj_sr_1',
        description: 'Follow the southern ancient stone path toward the Forgotten Ruins',
        isCompleted: false,
        targetSiteId: 'site_silent_reservoir',
      },
      {
        id: 'obj_sr_2',
        description: 'Calibrate the master pressure conduits to awaken the reservoir',
        isCompleted: false,
        targetSiteId: 'site_silent_reservoir',
      },
    ],
    rewards: {
      xp: 750,
      relicName: 'Core of the Deep Cistern',
      relicDescription:
        'An ancient spherical valve core pulsating with pure hydraulic resonance.',
    },
  },
  {
    id: THRESHOLD_QUEST_ID,
    locationId: THRESHOLD_LOCATION_ID,
    siteId: THRESHOLD_SITE_ID,
    title: 'Uncharted Tributaries',
    category: 'Main Story',
    difficulty: 'Master',
    regionName: 'The Abyssal Wilds',
    summary: SOUTHERN_LEAD,
    lore: 'Deep tectonic shifts forced the wardens to isolate the southern tributaries. Their sentinel relay tests whether the bypass still holds.',
    state: 'locked',
    objectives: [
      { id: 'threshold_plate', description: SOUTHERN_LEAD, targetSiteId: THRESHOLD_SITE_ID, isCompleted: false },
      { id: 'threshold_root_feed', description: 'Record the root feed at Eternal Grove.', targetSiteId: 'threshold_grove', isCompleted: false },
      { id: 'threshold_spill', description: 'Record the emergency spill across the Blackwater causeway.', targetSiteId: 'threshold_blackwater', isCompleted: false },
      { id: 'threshold_sentinel', description: 'Test the Sentinel Bypass at the Monolith of Echoes.', targetSiteId: 'threshold_monolith', isCompleted: false },
    ],
    rewards: THRESHOLD_REWARD,
  },
  {
    id: SANCTUARY_QUEST, locationId: 5, siteId: SANCTUARY_SITE,
    title: 'The Sealed Core', category: 'Main Story', difficulty: 'Master', regionName: 'The Abyssal Wilds',
    summary: 'Follow the Warden’s Transit Order to the Forgotten Catacombs.',
    lore: 'A closing order and a crossing record explain why the keepers sealed the old return.',
    state: 'locked',
    objectives: [
      { id: 'crossing_allocations', description: 'Recover Seli’s crossing allocations in the Catacombs annex.', targetSiteId: 'catacombs', isCompleted: false },
      { id: 'crossing_return', description: 'Match the crossing return at the Last Sanctuary record gallery.', targetSiteId: SANCTUARY_SITE, isCompleted: false },
      { id: 'service_gate', description: 'Route the service feed to open the maintenance gate.', targetSiteId: SANCTUARY_SITE, isCompleted: false },
    ],
    rewards: SANCTUARY_REWARD,
  },
  {
    id: FINAL_QUEST, locationId: 6, siteId: FINAL_SITE, title: 'Convergence of the Basin',
    category: 'Main Story', difficulty: 'Master', regionName: 'Convergence Gallery',
    summary: 'Follow the closing order and restore the safe outlets together.',
    lore: 'Three cuts share a single waterline. The fractured return stays sealed.',
    state: 'locked', rewards: null,
    objectives: [
      { id: 'one_waterline', description: 'Record the outlets and compare their marks.', targetSiteId: FINAL_SITE, isCompleted: false },
      { id: 'living_water', description: 'Release water to all three outlets together.', targetSiteId: FINAL_SITE, isCompleted: false },
    ],
  },
]
