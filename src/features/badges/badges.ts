// Levels and badges reward showing up, not perfect days. Points come from
// days you did at least one step, journal days, focus sessions, finished
// routines and days you logged a habit. Missing a day never takes points away.
import type { StreakState } from '../streaks/streaks'

export interface BadgeInput {
  streak: StreakState
  journalDays: number
  focusSessions: number
  morningRoutines: number
  routinesDone: number
  habitDays: number
  weeklyReviews: number
  anyStepDone: boolean
}

export interface Badge { id: string; title: string; detail: string; earned: boolean; progress?: [number, number] }

export const LEVELS = [
  { at: 0, name: 'Starter' },
  { at: 15, name: 'Steady' },
  { at: 50, name: 'Committed' },
  { at: 120, name: 'Grounded' },
  { at: 220, name: 'Seasoned' },
  { at: 350, name: 'Strong' },
  { at: 500, name: 'Unshakeable' },
]

export function points(i: BadgeInput): number {
  return i.streak.totalKept + i.journalDays + i.focusSessions + i.routinesDone + i.habitDays + i.weeklyReviews * 3
}

export function levelFor(p: number) {
  let idx = 0
  LEVELS.forEach((l, i) => { if (p >= l.at) idx = i })
  const next = LEVELS[idx + 1]
  return { level: idx + 1, name: LEVELS[idx]!.name, points: p, next: next ? { name: next.name, at: next.at, toGo: next.at - p } : null }
}

const count = (n: number, target: number): Pick<Badge, 'earned' | 'progress'> => ({ earned: n >= target, progress: [Math.min(n, target), target] })

export function computeBadges(i: BadgeInput): Badge[] {
  const s = i.streak
  return [
    { id: 'first_step', title: 'First step', detail: 'Finished your first daily step.', earned: i.anyStepDone },
    { id: 'seven_days', title: 'Seven days', detail: 'Showed up on 7 days. They don’t have to be in a row.', ...count(s.totalKept, 7) },
    { id: 'thirty_days', title: 'Thirty days', detail: 'Showed up on 30 days, in a row or not.', ...count(s.totalKept, 30) },
    { id: 'hundred_days', title: 'Hundred days', detail: 'Showed up on 100 days. Gaps are fine.', ...count(s.totalKept, 100) },
    { id: 'two_weeks', title: 'Two steady weeks', detail: 'A 14-day streak (freezes count).', ...count(s.longest, 14) },
    { id: 'comeback', title: 'Comeback', detail: 'Started again after a break and kept going for 3 days.', earned: s.lastReset !== null && s.current >= 3 },
    { id: 'freeze', title: 'Well rested', detail: 'Used a weekly freeze and kept your streak going.', earned: s.frozenDays.length > 0 },
    { id: 'reflector', title: 'Reflector', detail: 'Wrote in your journal on 10 days.', ...count(i.journalDays, 10) },
    { id: 'focus', title: 'Deep focus', detail: 'Finished 10 focus sessions.', ...count(i.focusSessions, 10) },
    { id: 'mornings', title: 'Good mornings', detail: 'Finished your morning routine 7 times.', ...count(i.morningRoutines, 7) },
    { id: 'month_mornings', title: 'Month of mornings', detail: 'Finished your morning routine 30 times.', ...count(i.morningRoutines, 30) },
    { id: 'habits', title: 'Habit keeper', detail: 'Logged your habits on 7 days.', ...count(i.habitDays, 7) },
    { id: 'reviewer', title: 'Looking back', detail: 'Did 2 weekly reviews.', ...count(i.weeklyReviews, 2) },
  ]
}
