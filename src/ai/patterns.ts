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

export interface PatternInsight { kind: 'best_day' | 'hard_day' | 'time_window' | 'late_steps'; text: string; why: string }

const hourName = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'am' : 'pm'}`

/**
 * Plain-language patterns from the last 4 weeks of completions: which days and
 * times steps get done or missed. Only reports what the data clearly shows.
 */
export function describePatterns(completions: DailyGoal[], today: DateKey): PatternInsight[] {
  const month = inRange(completions, addDays(today, -28), addDays(today, -1))
  if (month.length < 12) return []
  const out: PatternInsight[] = []
  const rates = weekdayRates(month).map((r, wd) => ({ ...r, wd })).filter((r) => r.planned >= 3)
  if (rates.length >= 3) {
    const best = rates.reduce((a, b) => (b.rate > a.rate ? b : a))
    const hard = rates.reduce((a, b) => (b.rate < a.rate ? b : a))
    if (best.rate >= 0.7) {
      out.push({ kind: 'best_day', text: `${WEEKDAY_NAMES[best.wd]}s are your strongest day.`, why: `${best.done} of ${best.planned} steps done on ${WEEKDAY_NAMES[best.wd]}s over the last 4 weeks.` })
    }
    if (hard.wd !== best.wd && hard.rate <= 0.45) {
      out.push({ kind: 'hard_day', text: `${WEEKDAY_NAMES[hard.wd]}s are harder. Lighter steps or a different day might fit better.`, why: `${hard.done} of ${hard.planned} steps done on ${WEEKDAY_NAMES[hard.wd]}s over the last 4 weeks.` })
    }
  }
  const hours = month.filter((s) => s.completedAt).map((s) => new Date(s.completedAt!).getHours())
  const win = busiestWindow(hours)
  if (win && hours.length >= 8 && win.share >= 0.5) {
    out.push({ kind: 'time_window', text: `You get most steps done between ${hourName(win.start)} and ${hourName(win.start + 2)}.`, why: `${Math.round(win.share * 100)}% of the ${hours.length} steps you finished in the last 4 weeks.` })
  }
  const late = hours.filter((h) => h >= 22 || h < 4).length
  if (hours.length >= 8 && late / hours.length >= 0.3) {
    out.push({ kind: 'late_steps', text: 'A lot of steps get done after 10 pm. Earlier slots might protect your sleep.', why: `${late} of ${hours.length} finished steps were after 10 pm.` })
  }
  return out
}
