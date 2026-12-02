import { describe, expect, it } from 'vitest'
import { generateMilestones, PLANS, rampMonths, weeklyStepsFor } from './milestones'
import type { GoalAnswers, GoalCategory } from '../../shared/types'

const cats: GoalCategory[] = ['fitness', 'study', 'sleep', 'diet', 'skill', 'custom']
const answers = (o: Partial<GoalAnswers> = {}): GoalAnswers => ({ currentLevel: 'beginner', hoursPerWeek: 5, pastAttempts: 'never', ...o })

describe('generateMilestones', () => {
  it.each(cats)('%s: 12 monthly milestones, one per month, never going down', (c) => {
    const ms = generateMilestones('g1', c, answers(), '2026-12-02')
    expect(ms).toHaveLength(12)
    expect(ms.map((m) => m.monthIndex)).toEqual([...Array(12).keys()])
    expect(ms[0]!.monthStart).toBe('2026-12-01')
    expect(ms[11]!.monthStart).toBe('2027-11-01')
    for (let i = 1; i < 12; i++) expect(ms[i]!.metricValue).toBeGreaterThanOrEqual(ms[i - 1]!.metricValue)
  })

  it('study reaches the hours the user said they have, and starts below it', () => {
    const ms = generateMilestones('g', 'study', answers({ hoursPerWeek: 10 }), '2026-01-15')
    expect(ms[0]!.metricValue).toBeLessThan(10)
    expect(ms[11]!.metricValue).toBe(10)
  })

  it('never starts above the hours the user has', () => {
    for (const c of ['study', 'skill', 'custom'] as const) {
      const ms = generateMilestones('g', c, answers({ hoursPerWeek: 3, currentLevel: 'regular' }), '2026-01-01')
      expect(ms[0]!.metricValue).toBeLessThanOrEqual(3)
    }
  })

  it('fitness never grows more than 10% month to month and has steady months', () => {
    const ms = generateMilestones('g', 'fitness', answers({ hoursPerWeek: 6 }), '2026-01-01')
    for (let i = 1; i < 12; i++) expect(ms[i]!.metricValue).toBeLessThanOrEqual(ms[i - 1]!.metricValue * 1.1 + 1e-9)
    expect(ms[3]!.metricValue).toBe(ms[2]!.metricValue)
  })

  it('people who tried before and stopped get a slower, smaller start', () => {
    const fresh = answers({ currentLevel: 'some', hoursPerWeek: 4 })
    const retry = answers({ currentLevel: 'some', hoursPerWeek: 4, pastAttempts: 'tried_stopped' })
    expect(rampMonths(retry)).toBeGreaterThan(rampMonths(fresh))
    const a = generateMilestones('g', 'fitness', fresh, '2026-01-01')
    const b = generateMilestones('g', 'fitness', retry, '2026-01-01')
    expect(b[0]!.metricValue).toBeLessThan(a[0]!.metricValue)
  })

  it('regular-level users ramp faster than beginners', () => {
    expect(rampMonths(answers({ currentLevel: 'regular' }))).toBeLessThan(rampMonths(answers({ currentLevel: 'beginner' })))
  })

  it('food habit milestones never mention calories or weight', () => {
    const text = JSON.stringify(generateMilestones('g', 'diet', answers(), '2026-01-01')) + JSON.stringify(PLANS.diet)
    expect(text).not.toMatch(/calor|kcal|weight|kg\b|fast/i)
  })

  it('is deterministic', () => {
    const a = generateMilestones('g', 'skill', answers(), '2026-03-10')
    const b = generateMilestones('g', 'skill', answers(), '2026-03-10')
    expect(a).toEqual(b)
  })

  it('weekly steps stay in a sensible range', () => {
    for (const c of cats) for (const h of [0.5, 3, 20]) {
      const w = weeklyStepsFor(c, answers({ hoursPerWeek: h }))
      expect(w).toBeGreaterThanOrEqual(2)
      expect(w).toBeLessThanOrEqual(7)
    }
  })
})
