// Rule-based coach. Runs entirely on this device with no API key. Every
// suggestion carries a plain-language "why" built from the user's own data.
import { addDays, weekKey } from '../shared/dates'
import type { DateKey, YearlyGoal } from '../shared/types'
import { isSafeCoachText } from './guardrails'
import {
  WEEKDAY_NAMES, WEEKDAY_SHORT, busiestWindow, formatMetric, inRange, lastWeek, milestoneFor, minutesPerStep,
  rate, stepOf, unitOf, weekdayOf, weekdayRates,
} from './patterns'
import type { AiCoach, CoachInput, DailySuggestion, DayDraft, GoalPlan, Suggestion } from './types'

const PRIORITY: Suggestion['kind'][] = ['lighter_week', 'ease', 'raise', 'avoid_day', 'move_reminder', 'add_step']
export const MAX_WEEKLY_SUGGESTIONS = 4

const DEFAULT_DAYS: Record<number, number[]> = {
  1: [2], 2: [1, 5], 3: [0, 2, 4], 4: [0, 1, 3, 5], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6],
}

const pct = (x: number) => `${Math.round(x * 100)}%`
const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h < 12 ? 'am' : 'pm'}`

function templateStep(goal: YearlyGoal, minutes: number | null, lighter: boolean, seed: number): string {
  const m = minutes ? Math.max(10, Math.round((lighter ? minutes * 0.6 : minutes) / 5) * 5) : null
  const pick = (xs: string[]) => xs[seed % xs.length]!
  switch (goal.category) {
    case 'fitness': return pick([`${m ?? 20} min easy run or brisk walk`, `${m ?? 15} min bodyweight circuit`, `${m ?? 20} min of any movement you enjoy`])
    case 'study': return pick([`${m ?? 45} min focused study on one chapter`, `${m ?? 30} min of past-paper questions`, `${m ?? 30} min revising your weakest topic`])
    case 'sleep': return pick(['Phone charging outside your room by 10:30', 'In bed by your target time', 'No screens for the last 30 minutes'])
    case 'diet': return pick(['Add a fruit or vegetable to lunch', 'A glass of water before chai or coffee', 'Eat breakfast before school'])
    case 'skill': return pick([`${m ?? 20} min practice on one small thing`, `${m ?? 15} min learning something new`, `${m ?? 20} min working on a small project`])
    default: return `${m ?? 20} min on ${goal.title.toLowerCase()}`
  }
}

/** Prefers a step the user has finished at least twice for this goal; otherwise a template sized to this month's plan. */
function stepTitle(input: CoachInput, g: YearlyGoal, forDate: DateKey, seed: number, used: Set<string>, lighter: boolean) {
  const counts = new Map<string, number>()
  input.completions.filter((s) => s.date < forDate && s.yearlyGoalId === g.id && s.completedAt).forEach((s) => counts.set(s.title, (counts.get(s.title) ?? 0) + 1))
  const proven = lighter ? undefined : [...counts.entries()].filter(([t, n]) => n >= 2 && !used.has(t)).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[seed % 2] ??
    [...counts.entries()].filter(([t, n]) => n >= 2 && !used.has(t)).sort((a, b) => b[1] - a[1])[0]
  if (proven) return { title: proven[0], proven: proven[1] }
  const m = milestoneFor(g, input.milestones, forDate)
  return { title: templateStep(g, minutesPerStep(g, m), lighter, seed), proven: 0 }
}

export class MockCoach implements AiCoach {
  readonly id = 'mock'
  readonly label = 'Rule-based coach, on this device'

  async plan(input: CoachInput, goalId: string, today: DateKey): Promise<GoalPlan> {
    const goal = input.goals.find((g) => g.id === goalId)
    if (!goal) throw new Error('Unknown goal')
    const mine = input.completions.filter((s) => s.yearlyGoalId === goalId && s.date < today)
    const thisM = milestoneFor(goal, input.milestones, today)
    const nextM = milestoneFor(goal, input.milestones, today, 1)
    const minutes = minutesPerStep(goal, thisM)

    const rates = weekdayRates(mine)
    const fromHistory = mine.length >= 10 && rates.filter((r) => r.planned >= 2).length >= goal.weeklySteps
    const days = fromHistory
      ? rates.map((r, wd) => ({ wd, r })).filter((x) => x.r.planned >= 2).sort((a, b) => b.r.rate - a.r.rate).slice(0, goal.weeklySteps).map((x) => x.wd).sort()
      : DEFAULT_DAYS[Math.min(7, goal.weeklySteps)]!

    const tips: string[] = []
    if (thisM) tips.push(thisM.detail)
    const hours = mine.filter((s) => s.completedAt).map((s) => new Date(s.completedAt!).getHours())
    const win = busiestWindow(hours)
    if (win && hours.length >= 6 && win.share >= 0.6) {
      tips.push(`You finish most steps for this goal between ${hourLabel(win.start)} and ${hourLabel(win.start + 2)}. Protect that slot.`)
    }
    if (goal.answers.pastAttempts === 'tried_stopped') {
      tips.push('You tried this before and stopped, so the plan starts smaller on purpose. If it feels easy for two weeks, the coach will suggest a step up.')
    }

    const level = { beginner: 'just starting', some: 'doing it sometimes', regular: 'doing it regularly' }[goal.answers.currentLevel]
    const past = { never: 'it’s new to you', tried_stopped: 'you tried before and stopped', ongoing: 'you’re already doing it' }[goal.answers.pastAttempts]
    const howBuilt = [`You said you’re ${level}, and ${past}.`]
    if (goal.category !== 'sleep' && goal.category !== 'diet') howBuilt.push(`You have about ${goal.answers.hoursPerWeek} h a week for it.`)
    howBuilt.push(fromHistory ? 'Best days come from the days you’ve actually completed steps.' : 'Best days are spread out for now. They’ll follow your history once there’s more of it.')

    return {
      goalId,
      headline: `${goal.weeklySteps} step${goal.weeklySteps === 1 ? '' : 's'} a week${minutes ? `, about ${minutes} min each` : ''}`,
      stepsPerWeek: goal.weeklySteps,
      minutesPerStep: minutes,
      bestDays: days.map((d) => WEEKDAY_SHORT[d]!),
      bestDaysFromHistory: fromHistory,
      thisMonth: thisM ? { title: thisM.title, detail: thisM.detail } : null,
      nextMonth: nextM ? { title: nextM.title } : null,
      tips: tips.filter(isSafeCoachText),
      howBuilt,
    }
  }

  async weekly(input: CoachInput, today: DateKey): Promise<Suggestion[]> {
    const wk = weekKey(today)
    const out: Suggestion[] = []
    const week = lastWeek(input.completions, today)
    const month = inRange(input.completions, addDays(today, -28), addDays(today, -1))

    // A sharp drop in completions suggests a heavy week. Mood is never used: it never reaches the coach.
    const prevWeek = inRange(input.completions, addDays(today, -14), addDays(today, -8))
    const nowRate = rate(week)
    const prevRate = rate(prevWeek)
    const lowWeek = nowRate.planned >= 5 && nowRate.rate <= 0.35 && prevRate.planned >= 5 && prevRate.rate - nowRate.rate >= 0.3

    if (lowWeek) {
      out.push({
        id: `${wk}:lighter_week`, weekKey: wk, kind: 'lighter_week',
        title: 'Make the next few days lighter?',
        detail: 'Your coach will suggest smaller steps until next week. Your streak and progress stay as they are.',
        why: `You finished ${pct(nowRate.rate)} of your steps in the last 7 days, down from ${pct(prevRate.rate)} the week before. When a week gets heavy, smaller steps are easier to keep, and keeping some going matters more than size.`,
        evidence: [`Last 7 days: ${nowRate.done} of ${nowRate.planned} steps done`, `The 7 days before: ${prevRate.done} of ${prevRate.planned}`],
        payload: { kind: 'lighter_week' },
      })
    }

    for (const goal of input.goals) {
      const g = week.filter((s) => s.yearlyGoalId === goal.id)
      const r = rate(g)
      const m = milestoneFor(goal, input.milestones, today)
      const started = goal.startDate <= addDays(today, -7)

      if (m && r.planned >= 3 && r.rate >= 0.8 && !lowWeek) {
        const unit = unitOf(m.metricLabel)
        const step = stepOf(unit)
        const cap = unit === 'nights' || unit === 'days' ? 7 : Infinity
        let to = Math.round((m.metricValue * 1.1) / step) * step
        if (to <= m.metricValue) to = m.metricValue + step
        to = Math.min(cap, to)
        if (to > m.metricValue) {
          out.push({
            id: `${wk}:raise:${goal.id}`, weekKey: wk, kind: 'raise', goalId: goal.id,
            title: `You did ${r.done} of ${r.planned} steps for “${goal.title}”. Raise this month to ${formatMetric(m.metricLabel, to)}?`,
            detail: to <= m.metricValue * 1.12
              ? `Up from ${formatMetric(m.metricLabel, m.metricValue)}. About a 10% step, small enough to keep.`
              : `Up from ${formatMetric(m.metricLabel, m.metricValue)}. That’s the smallest step up for this goal.`,
            why: `You completed ${pct(r.rate)} of the steps you set for this goal in the last 7 days. When you finish nearly everything, a small increase keeps it interesting without making it hard. The coach keeps increases to about 10%, or the smallest possible step when a goal is still short.`,
            evidence: [`Last 7 days: ${r.done} of ${r.planned} steps done`, `This month’s target: ${formatMetric(m.metricLabel, m.metricValue)}`],
            payload: { kind: 'raise', goalId: goal.id, monthIndex: m.monthIndex, from: m.metricValue, to, metricLabel: m.metricLabel },
          })
        }
      } else if (m && r.planned >= 3 && r.rate <= 0.4) {
        const step = stepOf(unitOf(m.metricLabel))
        const to = Math.max(step, Math.floor((m.metricValue * 0.85) / step) * step)
        if (to < m.metricValue) {
          out.push({
            id: `${wk}:ease:${goal.id}`, weekKey: wk, kind: 'ease', goalId: goal.id,
            title: `Make “${goal.title}” a little lighter this month?`,
            detail: `${formatMetric(m.metricLabel, to)} instead of ${formatMetric(m.metricLabel, m.metricValue)}.`,
            why: `You completed ${r.done} of ${r.planned} steps for this goal in the last 7 days. Missed steps usually mean the plan is too big for right now. That’s a plan problem, not a you problem. A target you hit beats a bigger one you don’t.`,
            evidence: [`Last 7 days: ${r.done} of ${r.planned} steps done`, `This month’s target: ${formatMetric(m.metricLabel, m.metricValue)}`],
            payload: { kind: 'ease', goalId: goal.id, monthIndex: m.monthIndex, from: m.metricValue, to, metricLabel: m.metricLabel },
          })
        }
      } else if (r.planned === 0 && started) {
        out.push({
          id: `${wk}:add_step:${goal.id}`, weekKey: wk, kind: 'add_step', goalId: goal.id,
          title: `“${goal.title}” hasn’t had a step this week. Want a suggestion for tomorrow?`,
          detail: 'Your coach will put a small step for it at the top of tomorrow’s ideas.',
          why: 'None of your daily steps in the last 7 days were linked to this goal. One small step keeps a goal alive, even in a busy week.',
          evidence: ['Steps planned for this goal in the last 7 days: 0', `Plan: ${goal.weeklySteps} a week`],
          payload: { kind: 'add_step', goalId: goal.id },
        })
      }

      // Day-of-week pattern over 4 weeks.
      const gm = month.filter((s) => s.yearlyGoalId === goal.id)
      const wr = weekdayRates(gm).map((x, wd) => ({ ...x, wd })).filter((x) => x.planned >= 3)
      if (wr.length >= 2) {
        const worst = wr.reduce((a, b) => (b.rate < a.rate ? b : a))
        const best = wr.reduce((a, b) => (b.rate > a.rate ? b : a))
        const avoided = input.preferences?.avoidDays.some((a) => a.goalId === goal.id && a.weekday === worst.wd)
        if (!avoided && worst.rate <= 0.3 && best.rate >= 0.7) {
          out.push({
            id: `${wk}:avoid_day:${goal.id}`, weekKey: wk, kind: 'avoid_day', goalId: goal.id,
            title: `Plan “${goal.title}” for ${WEEKDAY_NAMES[best.wd]}s instead of ${WEEKDAY_NAMES[worst.wd]}s?`,
            detail: `Your coach will stop suggesting it on ${WEEKDAY_NAMES[worst.wd]}s.`,
            why: `Over the last 4 weeks you finished ${pct(worst.rate)} of these steps on ${WEEKDAY_NAMES[worst.wd]}s and ${pct(best.rate)} on ${WEEKDAY_NAMES[best.wd]}s. Some days just have less room, and that’s useful to know.`,
            evidence: [`${WEEKDAY_NAMES[worst.wd]}: ${worst.done} of ${worst.planned} done`, `${WEEKDAY_NAMES[best.wd]}: ${best.done} of ${best.planned} done`],
            payload: { kind: 'avoid_day', goalId: goal.id, weekday: worst.wd, betterWeekday: best.wd },
          })
        }
      }
    }

    // Time-of-day pattern: when do morning steps actually get done?
    const morningHours = month.filter((s) => s.completedAt).map((s) => new Date(s.completedAt!).getHours()).filter((h) => h >= 4 && h < 12)
    const win = busiestWindow(morningHours)
    if (win && morningHours.length >= 8 && win.share >= 0.7) {
      const time = `${String(win.start).padStart(2, '0')}:00`
      out.push({
        id: `${wk}:move_reminder:${time}`, weekKey: wk, kind: 'move_reminder',
        title: `Move your morning reminder to ${hourLabel(win.start)}?`,
        detail: 'So it arrives just before the time you usually get things done.',
        why: `Over the last 4 weeks, ${pct(win.share)} of the steps you finished before noon were done between ${hourLabel(win.start)} and ${hourLabel(win.start + 2)}. A reminder right before that window is more useful than one after it.`,
        evidence: [`Morning steps completed: ${morningHours.length}`, `In the ${hourLabel(win.start)} to ${hourLabel(win.start + 2)} window: ${pct(win.share)}`],
        payload: { kind: 'move_reminder', reminder: 'morning', time },
      })
    }

    return out
      .filter((s) => isSafeCoachText(s.title + s.detail + s.why))
      .sort((a, b) => PRIORITY.indexOf(a.kind) - PRIORITY.indexOf(b.kind))
      .slice(0, MAX_WEEKLY_SUGGESTIONS)
  }

  async daily(input: CoachInput, forDate: DateKey): Promise<DailySuggestion[]> {
    if (!input.goals.length) return []
    const wd = weekdayOf(forDate)
    const prefs = input.preferences ?? { avoidDays: [], focusGoalIds: [], lighter: false }
    const week = lastWeek(input.completions, forDate)
    const history = input.completions.filter((s) => s.date < forDate)

    const scored = input.goals
      .filter((g) => !prefs.avoidDays.some((a) => a.goalId === g.id && a.weekday === wd))
      .map((g) => {
        const planned = week.filter((s) => s.yearlyGoalId === g.id).length
        const deficit = g.weeklySteps - planned
        return { g, planned, score: deficit + (prefs.focusGoalIds.includes(g.id) ? 10 : 0) }
      })
      .sort((a, b) => b.score - a.score)
    const pool = scored.length ? scored : input.goals.map((g) => ({ g, planned: 0, score: 0 }))

    const out: DailySuggestion[] = []
    for (let i = 0; out.length < 3 && i < 9; i++) {
      const { g, planned } = pool[i % pool.length]!
      // Prefer a step the user has completed before for this goal.
      const counts = new Map<string, number>()
      history.filter((s) => s.yearlyGoalId === g.id && s.completedAt).forEach((s) => counts.set(s.title, (counts.get(s.title) ?? 0) + 1))
      const used = new Set(out.map((o) => o.title))
      const proven = [...counts.entries()].filter(([t, n]) => n >= 2 && !used.has(t)).sort((a, b) => b[1] - a[1])[0]
      const m = milestoneFor(g, input.milestones, forDate)
      const title = proven && !prefs.lighter ? proven[0] : templateStep(g, minutesPerStep(g, m), prefs.lighter, out.length + i)
      if (used.has(title) || !isSafeCoachText(title)) continue
      const reasons = [`${planned} of ${g.weeklySteps} steps planned for “${g.title}” in the last 7 days.`]
      if (proven && !prefs.lighter) reasons.push(`You’ve finished this step ${proven[1]} times before.`)
      if (prefs.focusGoalIds.includes(g.id)) reasons.push('You asked the coach to bring this goal back this week.')
      if (prefs.lighter) reasons.push('Smaller than usual, because you chose a lighter week.')
      out.push({ yearlyGoalId: g.id, title, why: reasons.join(' ') })
    }
    return out
  }

  async weekDraft(input: CoachInput, weekStart: DateKey): Promise<DayDraft[]> {
    if (!input.goals.length) return []
    const prefs = input.preferences ?? { avoidDays: [], focusGoalIds: [], lighter: false }
    const plans = new Map(await Promise.all(input.goals.map(async (g) => [g.id, await this.plan(input, g.id, weekStart)] as const)))
    const assigned = new Map(input.goals.map((g) => [g.id, 0]))
    const days: DayDraft[] = []
    for (let i = 0; i < 7; i++) {
      const date = addDays(weekStart, i)
      const wd = weekdayOf(date)
      const allowed = input.goals.filter((g) => !prefs.avoidDays.some((a) => a.goalId === g.id && a.weekday === wd))
      const pool = allowed.length ? allowed : input.goals
      const byNeed = (a: YearlyGoal, b: YearlyGoal) => (assigned.get(a.id)! - a.weeklySteps) - (assigned.get(b.id)! - b.weeklySteps)
      const preferred = pool.filter((g) => plans.get(g.id)!.bestDays.includes(WEEKDAY_SHORT[wd]!)).sort(byNeed)
      const rest = pool.filter((g) => !preferred.includes(g)).sort(byNeed)
      const chosen: YearlyGoal[] = [...preferred, ...rest].slice(0, 3)
      while (chosen.length < 3) chosen.push(pool[chosen.length % pool.length]!)
      const used = new Set<string>()
      const items = chosen.map((g, j) => {
        assigned.set(g.id, assigned.get(g.id)! + 1)
        const { title, proven } = stepTitle(input, g, date, i + j, used, prefs.lighter)
        used.add(title)
        const why = plans.get(g.id)!.bestDays.includes(WEEKDAY_SHORT[wd]!)
          ? `${WEEKDAY_NAMES[wd]} is one of your best days for \u201c${g.title}\u201d.`
          : `Keeps \u201c${g.title}\u201d at ${g.weeklySteps} steps this week.`
        return { yearlyGoalId: g.id, title, why: proven ? `${why} You\u2019ve finished this ${proven} times.` : why }
      })
      days.push({ date, items: items.filter((it) => isSafeCoachText(it.title)) })
    }
    return days
  }
}
