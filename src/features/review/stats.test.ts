import { describe, expect, it } from 'vitest'
import { computeReview, mondayOf } from './stats'
import { addDays } from '../../shared/dates'
import type { DailyGoal, MoodEntry, YearlyGoal } from '../../shared/types'

const TODAY = '2026-12-02' // Wednesday
const goal = (id: string): YearlyGoal => ({ id, category: 'study', title: id, answers: { currentLevel: 'some', hoursPerWeek: 5, pastAttempts: 'never' }, weeklySteps: 4, startDate: addDays(TODAY, -20), createdAt: 0 })

function day(date: string, done: number, goalId = 'a'): DailyGoal[] {
  return [0, 1, 2].map((order) => ({ id: `${date}-${order}`, date, order, yearlyGoalId: goalId, title: 't', source: 'user', completedAt: order < done ? 1 : undefined }))
}

describe('computeReview', () => {
  const daily = [
    ...day(addDays(TODAY, -6), 3),
    ...day(addDays(TODAY, -5), 3),
    ...day(addDays(TODAY, -4), 0),
    ...day(addDays(TODAY, -3), 1),
    ...day(addDays(TODAY, -2), 3),
    ...day(addDays(TODAY, -1), 2, 'b'),
    ...day(TODAY, 0),
  ]
  const moods: MoodEntry[] = [
    { id: '1', date: addDays(TODAY, -6), level: 5, at: 0 },
    { id: '2', date: addDays(TODAY, -5), level: 4, at: 0 },
    { id: '3', date: addDays(TODAY, -4), level: 2, at: 0 },
    { id: '4', date: addDays(TODAY, -3), level: 2, at: 0 },
    { id: '5', date: addDays(TODAY, -2), level: 4, at: 0 },
    { id: '6', date: addDays(TODAY, -1), level: 3, at: 0 },
  ]
  const r = computeReview({ dailyGoals: daily, moods, goals: [goal('a'), goal('b')], journalDates: [addDays(TODAY, -1), addDays(TODAY, -1), addDays(TODAY, -3)], today: TODAY })

  it('counts days, steps and full days', () => {
    expect(r.since).toBe(addDays(TODAY, -6))
    expect(r.daysTracked).toBe(7)
    expect(r.stepsDone).toBe(12)
    expect(r.fullDays).toBe(3)
    expect(r.daysShownUp).toBe(5)
  })

  it('leaves today out of the completion rate', () => {
    expect(r.completionRate).toBeCloseTo(12 / 18)
  })

  it('compares mood on full days with other days', () => {
    expect(r.moodFullVsOther).not.toBeNull()
    expect(r.moodFullVsOther!.full).toBeCloseTo((5 + 4 + 4) / 3)
    expect(r.moodFullVsOther!.other).toBeCloseTo((2 + 2 + 3) / 3)
  })

  it('ranks best days by mood among full days', () => {
    expect(r.bestDays.map((d) => d.date)).toEqual([addDays(TODAY, -6), addDays(TODAY, -2), addDays(TODAY, -5)])
  })

  it('splits by goal and by weekday', () => {
    expect(r.perGoal.find((g) => g.goalId === 'b')).toMatchObject({ done: 2, planned: 3 })
    expect(r.weekday.reduce((s, w) => s + w.planned, 0)).toBe(18)
  })

  it('counts unique journal dates without reading entries', () => {
    expect(r.entriesWritten).toBe(2)
  })

  it('groups mood into Monday-start weeks', () => {
    expect(mondayOf('2026-12-02')).toBe('2026-11-30')
    expect(mondayOf('2026-11-29')).toBe('2026-11-23')
    expect(r.moodWeekly.reduce((s, w) => s + w.count, 0)).toBe(6)
  })

  it('handles an empty start', () => {
    const e = computeReview({ dailyGoals: [], moods: [], goals: [], journalDates: [], today: TODAY })
    expect(e.since).toBeNull()
    expect(e.moodFullVsOther).toBeNull()
    expect(e.bestDays).toEqual([])
  })
})
