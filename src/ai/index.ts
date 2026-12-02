// The AI coach is built in Phase 3. The input type is fixed now so the boundary
// exists from day one: the coach only ever receives goal data, completion data,
// and (if the user allows it) mood scores. See tsconfig.ai.json and eslint.config.js.
import type { DailyGoal, Milestone, MoodEntry, YearlyGoal } from '../shared/types'

export interface CoachInput {
  goals: YearlyGoal[]
  milestones: Milestone[]
  completions: DailyGoal[]
  /** Present only when the user has switched on "Let the coach see my mood". */
  moods?: MoodEntry[]
}
