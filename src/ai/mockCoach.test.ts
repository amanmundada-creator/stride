import { describe, expect, it } from 'vitest'
import { MockCoach } from './mockCoach'
import { LlmCoach } from './llmCoach'
import { addDays, fromKey } from '../shared/dates'
import type { DailyGoal, Milestone, MoodEntry, YearlyGoal } from '../shared/types'
import type { CoachInput } from './types'

const TODAY = '2026-12-02' // Wednesday
const START = addDays(TODAY, -60)

function goal(id: string, category: YearlyGoal['category'], weeklySteps: number): YearlyGoal {
  return { id, category, title: id, weeklySteps, startDate: START, createdAt: 0, answers: { currentLevel: 'some', hoursPerWeek: 4, pastAttempts: 'never' } }
}
function months(goalId: string, label: string, values: number[]): Milestone[] {
  return values.map((v, i) => ({ id: `${goalId}:${i}`, goalId, monthIndex: i, monthStart: START, title: `${v}`, detail: 'Stay steady.', metricLabel: label, metricValue: v }))
}
let n = 0
function step(goalId: string, date: string, done: boolean, hour = 18, title = 'step'): DailyGoal {
  const at = fromKey(date); at.setHours(hour, 10)
  return { id: `s${n++}`, date, yearlyGoalId: goalId, title, order: 0, source: 'user', completedAt: done ? at.getTime() : undefined }
}
const lastWeekDays = [...Array(7).keys()].map((i) => addDays(TODAY, -7 + i))

describe('MockCoach.weekly', () => {
  const coach = new MockCoach()
  const run = goal('run', 'fitness', 5)
  const study = goal('study', 'study', 4)
  const ms = [...months('run', 'Active minutes a week', Array(12).fill(60)), ...months('study', 'Focused study hours a week', Array(12).fill(8))]

  it('suggests a ~10% raise after 4 of 5', async () => {
    const steps = lastWeekDays.slice(0, 5).map((d, i) => step('run', d, i < 4, 6))
    const out = await coach.weekly({ goals: [run], milestones: ms, completions: steps }, TODAY)
    const raise = out.find((s) => s.kind === 'raise')!
    expect(raise.title).toMatch(/4 of 5/)
    expect(raise.payload).toMatchObject({ kind: 'raise', from: 60, to: 65 })
    expect(raise.why.length).toBeGreaterThan(40)
    expect(raise.evidence.length).toBeGreaterThan(0)
  })

  it('suggests easing after 1 of 4, kindly', async () => {
    const steps = lastWeekDays.slice(0, 4).map((d, i) => step('study', d, i === 0))
    const out = await coach.weekly({ goals: [study], milestones: ms, completions: steps }, TODAY)
    const ease = out.find((s) => s.kind === 'ease')!
    expect(ease.payload).toMatchObject({ kind: 'ease', from: 8, to: 6.5 })
    expect(ease.why).not.toMatch(/fail|lazy|bad/i)
  })

  it('nudges a goal with no steps this week', async () => {
    const out = await coach.weekly({ goals: [run, study], milestones: ms, completions: lastWeekDays.map((d) => step('run', d, true, 18)) }, TODAY)
    expect(out.some((s) => s.kind === 'add_step' && s.goalId === 'study')).toBe(true)
  })

  it('spots a weekday that rarely works and suggests a better one', async () => {
    const steps: DailyGoal[] = []
    for (let w = 1; w <= 4; w++) {
      for (let i = 0; i < 7; i++) {
        const d = addDays(TODAY, -7 * w + i - 1)
        const wd = (fromKey(d).getDay() + 6) % 7
        steps.push(step('study', d, wd !== 5, 18)) // Saturdays always missed
      }
    }
    const out = await coach.weekly({ goals: [study], milestones: ms, completions: steps }, TODAY)
    const avoid = out.find((s) => s.kind === 'avoid_day')
    expect(avoid?.payload).toMatchObject({ kind: 'avoid_day', weekday: 5 })
    expect(avoid?.why).toMatch(/Saturday/)
  })

  it('suggests moving the morning reminder to when steps get done', async () => {
    const steps = [...Array(20).keys()].map((i) => step('run', addDays(TODAY, -1 - i), true, 6))
    const out = await coach.weekly({ goals: [run], milestones: ms, completions: steps }, TODAY)
    expect(out.find((s) => s.kind === 'move_reminder')?.payload).toMatchObject({ time: '06:00' })
  })

  it('only considers mood when mood is shared', async () => {
    const steps = lastWeekDays.slice(0, 5).map((d) => step('run', d, true))
    const moods: MoodEntry[] = lastWeekDays.map((d, i) => ({ id: `m${i}`, date: d, level: 2, at: 0 }))
    const without = await coach.weekly({ goals: [run], milestones: ms, completions: steps }, TODAY)
    const withMood = await coach.weekly({ goals: [run], milestones: ms, completions: steps, moods }, TODAY)
    expect(without.some((s) => s.kind === 'lighter_week')).toBe(false)
    expect(without.some((s) => s.kind === 'raise')).toBe(true)
    expect(withMood[0]!.kind).toBe('lighter_week')
    expect(withMood.some((s) => s.kind === 'raise')).toBe(false) // never push harder in a low week
  })

  it('returns at most 4 suggestions, each with a why', async () => {
    const steps = [...Array(28).keys()].map((i) => step(i % 2 ? 'run' : 'study', addDays(TODAY, -1 - i), i % 3 !== 0, 6))
    const out = await coach.weekly({ goals: [run, study, goal('g3', 'skill', 3)], milestones: ms, completions: steps }, TODAY)
    expect(out.length).toBeLessThanOrEqual(4)
    for (const s of out) expect(s.why).toBeTruthy()
  })
})

describe('MockCoach.daily', () => {
  const coach = new MockCoach()
  const goals = [goal('run', 'fitness', 4), goal('study', 'study', 5), goal('sleep', 'sleep', 5)]
  const ms = [...months('run', 'Active minutes a week', Array(12).fill(80)), ...months('study', 'Focused study hours a week', Array(12).fill(10))]
  const base: CoachInput = { goals, milestones: ms, completions: [] }

  it('gives three ideas, each tied to a yearly goal with a reason', async () => {
    const out = await coach.daily(base, TODAY)
    expect(out).toHaveLength(3)
    for (const s of out) {
      expect(goals.map((g) => g.id)).toContain(s.yearlyGoalId)
      expect(s.why).toMatch(/last 7 days/)
    }
  })

  it('reuses a step the user has finished before', async () => {
    const completions = [1, 2, 3].map((i) => step('run', addDays(TODAY, -10 - i), true, 6, 'Park loop, 2 km'))
    const out = await coach.daily({ ...base, completions }, TODAY)
    expect(out.find((s) => s.yearlyGoalId === 'run')?.title).toBe('Park loop, 2 km')
  })

  it('respects avoided days and focus goals', async () => {
    const wd = (fromKey(TODAY).getDay() + 6) % 7
    const out = await coach.daily({ ...base, preferences: { avoidDays: [{ goalId: 'study', weekday: wd }], focusGoalIds: ['sleep'], lighter: false } }, TODAY)
    expect(out.some((s) => s.yearlyGoalId === 'study')).toBe(false)
    expect(out[0]!.yearlyGoalId).toBe('sleep')
  })

  it('suggests shorter steps in a lighter week', async () => {
    const normal = await coach.daily({ ...base, goals: [goals[0]!] }, TODAY)
    const light = await coach.daily({ ...base, goals: [goals[0]!], preferences: { avoidDays: [], focusGoalIds: [], lighter: true } }, TODAY)
    const mins = (t: string) => Number(t.match(/(\d+) min/)?.[1])
    expect(mins(light[0]!.title)).toBeLessThan(mins(normal[0]!.title))
  })
})

describe('MockCoach.plan', () => {
  it('builds a plan from answers and history', async () => {
    const g = goal('run', 'fitness', 4)
    const plan = await new MockCoach().plan({ goals: [g], milestones: months('run', 'Active minutes a week', Array(12).fill(80)), completions: [] }, 'run', TODAY)
    expect(plan.headline).toBe('4 steps a week, about 20 min each')
    expect(plan.bestDays).toHaveLength(4)
    expect(plan.bestDaysFromHistory).toBe(false)
    expect(plan.howBuilt.join(' ')).toMatch(/doing it sometimes/)
  })
})

describe('LlmCoach adapter', () => {
  const run = goal('run', 'fitness', 5)
  const ms = months('run', 'Active minutes a week', Array(12).fill(60))
  const input: CoachInput = { goals: [run], milestones: ms, completions: [] }
  const reply = (body: unknown) => (async () => new Response(JSON.stringify(body), { status: 200 })) as typeof fetch
  const sugg = (to: number, why = 'You did 5 of 5.') => ({ title: 'Raise it?', why, payload: { kind: 'raise', goalId: 'run', monthIndex: 2, from: 60, to, metricLabel: 'Active minutes a week' } })

  it('accepts a valid, safe suggestion', async () => {
    const out = await new LlmCoach({ endpoint: '/x', fetchImpl: reply([sugg(65)]) }).weekly(input, TODAY)
    expect(out).toHaveLength(1)
    expect(out[0]!.payload).toMatchObject({ to: 65 })
  })

  it('rejects a raise bigger than 10%', async () => {
    const out = await new LlmCoach({ endpoint: '/x', fetchImpl: reply([sugg(90)]) }).weekly(input, TODAY)
    expect(out).toHaveLength(0)
  })

  it('rejects anything mentioning calories', async () => {
    const out = await new LlmCoach({ endpoint: '/x', fetchImpl: reply([sugg(65, 'Also aim for 1400 kcal.')]) }).weekly(input, TODAY)
    expect(out).toHaveLength(0)
  })

  it('rejects mood-based suggestions when mood is not shared', async () => {
    const out = await new LlmCoach({ endpoint: '/x', fetchImpl: reply([{ title: 'Lighter?', why: 'Low mood.', payload: { kind: 'lighter_week' } }]) }).weekly(input, TODAY)
    expect(out).toHaveLength(0)
  })

  it('falls back to the rule-based coach when the endpoint fails', async () => {
    const failing = (async () => { throw new Error('offline') }) as typeof fetch
    const out = await new LlmCoach({ endpoint: '/x', fetchImpl: failing }).daily({ ...input, goals: [run, goal('b', 'study', 4)] }, TODAY)
    expect(out).toHaveLength(3)
  })
})
