import type { Location } from '../types/game'

export const locations: Location[] = [
  {
    id: 1,
    name: 'The Sunken Gate',
    description:
      'An ancient megalithic entrance lies submerged beneath the roots and river shallows of the Verdant Woods.',
    objective:
      'Align the ancient stone channel valves and awaken the Sunken Water Gate.',
    unlocked: true,
  },
  {
    id: 2,
    name: 'The Whispering Aqueduct',
    description:
      'A forgotten network of arched stone channels winds above the tangled Shadow Thicket gorge.',
    objective:
      'Scale the root ladders, bridge the channel gorge, and restore the mountain snowmelt flow.',
    unlocked: false,
  },
  {
    id: 3,
    name: 'The Silent Reservoir',
    description:
      'A cavernous subterranean basin carved into bedrock beneath the collapsed temple arches.',
    objective:
      'Calibrate the master pressure conduits and awaken the subterranean reservoir.',
    unlocked: false,
  },
  {
    id: 4,
    name: 'The Primordial Sanctuary',
    description:
      'The sacred cradle of TIDELINE where the ancient world’s master aquifer once flowed eternal.',
    objective:
      'Align the master nexus matrix and awaken the Mother Well of the forgotten forest.',
    unlocked: false,
  },
]
