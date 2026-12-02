// Everything the coach can see and say. Only goal data, completion data, the
// coach's own approved preferences, and (if allowed) mood scores. Never journal text.
import type { DailyGoal, DateKey, Milestone, MoodEntry, YearlyGoal } from '../shared/types'

export interface CoachPreferences {
  /** Days the user agreed not to plan a goal on (0 = Monday). */
  avoidDays: { goalId: string; weekday: number }[]
  /** Goals the user asked the coach to suggest steps for. */
  focusGoalIds: string[]
  /** The user accepted a lighter week. */
  lighter: boolean
}

export interface CoachInput {
  goals: YearlyGoal[]
  milestones: Milestone[]
  completions: DailyGoal[]
  /** Present only when the user has switched on "Let the coach see my mood scores". */
  moods?: MoodEntry[]
  preferences?: CoachPreferences
}

export type SuggestionPayload =
  | { kind: 'raise' | 'ease'; goalId: string; monthIndex: number; from: number; to: number; metricLabel: string }
  | { kind: 'add_step'; goalId: string }
  | { kind: 'move_reminder'; reminder: 'morning'; time: string }
  | { kind: 'avoid_day'; goalId: string; weekday: number; betterWeekday: number }
  | { kind: 'lighter_week' }

export type SuggestionKind = SuggestionPayload['kind']

export interface Suggestion {
  id: string
  weekKey: string
  kind: SuggestionKind
  goalId?: string
  /** The question, e.g. "Raise this month to 66 min a week?" */
  title: string
  detail: string
  /** Plain-language "Why am I seeing this?" built from the user's own data. */
  why: string
  evidence: string[]
  payload: SuggestionPayload
}

export interface DailySuggestion {
  yearlyGoalId: string
  title: string
  why: string
}

export interface DayDraft {
  date: DateKey
  items: DailySuggestion[]
}

export interface GoalPlan {
  goalId: string
  headline: string
  stepsPerWeek: number
  minutesPerStep: number | null
  bestDays: string[]
  bestDaysFromHistory: boolean
  thisMonth: { title: string; detail: string } | null
  nextMonth: { title: string } | null
  tips: string[]
  howBuilt: string[]
}

export interface AiCoach {
  readonly id: string
  readonly label: string
  plan(input: CoachInput, goalId: string, today: DateKey): Promise<GoalPlan>
  weekly(input: CoachInput, today: DateKey): Promise<Suggestion[]>
  daily(input: CoachInput, forDate: DateKey): Promise<DailySuggestion[]>
  /** Three steps for each day of the week starting `weekStart` (a Monday). */
  weekDraft(input: CoachInput, weekStart: DateKey): Promise<DayDraft[]>
}
