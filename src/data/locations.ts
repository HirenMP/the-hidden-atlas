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
    name: 'The Forbidden Threshold',
    description:
      'Follow the restored Reservoir’s southern overflow to the wardens’ stations in the Abyssal Wilds.',
    objective:
      'Survey the root feed and the emergency spill, then test the Sentinel Bypass.',
    unlocked: false,
  },
  {
    id: 5,
    name: 'The Last Sanctuary',
    description: 'The Warden’s Transit Order leads to the Forgotten Catacombs and the sealed Sanctuary doors.',
    objective: 'Follow the Warden’s Transit Order to the Forgotten Catacombs.',
    unlocked: false,
  },
  {
    id: 6,
    name: 'Convergence of the Basin',
    description: 'The Sanctuary Counterseal opens the approach to the final controls.',
    objective: 'Inspect the three safe outlets and sealed return beyond the service gate.',
    unlocked: false,
  },
]
