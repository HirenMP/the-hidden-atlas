import {
  AQUEDUCT_OVERLOOK_POS_3D,
  AQUEDUCT_POS_3D,
  ASCENDING_WILDS_POS_3D,
  BLACKWATER_BASIN_POS_3D,
  BRIDGE_OF_WINDS_POS_3D,
  CAMP_POS_3D,
  CELESTIAL_OBSERVATORY_POS_3D,
  CROWN_OF_CLOUDSPIRE_POS_3D,
  DROWNED_OVERLOOK_POS_3D,
  DROWNED_PANORAMA_POS_3D,
  ETERNAL_GROVE_POS_3D,
  FLOODED_SETTLEMENT_POS_3D,
  FORBIDDEN_THRESHOLD_POS_3D,
  FORGOTTEN_CATACOMBS_POS_3D,
  FORGOTTEN_STREETS_POS_3D,
  GATEWAY_ANCIENTS_POS_3D,
  GIANT_ROOT_TUNNEL_POS_3D,
  GUARDIANS_HALL_POS_3D,
  HOLLOW_LABYRINTH_POS_3D,
  HOLLOW_PEAK_POS_3D,
  LAST_SANCTUARY_POS_3D,
  LOST_CITY_OVERLOOK_POS_3D,
  MONOLITH_ECHOES_POS_3D,
  RESERVOIR_POS_3D,
  SHADOW_CAVE_POS_3D,
  SHADOW_THICKET_ENTRANCE_POS_3D,
  SKYFALL_CASCADE_POS_3D,
  SUNKEN_GATE_POS_3D,
  TEMPLE_CURRENTS_POS_3D,
  WATERFALL_BASIN_POS_3D,
  WATERFALL_CAVE_POS_3D,
  WHISPERING_RAVINE_POS_3D,
} from '../engine/WorldCoords.ts'
import type { CinematicSequence } from './cinematicTypes.ts'
import type { CinematicId } from '../story/storyTypes.ts'

// Camp is (-100.8, -100.8); Sunken Gate is (-58.8, -114.8)
export const CINEMATIC_SEQUENCES: Record<CinematicId, CinematicSequence> = {
  opening_prologue: {
    id: 'opening_prologue',
    name: 'Prologue — Into the Unknown',
    durationSec: 19.0,
    fadeInSec: 1.4,
    fadeOutSec: 1.0,
    skippable: true,
    keyframes: [
      // Scene 1: Elevated forest canopy overlook
      {
        timeSec: 0.0,
        position: { x: -124, y: 26, z: -64 },
        target: { x: -86, y: 6, z: -102 },
        easing: 'linear',
      },
      {
        timeSec: 5.0,
        position: { x: -112, y: 18, z: -82 },
        target: { x: CAMP_POS_3D.x, y: 5.5, z: CAMP_POS_3D.z },
        easing: 'easeInOut',
      },
      // Scene 2: Descending toward camp map, notes & Aquifer Crystal
      {
        timeSec: 9.5,
        position: { x: CAMP_POS_3D.x - 6.5, y: 8.5, z: CAMP_POS_3D.z + 8.5 },
        target: { x: CAMP_POS_3D.x, y: 4.0, z: CAMP_POS_3D.z },
        easing: 'easeInOut',
      },
      // Scene 3: Explorer campsite & crystal cyan illumination
      {
        timeSec: 13.5,
        position: { x: CAMP_POS_3D.x - 4.2, y: 5.6, z: CAMP_POS_3D.z + 5.8 },
        target: { x: CAMP_POS_3D.x + 2.0, y: 4.5, z: CAMP_POS_3D.z - 2.0 },
        easing: 'easeInOut',
      },
      // Scene 4: Distant Sunken Water Gate ruins -> smoothly settling toward explorer
      {
        timeSec: 16.5,
        position: { x: CAMP_POS_3D.x - 10, y: 9.0, z: CAMP_POS_3D.z + 6 },
        target: { x: SUNKEN_GATE_POS_3D.x, y: 4.5, z: SUNKEN_GATE_POS_3D.z },
        easing: 'easeOut',
      },
      {
        timeSec: 19.0,
        position: { x: CAMP_POS_3D.x - 6.2, y: 5.8, z: CAMP_POS_3D.z + 2.5 },
        target: { x: CAMP_POS_3D.x, y: 4.6, z: CAMP_POS_3D.z },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'open_sub_1',
        startSec: 0.8,
        endSec: 4.4,
        text: 'For centuries, the forest has guarded a secret.',
      },
      {
        id: 'open_sub_2',
        startSec: 4.7,
        endSec: 8.4,
        text: 'A civilization vanished. Its cities were buried. Its rivers fell silent.',
      },
      {
        id: 'open_sub_3',
        startSec: 8.8,
        endSec: 11.8,
        text: 'But some things were never meant to remain forgotten.',
      },
      {
        id: 'open_sub_4',
        startSec: 12.1,
        endSec: 15.2,
        text: 'Every river remembers its origin. Every ruin remembers its people.',
      },
      {
        id: 'open_sub_5',
        startSec: 15.5,
        endSec: 18.6,
        text: 'And somewhere beneath these trees, something is waiting to awaken.',
      },
    ],
    audioCues: [
      { id: 'open_aud_1', atSec: 0.1, action: 'opening_theme' },
      { id: 'open_aud_2', atSec: 0.4, action: 'wind_gust' },
      { id: 'open_aud_3', atSec: 9.8, action: 'crystal_chime' },
      { id: 'open_aud_4', atSec: 15.6, action: 'discovery' },
    ],
    animationEvents: [
      { id: 'open_ev_notes_on', atSec: 5.2, event: 'show_expedition_notes' },
      { id: 'open_ev_crystal', atSec: 9.6, event: 'activate_crystal_glow' },
      { id: 'open_ev_notes_off', atSec: 11.4, event: 'hide_expedition_notes' },
      { id: 'open_ev_title_on', atSec: 14.8, event: 'show_title_card' },
      { id: 'open_ev_title_off', atSec: 18.3, event: 'hide_title_card' },
    ],
    titleBanners: [
      {
        startSec: 0.6,
        endSec: 4.2,
        eyebrow: 'PROLOGUE',
        title: 'Into the Unknown',
        subtitle: 'The Verdant Woods · Valley of the Aqualiths',
      },
      {
        startSec: 14.8,
        endSec: 18.4,
        eyebrow: 'EVERY RIVER REMEMBERS',
        title: 'TIDELINE — THE LOST CIVILIZATION',
        subtitle: 'Chapter 1: The Awakening of the Sluice',
      },
    ],
  },

  temple_entrance: {
    id: 'temple_entrance',
    name: 'Chapter 1 — The Sunken Water Gate',
    durationSec: 5.5,
    fadeInSec: 0.7,
    fadeOutSec: 0.6,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: 0, y: 6.2, z: 16.0 },
        target: { x: 0, y: 1.8, z: -10.0 },
        easing: 'linear',
      },
      {
        timeSec: 3.0,
        position: { x: 4.2, y: 4.5, z: 6.0 },
        target: { x: 0, y: 2.2, z: -15.5 },
        easing: 'easeInOut',
      },
      {
        timeSec: 5.5,
        position: { x: 0, y: 4.8, z: 19.5 },
        target: { x: 0, y: 3.4, z: 14.0 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 't_ent_1',
        startSec: 0.6,
        endSec: 4.8,
        speaker: 'Explorer',
        text: 'These vaulted sluice halls are intact beneath the roots... the Aqualith stonework still holds.',
      },
    ],
    audioCues: [
      { id: 't_ent_aud_1', atSec: 0.1, action: 'underground_suspense' },
    ],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.5,
        endSec: 4.2,
        eyebrow: 'SUBTERRANEAN ARCHIVE',
        title: 'The Sunken Water Gate',
        subtitle: 'Depth: Level -1 · Aqualith Intake Vault',
      },
    ],
  },

  temple_restoration: {
    id: 'temple_restoration',
    name: 'Restoration of the Sluice',
    durationSec: 4.0,
    fadeInSec: 0.25,
    fadeOutSec: 0.4,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: 2.8, y: 2.6, z: -4.2 },
        target: { x: 0, y: 1.2, z: -8.0 },
        easing: 'linear',
      },
      {
        timeSec: 1.8,
        position: { x: 3.4, y: 3.4, z: -5.5 },
        target: { x: 0, y: 1.8, z: -15.5 },
        easing: 'easeInOut',
      },
      {
        timeSec: 4.0,
        position: { x: 0, y: 3.6, z: -7.5 },
        target: { x: 0, y: 2.4, z: -18.5 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 't_res_1',
        startSec: 0.4,
        endSec: 3.6,
        speaker: 'Explorer',
        text: 'After centuries of silence, the water is moving again—the Great Water Gate is opening!',
      },
    ],
    audioCues: [
      { id: 't_res_aud_1', atSec: 0.1, action: 'water_restoration' },
      { id: 't_res_aud_2', atSec: 0.4, action: 'stone_gate' },
    ],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.6,
        eyebrow: 'HYDROSTATIC EQUILIBRIUM RESTORED',
        title: 'The Sluice Awakens',
      },
    ],
  },

  sanctum_relic_memory: {
    id: 'sanctum_relic_memory',
    name: 'Echo of the First Current',
    durationSec: 6.0,
    fadeInSec: 0.5,
    fadeOutSec: 0.6,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: 3.2, y: 2.6, z: -19.2 },
        target: { x: 0, y: 1.8, z: -23.5 },
        easing: 'linear',
      },
      {
        timeSec: 3.2,
        position: { x: -3.2, y: 3.2, z: -19.8 },
        target: { x: 0, y: 1.9, z: -23.5 },
        easing: 'easeInOut',
      },
      {
        timeSec: 6.0,
        position: { x: 0, y: 3.0, z: -17.5 },
        target: { x: 0, y: 1.8, z: -23.5 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 't_mem_1',
        startSec: 0.5,
        endSec: 5.4,
        speaker: 'Relic Memory',
        text: 'Hundreds of glowing aqueducts pulse beneath the forest—yet the deeper sanctuary remains sealed.',
      },
    ],
    audioCues: [
      { id: 't_mem_aud_1', atSec: 0.1, action: 'relic_harmonic' },
    ],
    animationEvents: [
      { id: 't_mem_card_on', atSec: 0.6, event: 'show_relic_memory_card' },
      { id: 't_mem_card_off', atSec: 5.5, event: 'hide_relic_memory_card' },
    ],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.2,
        eyebrow: 'ANCIENT RELIC MEMORY',
        title: 'Echo of the First Current',
        subtitle: 'Verdant Sluice Talisman',
      },
    ],
  },

  forest_return_epilogue: {
    id: 'forest_return_epilogue',
    name: 'Chapter 1 Completed',
    durationSec: 5.2,
    fadeInSec: 0.6,
    fadeOutSec: 0.6,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: SUNKEN_GATE_POS_3D.x - 7, y: 7.5, z: SUNKEN_GATE_POS_3D.z + 11 },
        target: { x: SUNKEN_GATE_POS_3D.x, y: 2.8, z: SUNKEN_GATE_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 2.8,
        position: { x: SUNKEN_GATE_POS_3D.x + 5, y: 8.5, z: SUNKEN_GATE_POS_3D.z + 12 },
        target: { x: SUNKEN_GATE_POS_3D.x + 12, y: 3.5, z: SUNKEN_GATE_POS_3D.z + 6 },
        easing: 'easeInOut',
      },
      {
        timeSec: 5.2,
        position: { x: SUNKEN_GATE_POS_3D.x - 4, y: 5.8, z: SUNKEN_GATE_POS_3D.z + 9 },
        target: { x: SUNKEN_GATE_POS_3D.x - 2, y: 2.5, z: SUNKEN_GATE_POS_3D.z + 3 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'f_ret_1',
        startSec: 0.6,
        endSec: 4.8,
        speaker: 'Explorer',
        text: 'The river is flowing again—and the talisman is picking up a faint signal northeast toward the Whispering Aqueduct.',
      },
    ],
    audioCues: [
      { id: 'f_ret_aud_1', atSec: 0.1, action: 'chapter_complete' },
      { id: 'f_ret_aud_2', atSec: 0.4, action: 'forest_mystery' },
    ],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.5,
        endSec: 4.4,
        eyebrow: 'CHAPTER 1 COMPLETE',
        title: 'The Awakening of the Sluice',
        subtitle: 'Next Signal: Chapter 2 — Whispers Across the Chasm',
      },
    ],
  },

  aqueduct_entrance: {
    id: 'aqueduct_entrance',
    name: 'Chapter 2 — The Whispering Aqueduct',
    durationSec: 5.8,
    fadeInSec: 0.5,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: 0, y: 7.4, z: 27 },
        target: { x: 0, y: 1.8, z: 4 },
        easing: 'linear',
      },
      {
        timeSec: 3.0,
        position: { x: -4.2, y: 5.8, z: 14 },
        target: { x: 0, y: 1.4, z: -4 },
        easing: 'easeInOut',
      },
      {
        timeSec: 5.8,
        position: { x: 4.2, y: 5.2, z: 9 },
        target: { x: 0, y: 1.4, z: -18 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'aq_ent_1',
        startSec: 0.6,
        endSec: 5.2,
        speaker: 'Explorer',
        text: 'An entire distribution complex carved beneath the aqueduct... both western and eastern arms are completely dry.',
      },
    ],
    audioCues: [{ id: 'aq_ent_aud', atSec: 0.1, action: 'underground_suspense' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.6,
        eyebrow: 'CHAPTER 2 // WHISPERS ACROSS THE CHASM',
        title: 'The Subterranean Distribution Complex',
        subtitle: 'Beneath The Whispering Aqueduct',
      },
    ],
  },

  aqueduct_branch_restored: {
    id: 'aqueduct_branch_restored',
    name: 'Hydraulic Branch Restored',
    durationSec: 4.8,
    fadeInSec: 0.35,
    fadeOutSec: 0.45,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: -6, y: 5.2, z: 6 },
        target: { x: 0, y: 1.2, z: 0 },
        easing: 'linear',
      },
      {
        timeSec: 4.8,
        position: { x: 6, y: 5.4, z: -6 },
        target: { x: 0, y: 1.2, z: -14 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'aq_br_1',
        startSec: 0.5,
        endSec: 4.2,
        speaker: 'Explorer',
        text: 'Water is surging back toward the central manifold! One more channel feeds the Master Regulator.',
      },
    ],
    audioCues: [
      { id: 'aq_br_aud1', atSec: 0.1, action: 'water_restoration' },
      { id: 'aq_br_aud2', atSec: 0.4, action: 'discovery' },
    ],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.3,
        endSec: 3.2,
        eyebrow: 'TRIBUTARY CHANNEL ACTIVE',
        title: 'Hydraulic Branch Synchronized',
        subtitle: 'Distribution Hall Conduit',
      },
    ],
  },

  aqueduct_master_restoration: {
    id: 'aqueduct_master_restoration',
    name: 'Aqueduct Master Restoration',
    durationSec: 6.2,
    fadeInSec: 0.35,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: -7.5, y: 5.8, z: -12 },
        target: { x: 0, y: 1.8, z: -24 },
        easing: 'linear',
      },
      {
        timeSec: 3.2,
        position: { x: 6.8, y: 4.8, z: -20 },
        target: { x: 0, y: 2.2, z: -30 },
        easing: 'easeInOut',
      },
      {
        timeSec: 6.2,
        position: { x: 0, y: 3.6, z: -25 },
        target: { x: 0, y: 2.4, z: -42 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'aq_mas_1',
        startSec: 0.5,
        endSec: 5.5,
        speaker: 'Explorer',
        text: 'Both arms are united—the Master Distributor is roaring to life, and the Relic Sanctum seal just opened!',
      },
    ],
    audioCues: [
      { id: 'aq_mas_aud1', atSec: 0.1, action: 'water_restoration' },
      { id: 'aq_mas_aud2', atSec: 1.4, action: 'stone_gate' },
    ],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.5,
        endSec: 3.8,
        eyebrow: 'MASTER REGULATOR AWAKENED',
        title: 'The Twin Channels Converge',
        subtitle: 'Relic Sanctum Unsealed',
      },
    ],
  },

  aqueduct_relic_memory: {
    id: 'aqueduct_relic_memory',
    name: 'Relic Memory — The Rivers Beneath',
    durationSec: 6.4,
    fadeInSec: 0.5,
    fadeOutSec: 0.6,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: -4.2, y: 3.2, z: -37 },
        target: { x: 0, y: 2.0, z: -41 },
        easing: 'linear',
      },
      {
        timeSec: 3.4,
        position: { x: 4.2, y: 3.8, z: -38 },
        target: { x: 0, y: 2.2, z: -41 },
        easing: 'easeInOut',
      },
      {
        timeSec: 6.4,
        position: { x: 0, y: 4.8, z: -34 },
        target: { x: 0, y: 1.5, z: -12 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'aq_mem_1',
        startSec: 0.5,
        endSec: 3.3,
        speaker: 'Vision',
        text: 'Golden currents spiral outward—the Whispering Aqueduct never ended in the valley.',
      },
      {
        id: 'aq_mem_2',
        startSec: 3.4,
        endSec: 6.0,
        speaker: 'Explorer',
        text: 'It fed a massive underground reservoir to the south... the Silent Reservoir beneath the Forgotten Ruins.',
      },
    ],
    audioCues: [{ id: 'aq_mem_aud', atSec: 0.1, action: 'relic_harmonic' }],
    animationEvents: [
      { id: 'aq_mem_card_on', atSec: 0.6, event: 'show_relic_memory_card' },
      { id: 'aq_mem_card_off', atSec: 5.8, event: 'hide_relic_memory_card' },
    ],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.4,
        eyebrow: 'ANCIENT RELIC MEMORY',
        title: 'The Rivers Beneath',
        subtitle: 'Aqualith Current Sigil (Prism of Still Waters)',
      },
    ],
  },

  aqueduct_return_epilogue: {
    id: 'aqueduct_return_epilogue',
    name: 'Chapter 2 Completed',
    durationSec: 5.4,
    fadeInSec: 0.5,
    fadeOutSec: 0.6,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: AQUEDUCT_POS_3D.x - 10, y: 9.2, z: AQUEDUCT_POS_3D.z + 11 },
        target: { x: AQUEDUCT_POS_3D.x, y: 3.6, z: AQUEDUCT_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 5.4,
        position: { x: AQUEDUCT_POS_3D.x + 8, y: 8.6, z: AQUEDUCT_POS_3D.z + 12 },
        target: { x: AQUEDUCT_POS_3D.x, y: 3.2, z: AQUEDUCT_POS_3D.z - 2 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'aq_ret_1',
        startSec: 0.6,
        endSec: 4.9,
        speaker: 'Explorer',
        text: 'Mountain water is roaring across the Whispering Aqueduct—and the Current Sigil points south toward the Silent Reservoir.',
      },
    ],
    audioCues: [
      { id: 'aq_ret_aud1', atSec: 0.1, action: 'chapter_complete' },
      { id: 'aq_ret_aud2', atSec: 0.4, action: 'water_restoration' },
    ],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.5,
        endSec: 4.6,
        eyebrow: 'CHAPTER 2 COMPLETE',
        title: 'Whispers Across the Chasm',
        subtitle: 'Next Objective: Chapter 3 — Heart of the Primeval Cistern',
      },
    ],
  },

  viewpoint_drowned_overlook: {
    id: 'viewpoint_drowned_overlook',
    name: 'Viewpoint — Drowned Valley Overlook',
    durationSec: 7.5,
    fadeInSec: 0.5,
    fadeOutSec: 0.6,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: {
          x: DROWNED_OVERLOOK_POS_3D.x - 4,
          y: 10.2,
          z: DROWNED_OVERLOOK_POS_3D.z - 2,
        },
        target: {
          x: WATERFALL_BASIN_POS_3D.x,
          y: 5.0,
          z: WATERFALL_BASIN_POS_3D.z,
        },
        easing: 'linear',
      },
      {
        timeSec: 3.8,
        position: {
          x: WATERFALL_BASIN_POS_3D.x - 14,
          y: 13.5,
          z: WATERFALL_BASIN_POS_3D.z - 16,
        },
        target: {
          x: WATERFALL_BASIN_POS_3D.x + 2,
          y: 4.2,
          z: WATERFALL_BASIN_POS_3D.z,
        },
        easing: 'easeInOut',
      },
      {
        timeSec: 7.5,
        position: {
          x: DROWNED_OVERLOOK_POS_3D.x - 6,
          y: 9.8,
          z: DROWNED_OVERLOOK_POS_3D.z + 4,
        },
        target: {
          x: DROWNED_OVERLOOK_POS_3D.x,
          y: 7.5,
          z: DROWNED_OVERLOOK_POS_3D.z,
        },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_drowned_1',
        startSec: 0.7,
        endSec: 6.8,
        speaker: 'Explorer',
        text: 'The Emerald Cascade feeds the entire eastern basin... ancient Aqualith stonework runs all the way into the Drowned Valley.',
      },
    ],
    audioCues: [
      { id: 'vp_drowned_aud_1', atSec: 0.1, action: 'discovery' },
      { id: 'vp_drowned_aud_2', atSec: 0.4, action: 'forest_mystery' },
    ],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.5,
        endSec: 4.0,
        eyebrow: 'PANORAMIC VIEWPOINT DISCOVERED',
        title: 'Drowned Valley Overlook',
        subtitle: 'Emerald Cascade · Eastern Basin',
      },
    ],
  },

  viewpoint_waterfall_cave: {
    id: 'viewpoint_waterfall_cave',
    name: 'Viewpoint — Waterfall Cave Grotto',
    durationSec: 5.5,
    fadeInSec: 0.4,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: WATERFALL_CAVE_POS_3D.x - 7, y: 4.2, z: WATERFALL_CAVE_POS_3D.z + 7 },
        target: { x: WATERFALL_CAVE_POS_3D.x, y: 2.2, z: WATERFALL_CAVE_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 5.5,
        position: { x: WATERFALL_CAVE_POS_3D.x - 4, y: 3.4, z: WATERFALL_CAVE_POS_3D.z + 5 },
        target: { x: WATERFALL_CAVE_POS_3D.x, y: 2.0, z: WATERFALL_CAVE_POS_3D.z - 1 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_cave_1',
        startSec: 0.5,
        endSec: 4.9,
        speaker: 'Explorer',
        text: 'Someone left a lantern burning inside the grotto beside the falls... another Aqualith crystal rests within.',
      },
    ],
    audioCues: [{ id: 'vp_cave_aud_1', atSec: 0.1, action: 'discovery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.5,
        eyebrow: 'HIDDEN GROTTO DISCOVERED',
        title: 'Waterfall Cave',
        subtitle: 'The Drowned Valley',
      },
    ],
  },

  viewpoint_flooded_settlement: {
    id: 'viewpoint_flooded_settlement',
    name: 'Viewpoint — Flooded Aqualith Settlement',
    durationSec: 6.5,
    fadeInSec: 0.4,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: FLOODED_SETTLEMENT_POS_3D.x - 14, y: 9.5, z: FLOODED_SETTLEMENT_POS_3D.z - 14 },
        target: { x: FLOODED_SETTLEMENT_POS_3D.x, y: 1.5, z: FLOODED_SETTLEMENT_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 6.5,
        position: { x: FLOODED_SETTLEMENT_POS_3D.x + 12, y: 7.5, z: FLOODED_SETTLEMENT_POS_3D.z + 12 },
        target: { x: FLOODED_SETTLEMENT_POS_3D.x, y: 1.5, z: FLOODED_SETTLEMENT_POS_3D.z },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_flood_1',
        startSec: 0.6,
        endSec: 5.8,
        speaker: 'Explorer',
        text: 'An entire Aqualith courtyard half-submerged beneath the lagoon... when the sluices failed, the valley drowned.',
      },
    ],
    audioCues: [{ id: 'vp_flood_aud_1', atSec: 0.1, action: 'discovery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.5,
        endSec: 4.0,
        eyebrow: 'ARCHAEOLOGICAL SITE DISCOVERED',
        title: 'Flooded Aqualith Settlement',
        subtitle: 'The Drowned Valley',
      },
    ],
  },

  viewpoint_drowned_panorama: {
    id: 'viewpoint_drowned_panorama',
    name: 'Viewpoint — Drowned Valley Panorama',
    durationSec: 6.5,
    fadeInSec: 0.4,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: DROWNED_PANORAMA_POS_3D.x + 4, y: 12.0, z: DROWNED_PANORAMA_POS_3D.z },
        target: { x: FLOODED_SETTLEMENT_POS_3D.x, y: 2.0, z: FLOODED_SETTLEMENT_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 6.5,
        position: { x: DROWNED_PANORAMA_POS_3D.x - 4, y: 11.0, z: DROWNED_PANORAMA_POS_3D.z - 6 },
        target: { x: WATERFALL_BASIN_POS_3D.x, y: 4.0, z: WATERFALL_BASIN_POS_3D.z },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_pan_1',
        startSec: 0.6,
        endSec: 5.8,
        speaker: 'Explorer',
        text: 'From this ridge you can trace the entire water network from the Emerald Cascade down to the flooded ruins.',
      },
    ],
    audioCues: [{ id: 'vp_pan_aud_1', atSec: 0.1, action: 'forest_mystery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.5,
        endSec: 4.0,
        eyebrow: 'PANORAMIC VIEWPOINT DISCOVERED',
        title: 'Drowned Valley Ridge',
        subtitle: 'Eastern Basin Vista',
      },
    ],
  },

  viewpoint_shadow_thicket_entrance: {
    id: 'viewpoint_shadow_thicket_entrance',
    name: 'Discovery — Shadow Thicket Entrance',
    durationSec: 5.5,
    fadeInSec: 0.4,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: SHADOW_THICKET_ENTRANCE_POS_3D.x - 8, y: 6.5, z: SHADOW_THICKET_ENTRANCE_POS_3D.z + 4 },
        target: { x: GIANT_ROOT_TUNNEL_POS_3D.x, y: 4.5, z: GIANT_ROOT_TUNNEL_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 5.5,
        position: { x: SHADOW_THICKET_ENTRANCE_POS_3D.x + 2, y: 7.8, z: SHADOW_THICKET_ENTRANCE_POS_3D.z - 5 },
        target: { x: AQUEDUCT_POS_3D.x, y: 6.5, z: AQUEDUCT_POS_3D.z },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_st_ent_1',
        startSec: 0.5,
        endSec: 4.8,
        speaker: 'Explorer',
        text: 'The canopy closes overhead here... damp mist, tangled roots, and ancient stonework deeper inside the thicket.',
      },
    ],
    audioCues: [{ id: 'vp_st_ent_aud', atSec: 0.1, action: 'forest_mystery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.8,
        eyebrow: 'REGION DISCOVERED',
        title: 'The Shadow Thicket',
        subtitle: 'Canopy of Tangled Roots',
      },
    ],
  },

  viewpoint_giant_root_tunnel: {
    id: 'viewpoint_giant_root_tunnel',
    name: 'Discovery — Giant Root Tunnel',
    durationSec: 5.2,
    fadeInSec: 0.4,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: GIANT_ROOT_TUNNEL_POS_3D.x - 7, y: 4.8, z: GIANT_ROOT_TUNNEL_POS_3D.z + 2 },
        target: { x: GIANT_ROOT_TUNNEL_POS_3D.x + 4, y: 4.2, z: GIANT_ROOT_TUNNEL_POS_3D.z - 1 },
        easing: 'linear',
      },
      {
        timeSec: 5.2,
        position: { x: GIANT_ROOT_TUNNEL_POS_3D.x + 5, y: 5.4, z: GIANT_ROOT_TUNNEL_POS_3D.z - 4 },
        target: { x: AQUEDUCT_POS_3D.x, y: 6.8, z: AQUEDUCT_POS_3D.z },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_root_1',
        startSec: 0.5,
        endSec: 4.5,
        speaker: 'Explorer',
        text: 'Fallen giants fused into a living archway—the trail ahead leads straight toward the Whispering Aqueduct.',
      },
    ],
    audioCues: [{ id: 'vp_root_aud', atSec: 0.1, action: 'discovery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.6,
        eyebrow: 'LANDMARK DISCOVERED',
        title: 'Giant Root Tunnel',
        subtitle: 'The Shadow Thicket',
      },
    ],
  },

  viewpoint_whispering_ravine: {
    id: 'viewpoint_whispering_ravine',
    name: 'Viewpoint — Whispering Ravine',
    durationSec: 6.0,
    fadeInSec: 0.4,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: WHISPERING_RAVINE_POS_3D.x - 10, y: 5.0, z: WHISPERING_RAVINE_POS_3D.z + 6 },
        target: { x: AQUEDUCT_POS_3D.x, y: 6.5, z: AQUEDUCT_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 6.0,
        position: { x: WHISPERING_RAVINE_POS_3D.x + 8, y: 7.2, z: WHISPERING_RAVINE_POS_3D.z + 5 },
        target: { x: AQUEDUCT_POS_3D.x, y: 6.0, z: AQUEDUCT_POS_3D.z },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_rav_1',
        startSec: 0.6,
        endSec: 5.2,
        speaker: 'Explorer',
        text: 'Looking up from the ravine floor, you can see how the Aqualiths bridged the entire gorge with five stone arches.',
      },
    ],
    audioCues: [{ id: 'vp_rav_aud', atSec: 0.1, action: 'forest_mystery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.8,
        eyebrow: 'PANORAMIC VIEWPOINT DISCOVERED',
        title: 'Whispering Ravine',
        subtitle: 'Beneath the Ancient Arches',
      },
    ],
  },

  viewpoint_aqueduct_overlook: {
    id: 'viewpoint_aqueduct_overlook',
    name: 'Viewpoint — Ancient Aqueduct Overlook',
    durationSec: 6.5,
    fadeInSec: 0.4,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: AQUEDUCT_OVERLOOK_POS_3D.x + 4, y: 9.2, z: AQUEDUCT_OVERLOOK_POS_3D.z + 5 },
        target: { x: AQUEDUCT_POS_3D.x, y: 6.8, z: AQUEDUCT_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 6.5,
        position: { x: AQUEDUCT_OVERLOOK_POS_3D.x - 2, y: 11.4, z: AQUEDUCT_OVERLOOK_POS_3D.z - 8 },
        target: { x: AQUEDUCT_POS_3D.x, y: 6.2, z: AQUEDUCT_POS_3D.z },
        easing: 'easeInOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_aq_ov_1',
        startSec: 0.6,
        endSec: 5.8,
        speaker: 'Explorer',
        text: 'The Whispering Aqueduct—its flume and maintenance chamber are still intact, waiting for the high-elevation valves to be realigned.',
      },
    ],
    audioCues: [{ id: 'vp_aq_ov_aud', atSec: 0.1, action: 'discovery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 4.0,
        eyebrow: 'PANORAMIC VIEWPOINT DISCOVERED',
        title: 'Ancient Aqueduct Overlook',
        subtitle: 'The Whispering Aqueduct',
      },
    ],
  },

  viewpoint_hidden_forest_cave: {
    id: 'viewpoint_hidden_forest_cave',
    name: 'Discovery — Hidden Forest Cave',
    durationSec: 5.5,
    fadeInSec: 0.4,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: SHADOW_CAVE_POS_3D.x - 6, y: 5.8, z: SHADOW_CAVE_POS_3D.z + 6 },
        target: { x: SHADOW_CAVE_POS_3D.x, y: 4.0, z: SHADOW_CAVE_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 5.5,
        position: { x: SHADOW_CAVE_POS_3D.x + 2, y: 5.2, z: SHADOW_CAVE_POS_3D.z + 5 },
        target: { x: SHADOW_CAVE_POS_3D.x, y: 4.2, z: SHADOW_CAVE_POS_3D.z - 2 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_sh_cave_1',
        startSec: 0.5,
        endSec: 4.8,
        speaker: 'Explorer',
        text: 'A spring grotto tucked into the mossy cliffside—this is the headwater feeding the Whispering Ravine.',
      },
    ],
    audioCues: [{ id: 'vp_sh_cave_aud', atSec: 0.1, action: 'discovery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.8,
        eyebrow: 'ARCHAEOLOGICAL SITE DISCOVERED',
        title: 'Hidden Forest Cave',
        subtitle: 'Headwaters of the Shadow Thicket',
      },
    ],
  },

  viewpoint_gateway_ancients: {
    id: 'viewpoint_gateway_ancients',
    name: 'Discovery — Gateway of Ancients',
    durationSec: 5.5,
    fadeInSec: 0.4,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: GATEWAY_ANCIENTS_POS_3D.x - 6, y: 6.2, z: GATEWAY_ANCIENTS_POS_3D.z - 12 },
        target: { x: GATEWAY_ANCIENTS_POS_3D.x, y: 4.5, z: GATEWAY_ANCIENTS_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 5.5,
        position: { x: GATEWAY_ANCIENTS_POS_3D.x + 5, y: 7.4, z: GATEWAY_ANCIENTS_POS_3D.z - 8 },
        target: { x: FORGOTTEN_STREETS_POS_3D.x, y: 3.0, z: FORGOTTEN_STREETS_POS_3D.z + 6 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_gw_1',
        startSec: 0.5,
        endSec: 4.8,
        speaker: 'Explorer',
        text: 'An entire Aqualith city hidden beneath the southern canopy—these twin arches mark the Gateway of Ancients.',
      },
    ],
    audioCues: [{ id: 'vp_gw_aud', atSec: 0.1, action: 'forest_mystery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.8,
        eyebrow: 'REGION DISCOVERED',
        title: 'The Forgotten Ruins',
        subtitle: 'Gateway of Ancients',
      },
    ],
  },

  viewpoint_forgotten_streets: {
    id: 'viewpoint_forgotten_streets',
    name: 'Discovery — Forgotten Streets',
    durationSec: 5.2,
    fadeInSec: 0.4,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: FORGOTTEN_STREETS_POS_3D.x - 5, y: 5.2, z: FORGOTTEN_STREETS_POS_3D.z - 8 },
        target: { x: FORGOTTEN_STREETS_POS_3D.x, y: 2.5, z: FORGOTTEN_STREETS_POS_3D.z + 6 },
        easing: 'linear',
      },
      {
        timeSec: 5.2,
        position: { x: FORGOTTEN_STREETS_POS_3D.x + 6, y: 6.0, z: FORGOTTEN_STREETS_POS_3D.z + 4 },
        target: { x: RESERVOIR_POS_3D.x, y: 3.2, z: RESERVOIR_POS_3D.z },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_str_1',
        startSec: 0.5,
        endSec: 4.5,
        speaker: 'Explorer',
        text: 'Paved stone avenues, collapsed dwellings, and courtyard walls—people lived beside these cisterns for centuries.',
      },
    ],
    audioCues: [{ id: 'vp_str_aud', atSec: 0.1, action: 'discovery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.6,
        eyebrow: 'LANDMARK DISCOVERED',
        title: 'The Forgotten Streets',
        subtitle: 'Sunken Cisterns of Sylva Prima',
      },
    ],
  },

  viewpoint_guardians_hall: {
    id: 'viewpoint_guardians_hall',
    name: 'Viewpoint — Hall of Ancient Guardians',
    durationSec: 6.0,
    fadeInSec: 0.4,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: GUARDIANS_HALL_POS_3D.x + 10, y: 6.5, z: GUARDIANS_HALL_POS_3D.z + 8 },
        target: { x: GUARDIANS_HALL_POS_3D.x, y: 4.2, z: GUARDIANS_HALL_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 6.0,
        position: { x: GUARDIANS_HALL_POS_3D.x - 9, y: 7.5, z: GUARDIANS_HALL_POS_3D.z + 7 },
        target: { x: GUARDIANS_HALL_POS_3D.x, y: 3.5, z: GUARDIANS_HALL_POS_3D.z - 2 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_grd_1',
        startSec: 0.6,
        endSec: 5.2,
        speaker: 'Explorer',
        text: 'Monolithic guardian pillars encircling a ceremonial plaza—the Aqualiths honored their water stewards here.',
      },
    ],
    audioCues: [{ id: 'vp_grd_aud', atSec: 0.1, action: 'forest_mystery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.8,
        eyebrow: 'MONUMENT DISCOVERED',
        title: 'Hall of Ancient Guardians',
        subtitle: 'The Forgotten Ruins',
      },
    ],
  },

  viewpoint_temple_currents: {
    id: 'viewpoint_temple_currents',
    name: 'Viewpoint — Temple of Currents',
    durationSec: 5.8,
    fadeInSec: 0.4,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: TEMPLE_CURRENTS_POS_3D.x - 9, y: 5.8, z: TEMPLE_CURRENTS_POS_3D.z - 8 },
        target: { x: TEMPLE_CURRENTS_POS_3D.x, y: 2.2, z: TEMPLE_CURRENTS_POS_3D.z + 2 },
        easing: 'linear',
      },
      {
        timeSec: 5.8,
        position: { x: TEMPLE_CURRENTS_POS_3D.x + 8, y: 6.5, z: TEMPLE_CURRENTS_POS_3D.z + 6 },
        target: { x: TEMPLE_CURRENTS_POS_3D.x - 2, y: 2.0, z: TEMPLE_CURRENTS_POS_3D.z },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_cur_1',
        startSec: 0.6,
        endSec: 5.0,
        speaker: 'Explorer',
        text: 'Stone channels and a distribution basin—the Temple of Currents still carries a trickle of mountain runoff.',
      },
    ],
    audioCues: [{ id: 'vp_cur_aud', atSec: 0.1, action: 'discovery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.8,
        eyebrow: 'HYDRAULIC SANCTUARY',
        title: 'Temple of Currents',
        subtitle: 'Eastern Water Distribution Wing',
      },
    ],
  },

  viewpoint_silent_reservoir: {
    id: 'viewpoint_silent_reservoir',
    name: 'Viewpoint — Silent Reservoir Entrance',
    durationSec: 6.0,
    fadeInSec: 0.4,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: RESERVOIR_POS_3D.x - 8, y: 6.5, z: RESERVOIR_POS_3D.z + 14 },
        target: { x: RESERVOIR_POS_3D.x, y: 2.6, z: RESERVOIR_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 6.0,
        position: { x: RESERVOIR_POS_3D.x + 9, y: 8.0, z: RESERVOIR_POS_3D.z - 12 },
        target: { x: RESERVOIR_POS_3D.x, y: 2.2, z: RESERVOIR_POS_3D.z },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_res_1',
        startSec: 0.6,
        endSec: 5.2,
        speaker: 'Explorer',
        text: 'The Silent Reservoir—six pillars surrounding a sealed subterranean vault. Its pressure conduits are still dormant.',
      },
    ],
    audioCues: [{ id: 'vp_res_aud', atSec: 0.1, action: 'forest_mystery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.8,
        eyebrow: 'AQUALITH CISTERN',
        title: 'The Silent Reservoir',
        subtitle: 'Subterranean Pressure Vault',
      },
    ],
  },

  viewpoint_lost_city_overlook: {
    id: 'viewpoint_lost_city_overlook',
    name: 'Viewpoint — Lost City Overlook',
    durationSec: 6.8,
    fadeInSec: 0.5,
    fadeOutSec: 0.6,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: LOST_CITY_OVERLOOK_POS_3D.x - 6, y: 12.2, z: LOST_CITY_OVERLOOK_POS_3D.z + 4 },
        target: { x: RESERVOIR_POS_3D.x, y: 3.0, z: RESERVOIR_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 3.5,
        position: { x: LOST_CITY_OVERLOOK_POS_3D.x + 8, y: 14.0, z: LOST_CITY_OVERLOOK_POS_3D.z - 2 },
        target: { x: FORGOTTEN_STREETS_POS_3D.x, y: 2.5, z: FORGOTTEN_STREETS_POS_3D.z },
        easing: 'easeInOut',
      },
      {
        timeSec: 6.8,
        position: { x: LOST_CITY_OVERLOOK_POS_3D.x, y: 11.8, z: LOST_CITY_OVERLOOK_POS_3D.z + 5 },
        target: { x: GUARDIANS_HALL_POS_3D.x + 12, y: 3.2, z: GUARDIANS_HALL_POS_3D.z - 10 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_city_ov_1',
        startSec: 0.6,
        endSec: 6.0,
        speaker: 'Explorer',
        text: 'From this ridge you can see the entire lost city—streets, guardian monoliths, and the Silent Reservoir reclaimed by the forest.',
      },
    ],
    audioCues: [{ id: 'vp_city_ov_aud', atSec: 0.1, action: 'discovery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.5,
        endSec: 4.2,
        eyebrow: 'PANORAMIC VIEWPOINT DISCOVERED',
        title: 'Lost City Overlook',
        subtitle: 'The Forgotten Ruins',
      },
    ],
  },

  viewpoint_ascending_wilds: {
    id: 'viewpoint_ascending_wilds',
    name: 'Discovery — The Ascending Wilds',
    durationSec: 5.2,
    fadeInSec: 0.4,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: ASCENDING_WILDS_POS_3D.x - 6, y: 11.5, z: ASCENDING_WILDS_POS_3D.z + 8 },
        target: { x: BRIDGE_OF_WINDS_POS_3D.x, y: 12.0, z: BRIDGE_OF_WINDS_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 5.2,
        position: { x: ASCENDING_WILDS_POS_3D.x + 4, y: 12.8, z: ASCENDING_WILDS_POS_3D.z - 5 },
        target: { x: CELESTIAL_OBSERVATORY_POS_3D.x, y: 18.0, z: CELESTIAL_OBSERVATORY_POS_3D.z },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_asc_1',
        startSec: 0.5,
        endSec: 4.5,
        speaker: 'Explorer',
        text: 'The air is cooler up here—the switchback trail climbs straight toward Cloudspire Ridge.',
      },
    ],
    audioCues: [{ id: 'vp_asc_aud', atSec: 0.1, action: 'forest_mystery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.6,
        eyebrow: 'REGION DISCOVERED',
        title: 'The Cloudspire Ridge',
        subtitle: 'The Ascending Wilds',
      },
    ],
  },

  viewpoint_bridge_of_winds: {
    id: 'viewpoint_bridge_of_winds',
    name: 'Discovery — The Bridge of Winds',
    durationSec: 5.5,
    fadeInSec: 0.4,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: BRIDGE_OF_WINDS_POS_3D.x - 9, y: 14.5, z: BRIDGE_OF_WINDS_POS_3D.z + 6 },
        target: { x: BRIDGE_OF_WINDS_POS_3D.x + 4, y: 11.0, z: BRIDGE_OF_WINDS_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 5.5,
        position: { x: BRIDGE_OF_WINDS_POS_3D.x + 8, y: 15.2, z: BRIDGE_OF_WINDS_POS_3D.z - 6 },
        target: { x: SKYFALL_CASCADE_POS_3D.x, y: 13.0, z: SKYFALL_CASCADE_POS_3D.z },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_brw_1',
        startSec: 0.5,
        endSec: 4.8,
        speaker: 'Explorer',
        text: 'A suspension bridge strung across the mountain gorge—and I can hear a massive waterfall just ahead.',
      },
    ],
    audioCues: [{ id: 'vp_brw_aud', atSec: 0.1, action: 'discovery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.6,
        eyebrow: 'LANDMARK DISCOVERED',
        title: 'The Bridge of Winds',
        subtitle: 'Cloudspire Mountain Ravine',
      },
    ],
  },

  viewpoint_skyfall_cascade: {
    id: 'viewpoint_skyfall_cascade',
    name: 'Viewpoint — The Skyfall Cascade',
    durationSec: 6.2,
    fadeInSec: 0.4,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: SKYFALL_CASCADE_POS_3D.x - 8, y: 14.5, z: SKYFALL_CASCADE_POS_3D.z + 10 },
        target: { x: SKYFALL_CASCADE_POS_3D.x, y: 15.5, z: SKYFALL_CASCADE_POS_3D.z - 7 },
        easing: 'linear',
      },
      {
        timeSec: 6.2,
        position: { x: SKYFALL_CASCADE_POS_3D.x + 9, y: 18.0, z: SKYFALL_CASCADE_POS_3D.z + 6 },
        target: { x: SKYFALL_CASCADE_POS_3D.x, y: 13.5, z: SKYFALL_CASCADE_POS_3D.z - 4 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_sky_1',
        startSec: 0.6,
        endSec: 5.4,
        speaker: 'Explorer',
        text: 'The Skyfall Cascade—alpine meltwater feeding the entire northern river system.',
      },
    ],
    audioCues: [{ id: 'vp_sky_aud', atSec: 0.1, action: 'discovery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.8,
        eyebrow: 'NATURAL WONDER DISCOVERED',
        title: 'The Skyfall Cascade',
        subtitle: 'Cloudspire Ridge',
      },
    ],
  },

  viewpoint_hollow_peak: {
    id: 'viewpoint_hollow_peak',
    name: 'Discovery — The Hollow Peak',
    durationSec: 5.4,
    fadeInSec: 0.4,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: HOLLOW_PEAK_POS_3D.x - 5, y: 17.5, z: HOLLOW_PEAK_POS_3D.z + 8 },
        target: { x: HOLLOW_PEAK_POS_3D.x, y: 15.5, z: HOLLOW_PEAK_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 5.4,
        position: { x: HOLLOW_PEAK_POS_3D.x + 4, y: 17.0, z: HOLLOW_PEAK_POS_3D.z + 6 },
        target: { x: HOLLOW_PEAK_POS_3D.x, y: 15.5, z: HOLLOW_PEAK_POS_3D.z - 2 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_hol_1',
        startSec: 0.5,
        endSec: 4.6,
        speaker: 'Explorer',
        text: 'A sheltered cave carved into the peak—Aqualith sky-charts are etched into the stela inside.',
      },
    ],
    audioCues: [{ id: 'vp_hol_aud', atSec: 0.1, action: 'forest_mystery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.6,
        eyebrow: 'CAVE GROTTO DISCOVERED',
        title: 'The Hollow Peak',
        subtitle: 'Eastern Alpine Ridge',
      },
    ],
  },

  viewpoint_celestial_observatory: {
    id: 'viewpoint_celestial_observatory',
    name: 'Viewpoint — The Celestial Observatory',
    durationSec: 6.2,
    fadeInSec: 0.4,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: CELESTIAL_OBSERVATORY_POS_3D.x - 10, y: 21.5, z: CELESTIAL_OBSERVATORY_POS_3D.z + 10 },
        target: { x: CELESTIAL_OBSERVATORY_POS_3D.x, y: 18.8, z: CELESTIAL_OBSERVATORY_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 6.2,
        position: { x: CELESTIAL_OBSERVATORY_POS_3D.x + 9, y: 22.5, z: CELESTIAL_OBSERVATORY_POS_3D.z - 8 },
        target: { x: CELESTIAL_OBSERVATORY_POS_3D.x, y: 18.5, z: CELESTIAL_OBSERVATORY_POS_3D.z },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_obs_1',
        startSec: 0.6,
        endSec: 5.4,
        speaker: 'Explorer',
        text: 'An ancient astronomical observatory—the Aqualiths aligned these rings with celestial cycles to predict the monsoon tides.',
      },
    ],
    audioCues: [{ id: 'vp_obs_aud', atSec: 0.1, action: 'discovery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.8,
        eyebrow: 'ANCIENT MONUMENT DISCOVERED',
        title: 'The Celestial Observatory',
        subtitle: 'Cloudspire Summit Terrace',
      },
    ],
  },

  viewpoint_crown_of_cloudspire: {
    id: 'viewpoint_crown_of_cloudspire',
    name: 'Panorama — The Crown of Cloudspire',
    durationSec: 7.5,
    fadeInSec: 0.5,
    fadeOutSec: 0.6,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: CROWN_OF_CLOUDSPIRE_POS_3D.x - 6, y: 24.5, z: CROWN_OF_CLOUDSPIRE_POS_3D.z - 4 },
        target: { x: 0, y: 6.0, z: -60 },
        easing: 'linear',
      },
      {
        timeSec: 3.8,
        position: { x: CROWN_OF_CLOUDSPIRE_POS_3D.x + 8, y: 26.5, z: CROWN_OF_CLOUDSPIRE_POS_3D.z - 2 },
        target: { x: 60, y: 4.0, z: 10 },
        easing: 'easeInOut',
      },
      {
        timeSec: 7.5,
        position: { x: CROWN_OF_CLOUDSPIRE_POS_3D.x, y: 24.0, z: CROWN_OF_CLOUDSPIRE_POS_3D.z + 4 },
        target: { x: -39, y: 4.0, z: 65 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_crn_1',
        startSec: 0.6,
        endSec: 6.6,
        speaker: 'Explorer',
        text: 'From the Crown of Cloudspire you can see the entire Forgotten Basin—from the Verdant Woods and Shadow Thicket to the Drowned Valley and Forgotten Ruins.',
      },
    ],
    audioCues: [{ id: 'vp_crn_aud', atSec: 0.1, action: 'forest_mystery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.5,
        endSec: 4.2,
        eyebrow: 'SUMMIT PANORAMA DISCOVERED',
        title: 'The Crown of Cloudspire',
        subtitle: 'Highest Peak of the Lost Basin',
      },
    ],
  },

  viewpoint_forbidden_threshold: {
    id: 'viewpoint_forbidden_threshold',
    name: 'Abyssal Wilds — Forbidden Threshold',
    durationSec: 5.5,
    fadeInSec: 0.5,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: FORBIDDEN_THRESHOLD_POS_3D.x - 5, y: 5.8, z: FORBIDDEN_THRESHOLD_POS_3D.z - 12 },
        target: { x: FORBIDDEN_THRESHOLD_POS_3D.x, y: 4.2, z: FORBIDDEN_THRESHOLD_POS_3D.z + 2 },
        easing: 'linear',
      },
      {
        timeSec: 5.5,
        position: { x: FORBIDDEN_THRESHOLD_POS_3D.x + 5, y: 6.4, z: FORBIDDEN_THRESHOLD_POS_3D.z - 8 },
        target: { x: FORBIDDEN_THRESHOLD_POS_3D.x, y: 4.0, z: FORBIDDEN_THRESHOLD_POS_3D.z + 10 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_ft_1',
        startSec: 0.6,
        endSec: 4.8,
        speaker: 'Explorer',
        text: 'Twin basalt obelisks guard the southern descent—beyond this arch lie the Abyssal Wilds.',
      },
    ],
    audioCues: [{ id: 'vp_ft_aud', atSec: 0.1, action: 'forest_mystery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.4,
        eyebrow: 'REGION DISCOVERED',
        title: 'The Forbidden Threshold',
        subtitle: 'Gateway to The Abyssal Wilds',
      },
    ],
  },

  viewpoint_eternal_grove: {
    id: 'viewpoint_eternal_grove',
    name: 'Abyssal Wilds — Eternal Grove',
    durationSec: 5.5,
    fadeInSec: 0.5,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: ETERNAL_GROVE_POS_3D.x - 8, y: 4.8, z: ETERNAL_GROVE_POS_3D.z - 10 },
        target: { x: ETERNAL_GROVE_POS_3D.x, y: 3.2, z: ETERNAL_GROVE_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 5.5,
        position: { x: ETERNAL_GROVE_POS_3D.x + 7, y: 5.5, z: ETERNAL_GROVE_POS_3D.z - 7 },
        target: { x: ETERNAL_GROVE_POS_3D.x, y: 3.0, z: ETERNAL_GROVE_POS_3D.z + 2 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_eg_1',
        startSec: 0.6,
        endSec: 4.8,
        speaker: 'Explorer',
        text: 'Ancient oaks weave their roots around emerald shrine lanterns in the Eternal Grove.',
      },
    ],
    audioCues: [{ id: 'vp_eg_aud', atSec: 0.1, action: 'discovery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.4,
        eyebrow: 'SANCTUARY CLEARING',
        title: 'The Eternal Grove',
        subtitle: 'Primeval Canopy of the South',
      },
    ],
  },

  viewpoint_hollow_labyrinth: {
    id: 'viewpoint_hollow_labyrinth',
    name: 'Abyssal Wilds — Hollow Labyrinth',
    durationSec: 5.8,
    fadeInSec: 0.5,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: HOLLOW_LABYRINTH_POS_3D.x - 9, y: 6.8, z: HOLLOW_LABYRINTH_POS_3D.z - 11 },
        target: { x: HOLLOW_LABYRINTH_POS_3D.x, y: 2.8, z: HOLLOW_LABYRINTH_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 5.8,
        position: { x: HOLLOW_LABYRINTH_POS_3D.x + 8, y: 7.4, z: HOLLOW_LABYRINTH_POS_3D.z - 8 },
        target: { x: HOLLOW_LABYRINTH_POS_3D.x, y: 2.6, z: HOLLOW_LABYRINTH_POS_3D.z },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_hl_1',
        startSec: 0.6,
        endSec: 5.0,
        speaker: 'Explorer',
        text: 'Concentric stone walls wind inward toward a sunken hydraulic compass dais.',
      },
    ],
    audioCues: [{ id: 'vp_hl_aud', atSec: 0.1, action: 'discovery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.4,
        eyebrow: 'ANCIENT MAZE DISCOVERED',
        title: 'The Hollow Labyrinth',
        subtitle: 'Trial of the Sanctuary Keepers',
      },
    ],
  },

  viewpoint_blackwater_basin: {
    id: 'viewpoint_blackwater_basin',
    name: 'Abyssal Wilds — Blackwater Basin',
    durationSec: 6.0,
    fadeInSec: 0.5,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: BLACKWATER_BASIN_POS_3D.x - 10, y: 4.5, z: BLACKWATER_BASIN_POS_3D.z - 12 },
        target: { x: BLACKWATER_BASIN_POS_3D.x, y: 1.0, z: BLACKWATER_BASIN_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 6.0,
        position: { x: BLACKWATER_BASIN_POS_3D.x + 11, y: 5.2, z: BLACKWATER_BASIN_POS_3D.z - 9 },
        target: { x: BLACKWATER_BASIN_POS_3D.x, y: 1.0, z: BLACKWATER_BASIN_POS_3D.z + 2 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_bb_1',
        startSec: 0.6,
        endSec: 5.2,
        speaker: 'Explorer',
        text: 'Still, dark water gathers around submerged Aqualith columns in the Blackwater Basin.',
      },
    ],
    audioCues: [{ id: 'vp_bb_aud', atSec: 0.1, action: 'discovery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.4,
        eyebrow: 'SUNKEN LAGOON DISCOVERED',
        title: 'The Blackwater Basin',
        subtitle: 'Southern Watershed Sump',
      },
    ],
  },

  viewpoint_monolith_echoes: {
    id: 'viewpoint_monolith_echoes',
    name: 'Abyssal Wilds — Monolith of Echoes',
    durationSec: 6.0,
    fadeInSec: 0.5,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: MONOLITH_ECHOES_POS_3D.x - 9, y: 6.4, z: MONOLITH_ECHOES_POS_3D.z - 11 },
        target: { x: MONOLITH_ECHOES_POS_3D.x, y: 7.5, z: MONOLITH_ECHOES_POS_3D.z },
        easing: 'linear',
      },
      {
        timeSec: 6.0,
        position: { x: MONOLITH_ECHOES_POS_3D.x + 9, y: 8.2, z: MONOLITH_ECHOES_POS_3D.z - 9 },
        target: { x: MONOLITH_ECHOES_POS_3D.x, y: 6.8, z: MONOLITH_ECHOES_POS_3D.z },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_me_1',
        startSec: 0.6,
        endSec: 5.2,
        speaker: 'Explorer',
        text: 'Cyan hydraulic runes pulse along this basalt obelisk—an acoustic relay for the deep conduits.',
      },
    ],
    audioCues: [{ id: 'vp_me_aud', atSec: 0.1, action: 'discovery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.4,
        eyebrow: 'RELIC MONUMENT DISCOVERED',
        title: 'The Monolith of Echoes',
        subtitle: 'Basalt Resonance Spire',
      },
    ],
  },

  viewpoint_forgotten_catacombs: {
    id: 'viewpoint_forgotten_catacombs',
    name: 'Abyssal Wilds — Forgotten Catacombs',
    durationSec: 5.8,
    fadeInSec: 0.5,
    fadeOutSec: 0.5,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: FORGOTTEN_CATACOMBS_POS_3D.x - 8, y: 5.0, z: FORGOTTEN_CATACOMBS_POS_3D.z - 11 },
        target: { x: FORGOTTEN_CATACOMBS_POS_3D.x, y: 3.4, z: FORGOTTEN_CATACOMBS_POS_3D.z + 2 },
        easing: 'linear',
      },
      {
        timeSec: 5.8,
        position: { x: FORGOTTEN_CATACOMBS_POS_3D.x + 7, y: 5.4, z: FORGOTTEN_CATACOMBS_POS_3D.z - 8 },
        target: { x: FORGOTTEN_CATACOMBS_POS_3D.x, y: 3.2, z: FORGOTTEN_CATACOMBS_POS_3D.z + 3 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_fc_1',
        startSec: 0.6,
        endSec: 5.0,
        speaker: 'Explorer',
        text: 'Amber braziers still burn beside the sealed entrance of the Forgotten Catacombs.',
      },
    ],
    audioCues: [{ id: 'vp_fc_aud', atSec: 0.1, action: 'discovery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.4,
        endSec: 3.4,
        eyebrow: 'SUBTERRANEAN VAULT',
        title: 'The Forgotten Catacombs',
        subtitle: 'Archive of the Great Silence',
      },
    ],
  },

  viewpoint_last_sanctuary: {
    id: 'viewpoint_last_sanctuary',
    name: 'Abyssal Wilds — The Last Sanctuary',
    durationSec: 7.2,
    fadeInSec: 0.5,
    fadeOutSec: 0.6,
    skippable: true,
    keyframes: [
      {
        timeSec: 0.0,
        position: { x: LAST_SANCTUARY_POS_3D.x - 10, y: 9.2, z: LAST_SANCTUARY_POS_3D.z - 16 },
        target: { x: LAST_SANCTUARY_POS_3D.x, y: 8.0, z: LAST_SANCTUARY_POS_3D.z + 4 },
        easing: 'linear',
      },
      {
        timeSec: 3.6,
        position: { x: LAST_SANCTUARY_POS_3D.x + 10, y: 10.8, z: LAST_SANCTUARY_POS_3D.z - 12 },
        target: { x: LAST_SANCTUARY_POS_3D.x, y: 7.8, z: LAST_SANCTUARY_POS_3D.z + 4 },
        easing: 'easeInOut',
      },
      {
        timeSec: 7.2,
        position: { x: LAST_SANCTUARY_POS_3D.x, y: 11.5, z: LAST_SANCTUARY_POS_3D.z - 4 },
        target: { x: -45, y: 3.5, z: 90 },
        easing: 'easeOut',
      },
    ],
    subtitles: [
      {
        id: 'vp_ls_1',
        startSec: 0.6,
        endSec: 6.4,
        speaker: 'Explorer',
        text: 'The Last Sanctuary stands intact beneath the primeval canopy—its sealed bronze doors await the full awakening of the basin.',
      },
    ],
    audioCues: [{ id: 'vp_ls_aud', atSec: 0.1, action: 'forest_mystery' }],
    animationEvents: [],
    titleBanners: [
      {
        startSec: 0.5,
        endSec: 4.2,
        eyebrow: 'SOUTHERN CITADEL DISCOVERED',
        title: 'The Last Sanctuary',
        subtitle: 'Heart of The Abyssal Wilds',
      },
    ],
  },
}
