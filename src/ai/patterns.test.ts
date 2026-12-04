import { describe, expect, it } from 'vitest'
import { describePatterns } from './patterns'
import { addDays, fromKey } from '../shared/dates'
import type { DailyGoal } from '../shared/types'

const TODAY = '2026-12-02'
let n = 0
const step = (date: string, done: boolean, hour: number): DailyGoal => {
  const t = fromKey(date); t.setHours(hour, 15)
  return { id: `p${n++}`, date, yearlyGoalId: 'g', title: 't', order: 0, source: 'user', completedAt: done ? t.getTime() : undefined }
}

describe('describePatterns', () => {
  const steps: DailyGoal[] = []
  for (let i = 1; i <= 28; i++) {
    const d = addDays(TODAY, -i)
    const wd = (fromKey(d).getDay() + 6) % 7
    for (let k = 0; k < 2; k++) steps.push(step(d, wd !== 5, 7)) // Saturdays missed, the rest done around 7 am
  }

  it('names the strongest and hardest days with the numbers behind them', () => {
    const p = describePatterns(steps, TODAY)
    expect(p.find((x) => x.kind === 'hard_day')?.text).toMatch(/Saturdays are harder/)
    expect(p.find((x) => x.kind === 'hard_day')?.why).toMatch(/0 of 8/)
    expect(p.some((x) => x.kind === 'best_day')).toBe(true)
  })

  it('names the usual time window', () => {
    expect(describePatterns(steps, TODAY).find((x) => x.kind === 'time_window')?.text).toMatch(/7 am and 9 am/)
  })

  it('flags late-night steps', () => {
    const late = [...Array(20).keys()].map((i) => step(addDays(TODAY, -1 - i), true, 23))
    expect(describePatterns(late, TODAY).some((x) => x.kind === 'late_steps')).toBe(true)
  })

  it('says nothing without enough data', () => {
    expect(describePatterns(steps.slice(0, 5), TODAY)).toEqual([])
  })
})
