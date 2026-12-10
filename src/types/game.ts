export type Screen =
  | 'home'
  | 'map'
  | 'location'
  | 'briefing'
  | 'puzzle'
  | 'world'
  | 'temple'
  | 'aqueduct_temple'

export interface Location {
  id: number
  name: string
  description: string
  objective: string
  unlocked: boolean
  levelId?: string
}

export interface ForestSite {
  id: string
  locationId: number
  name: string
  regionName: string
  coordinates: string
  worldPosition: { x: number; y: number }
  discoveryRadius: number
  interactionRadius: number
  type: 'gate' | 'aqueduct' | 'reservoir' | 'sanctuary'
  status: 'hidden' | 'discovered' | 'restored'
  title: string
  lore: string
  objective: string
  rewards: {
    xp: number
    relicName: string
    relicDescription: string
  }
}


export interface PlayerExplorerState {
  x: number
  y: number
  facing: 'north' | 'south' | 'east' | 'west'
  xp: number
  level: number
  relics: string[]
  completedSiteIds: string[]
  stamina?: number
}
