// Pure helpers the coaches use to read completion data.
import { addDays, fromKey } from '../shared/dates'
import type { DailyGoal, DateKey, Milestone, YearlyGoal } from '../shared/types'

export const WEEKDAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
export const WEEKDAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const weekdayOf = (d: DateKey) => (fromKey(d).getDay() + 6) % 7

export function inRange(steps: DailyGoal[], from: DateKey, to: DateKey) {
  return steps.filter((s) => s.date >= from && s.date <= to)
}

/** The seven full days before `today`. */
export function lastWeek(steps: DailyGoal[], today: DateKey) {
  return inRange(steps, addDays(today, -7), addDays(today, -1))
}

export function rate(steps: DailyGoal[]) {
  const done = steps.filter((s) => s.completedAt).length
  return { done, planned: steps.length, rate: steps.length ? done / steps.length : 0 }
}

export function weekdayRates(steps: DailyGoal[]) {
  return WEEKDAY_NAMES.map((_, wd) => rate(steps.filter((s) => weekdayOf(s.date) === wd)))
}

export function currentMonthIndex(goal: YearlyGoal, today: DateKey) {
  const s = fromKey(goal.startDate)
  const t = fromKey(today)
  return Math.max(0, Math.min(11, (t.getFullYear() - s.getFullYear()) * 12 + t.getMonth() - s.getMonth()))
}

export function milestoneFor(goal: YearlyGoal, milestones: Milestone[], today: DateKey, offset = 0) {
  const i = currentMonthIndex(goal, today) + offset
  return milestones.find((m) => m.goalId === goal.id && m.monthIndex === i) ?? null
}

type Unit = 'minutes' | 'hours' | 'nights' | 'days'
export function unitOf(metricLabel: string): Unit {
  const l = metricLabel.toLowerCase()
  if (l.includes('minute')) return 'minutes'
  if (l.includes('hour')) return 'hours'
  if (l.includes('night')) return 'nights'
  return 'days'
}

export function stepOf(unit: Unit) {
  return unit === 'minutes' ? 5 : unit === 'hours' ? 0.5 : 1
}

export function formatMetric(metricLabel: string, v: number) {
  const u = unitOf(metricLabel)
  const n = v % 1 === 0 ? String(v) : v.toFixed(1)
  if (u === 'minutes') return `${n} min a week`
  if (u === 'hours') return `${n} h a week`
  if (u === 'nights') return `${n} night${v === 1 ? '' : 's'} a week`
  return `${n} day${v === 1 ? '' : 's'} a week`
}

/** Minutes per step for time-based goals, or null for nights/days goals. */
export function minutesPerStep(goal: YearlyGoal, m: Milestone | null): number | null {
  if (!m) return null
  const u = unitOf(m.metricLabel)
  if (u !== 'minutes' && u !== 'hours') return null
  const weekMin = u === 'hours' ? m.metricValue * 60 : m.metricValue
  return Math.max(10, Math.round(weekMin / goal.weeklySteps / 5) * 5)
}

/** Finds a 2-hour window holding most completions, e.g. {start: 6, share: 0.8}. */
export function busiestWindow(hours: number[]): { start: number; share: number } | null {
  if (!hours.length) return null
  let best = { start: 0, share: 0 }
  // Windows start at an hour when something was actually completed, so "6 to 8 am" means it.
  for (const h of [...new Set(hours)].sort((a, b) => a - b)) {
    const share = hours.filter((x) => x >= h && x < h + 2).length / hours.length
    if (share > best.share) best = { start: h, share }
  }
  return best
}
