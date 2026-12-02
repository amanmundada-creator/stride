import data from '../../content/resources.json'
import type { GoalCategory, YearlyGoal } from '../../shared/types'
import type { DateKey } from '../../shared/types'
import { rampMonths, stageFor, type Stage } from '../goals/milestones'
import { currentMonthIndex } from '../goals/goalsRepo'

export type ResourceCategory = 'fitness' | 'study' | 'sleep' | 'diet' | 'skill' | 'habits'
export interface Resource {
  id: string
  category: ResourceCategory
  stage: Stage | 'any'
  health: boolean
  minutes: number
  title: string
  body: string
}

export const RESOURCES = data as Resource[]

export const RESOURCE_CATEGORY_LABEL: Record<ResourceCategory, string> = {
  fitness: 'Fitness', study: 'Study', sleep: 'Sleep', diet: 'Food habits', skill: 'Skills', habits: 'Habits',
}

const toResourceCategory = (c: GoalCategory): ResourceCategory => (c === 'custom' ? 'habits' : c)

export function goalStage(goal: YearlyGoal, today: DateKey): Stage {
  return stageFor(currentMonthIndex(goal.startDate, today), rampMonths(goal.answers))
}

/** Up to `n` reads for this goal: same category and current stage first, then "any stage", then general habits. */
export function matchResources(goal: YearlyGoal, today: DateKey, n = 3): Resource[] {
  const cat = toResourceCategory(goal.category)
  const stage = goalStage(goal, today)
  const score = (r: Resource) =>
    (r.category === cat ? 10 : r.category === 'habits' ? 2 : 0) + (r.stage === stage ? 5 : r.stage === 'any' ? 3 : 0)
  return RESOURCES.filter((r) => score(r) >= 10 || (r.category === 'habits' && score(r) >= 5))
    .sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id))
    .slice(0, n)
}
