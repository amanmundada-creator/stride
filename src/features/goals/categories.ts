import type { GoalCategory } from '../../shared/types'

export interface CategoryMeta {
  label: string
  blurb: string
  titlePlaceholder: string
  stepPlaceholder: string
  hoursQuestion: string
  hoursDefault: number
  askHours: boolean
}

export const CATEGORIES: Record<GoalCategory, CategoryMeta> = {
  fitness: { label: 'Fitness', blurb: 'Run, play, lift, move more', titlePlaceholder: 'Run 5K without stopping', stepPlaceholder: '20 min easy run', hoursQuestion: 'How many hours a week can you give it?', hoursDefault: 3, askHours: true },
  study: { label: 'Study', blurb: 'Boards, entrance exams, a subject', titlePlaceholder: 'Score 90%+ in boards', stepPlaceholder: '1 hour on organic chemistry', hoursQuestion: 'How many hours of self-study a week, realistically?', hoursDefault: 10, askHours: true },
  sleep: { label: 'Sleep', blurb: 'A steadier bedtime and mornings', titlePlaceholder: 'In bed by 11 pm', stepPlaceholder: 'Phone out of reach by 10:30', hoursQuestion: '', hoursDefault: 0, askHours: false },
  diet: { label: 'Food habits', blurb: 'Regular meals, more fruit, less fizzy', titlePlaceholder: 'Eat fruit every day', stepPlaceholder: 'Fruit with breakfast', hoursQuestion: '', hoursDefault: 0, askHours: false },
  skill: { label: 'Skill', blurb: 'Music, code, art, a language', titlePlaceholder: 'Play 5 songs on guitar', stepPlaceholder: 'Practise chord changes 20 min', hoursQuestion: 'How many hours a week can you practise?', hoursDefault: 3, askHours: true },
  custom: { label: 'Something else', blurb: 'Your own goal', titlePlaceholder: 'Read 12 books', stepPlaceholder: 'Read 20 pages', hoursQuestion: 'How many hours a week will it take?', hoursDefault: 2, askHours: true },
}

export const CATEGORY_ORDER: GoalCategory[] = ['fitness', 'study', 'sleep', 'diet', 'skill', 'custom']
