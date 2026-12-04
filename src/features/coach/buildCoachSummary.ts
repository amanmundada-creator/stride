// The ONLY place that assembles data for the Claude coach note. It reads goals,
// daily steps and the streak. It never touches the journal, weekly reflections
// or mood, and everything passes through validateSummary's allow-list.
import { db } from '../../db/schema'
import { validateSummary, type CoachPurpose, type CoachSummary } from '../../ai/coachNote'
import { addDays, fromKey, todayKey, weekKey } from '../../shared/dates'
import { streakFromGoals } from '../streaks/useStreak'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export async function buildCoachSummary(purpose: CoachPurpose, today = todayKey()): Promise<CoachSummary | null> {
  const [goals, steps] = await Promise.all([db.yearlyGoals.orderBy('createdAt').toArray(), db.dailyGoals.toArray()])
  if (!goals.length) return null
  const from = addDays(today, -14)
  const prevFrom = addDays(today, -28)
  const last = steps.filter((s) => s.date >= from && s.date < today)
  const prev = steps.filter((s) => s.date >= prevFrom && s.date < from)
  const done = (xs: typeof steps) => xs.filter((s) => s.completedAt).length
  const byWeekday = DAYS.map((day, i) => {
    const d = last.filter((s) => (fromKey(s.date).getDay() + 6) % 7 === i)
    return { day, planned: d.length, done: done(d) }
  })
  const streak = streakFromGoals(steps, today)
  return validateSummary({
    purpose,
    goals: goals.slice(0, 12).map((g) => {
      const mine = last.filter((s) => s.yearlyGoalId === g.id)
      return { title: g.title, category: g.category, weeklySteps: g.weeklySteps, planned14: mine.length, done14: done(mine) }
    }),
    last14: { planned: last.length, done: done(last), prevPlanned: prev.length, prevDone: done(prev), byWeekday },
    streak: { current: streak.current, longest: streak.longest, restDayUsedThisWeek: streak.frozenDays.some((d) => weekKey(d) === weekKey(today)) },
  })
}
