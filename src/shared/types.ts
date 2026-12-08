// Domain types the AI layer is allowed to see. Nothing in here may describe
// journal content. Journal types live in src/journal/types.ts on purpose.

export type DateKey = string // local date, YYYY-MM-DD

export type GoalCategory = 'fitness' | 'study' | 'sleep' | 'diet' | 'skill' | 'custom'

export type CurrentLevel = 'beginner' | 'some' | 'regular'
export type PastAttempts = 'never' | 'tried_stopped' | 'ongoing'

export interface GoalAnswers {
  currentLevel: CurrentLevel
  hoursPerWeek: number
  pastAttempts: PastAttempts
}

export interface YearlyGoal {
  id: string
  category: GoalCategory
  title: string
  answers: GoalAnswers
  /** Expected linked daily steps per week; the yearly total is weeklySteps × 52. */
  weeklySteps: number
  startDate: DateKey
  createdAt: number
}

export interface Milestone {
  id: string
  goalId: string
  monthIndex: number // 0..11, counted from the goal's start month
  monthStart: DateKey
  title: string
  detail: string
  metricLabel: string
  metricValue: number
}

export interface DailyGoal {
  id: string
  date: DateKey
  /** The yearly goal this step moves forward, or "" for a step that stands on its own. */
  yearlyGoalId: string
  title: string
  order: number // 0, 1, 2
  source: 'user' | 'ai'
  completedAt?: number
}

export type MoodLevel = 1 | 2 | 3 | 4 | 5

export interface MoodEntry {
  id: string
  date: DateKey
  level: MoodLevel
  at: number
}
