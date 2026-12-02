// "Year in review" numbers. Pure functions over local data. Nothing here reads journal text.
import { addDays, daysBetween, fromKey } from '../../shared/dates'
import type { DailyGoal, DateKey, MoodEntry, MoodLevel, YearlyGoal } from '../../shared/types'
import { computeStreak, MIN_DONE_TO_KEEP_DAY } from '../streaks/streaks'

export interface ReviewInput {
  dailyGoals: DailyGoal[]
  moods: MoodEntry[]
  goals: YearlyGoal[]
  journalDates: DateKey[]
  today: DateKey
}

export interface WeekMood { weekStart: DateKey; avg: number; count: number }
export interface WeekdayRate { day: string; dayLong: string; rate: number; done: number; planned: number }
export interface GoalRate { goalId: string; title: string; done: number; planned: number; rate: number }
export interface BestDay { date: DateKey; done: number; mood?: MoodLevel }

export interface Review {
  since: DateKey | null
  daysTracked: number
  daysShownUp: number
  longestStreak: number
  stepsDone: number
  stepsPlanned: number
  completionRate: number
  fullDays: number
  entriesWritten: number
  moodCheckIns: number
  moodWeekly: WeekMood[]
  moodCounts: Record<MoodLevel, number>
  /** Average mood on days with all three steps done vs other days. Null if too few days to say. */
  moodFullVsOther: { full: number; other: number } | null
  weekday: WeekdayRate[]
  perGoal: GoalRate[]
  bestDays: BestDay[]
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const WEEKDAYS_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length

export function mondayOf(date: DateKey): DateKey {
  return addDays(date, -((fromKey(date).getDay() + 6) % 7))
}

export function computeReview({ dailyGoals, moods, goals, journalDates, today }: ReviewInput): Review {
  const yearAgo = addDays(today, -364)
  const steps = dailyGoals.filter((g) => g.date <= today && g.date >= yearAgo)
  const moodsIn = moods.filter((m) => m.date <= today && m.date >= yearAgo)

  const byDay = new Map<DateKey, { planned: number; done: number }>()
  for (const g of steps) {
    const d = byDay.get(g.date) ?? { planned: 0, done: 0 }
    d.planned++
    if (g.completedAt) d.done++
    byDay.set(g.date, d)
  }
  const dates = [...byDay.keys()].sort()
  const since = dates[0] ?? moodsIn.map((m) => m.date).sort()[0] ?? null
  const kept = new Set(dates.filter((d) => byDay.get(d)!.done >= MIN_DONE_TO_KEEP_DAY))
  const streak = computeStreak({ keptDays: kept, startDate: dates[0] ?? null, today })

  const stepsDone = steps.filter((g) => g.completedAt).length
  // Today is still in progress, so it doesn't count against the completion rate.
  const plannedPast = steps.filter((g) => g.date < today).length
  const donePast = steps.filter((g) => g.date < today && g.completedAt).length
  const fullDaySet = new Set(dates.filter((d) => byDay.get(d)!.done >= 3))

  // Mood by Monday-start week.
  const weeks = new Map<DateKey, number[]>()
  for (const m of moodsIn) {
    const w = mondayOf(m.date)
    weeks.set(w, [...(weeks.get(w) ?? []), m.level])
  }
  const moodWeekly = [...weeks.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([weekStart, ls]) => ({ weekStart, avg: avg(ls), count: ls.length }))

  const moodCounts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as Record<MoodLevel, number>
  moodsIn.forEach((m) => moodCounts[m.level]++)

  const full: number[] = []
  const other: number[] = []
  for (const m of moodsIn) {
    if (m.date === today || !byDay.has(m.date)) continue
    ;(fullDaySet.has(m.date) ? full : other).push(m.level)
  }
  const moodFullVsOther = full.length >= 3 && other.length >= 3 ? { full: avg(full), other: avg(other) } : null

  const wk = WEEKDAYS.map((day, i) => ({ day, dayLong: WEEKDAYS_LONG[i]!, rate: 0, done: 0, planned: 0 }))
  for (const g of steps) {
    if (g.date >= today) continue
    const w = wk[(fromKey(g.date).getDay() + 6) % 7]!
    w.planned++
    if (g.completedAt) w.done++
  }
  wk.forEach((w) => (w.rate = w.planned ? w.done / w.planned : 0))

  const perGoal = goals.map((goal) => {
    const mine = steps.filter((s) => s.yearlyGoalId === goal.id && s.date < today)
    const done = mine.filter((s) => s.completedAt).length
    return { goalId: goal.id, title: goal.title, done, planned: mine.length, rate: mine.length ? done / mine.length : 0 }
  })

  const moodByDate = new Map(moodsIn.map((m) => [m.date, m.level]))
  const bestDays = dates
    .filter((d) => byDay.get(d)!.done >= 3)
    .map((date) => ({ date, done: byDay.get(date)!.done, mood: moodByDate.get(date) }))
    .sort((a, b) => (b.mood ?? 0) - (a.mood ?? 0) || b.date.localeCompare(a.date))
    .slice(0, 3)

  return {
    since,
    daysTracked: since ? daysBetween(since, today) + 1 : 0,
    daysShownUp: streak.totalKept,
    longestStreak: streak.longest,
    stepsDone,
    stepsPlanned: steps.length,
    completionRate: plannedPast ? donePast / plannedPast : 0,
    fullDays: fullDaySet.size,
    entriesWritten: new Set(journalDates.filter((d) => d >= yearAgo && d <= today)).size,
    moodCheckIns: moodsIn.length,
    moodWeekly,
    moodCounts,
    moodFullVsOther,
    weekday: wk,
    perGoal,
    bestDays,
  }
}

