export type QuestState = 'locked' | 'discovered' | 'available' | 'active' | 'completed'

export interface QuestObjective {
  id: string
  description: string
  isCompleted: boolean
  targetSiteId: string
}

export interface QuestReward {
  xp: number
  relicName: string
  relicDescription: string
}

export interface Quest {
  id: string
  locationId: number
  siteId: string
  title: string
  category: 'Main Story' | 'Hydraulic Restoration' | 'Ancient Mystery'
  difficulty: 'Novice' | 'Adept' | 'Master'
  regionName: string
  summary: string
  lore: string
  state: QuestState
  objectives: QuestObjective[]
  rewards: QuestReward | null
}

