import { describe, expect, it } from 'vitest'
import { computeStreak, streakMessage } from './streaks'
import { addDays } from '../../shared/dates'

// 2026-11-30 is a Monday.
const MON = '2026-11-30'
const days = (start: string, n: number, skip: number[] = []) =>
  new Set([...Array(n).keys()].filter((i) => !skip.includes(i)).map((i) => addDays(start, i)))

describe('computeStreak', () => {
  it('counts consecutive kept days', () => {
    const s = computeStreak({ keptDays: days(MON, 5), startDate: MON, today: addDays(MON, 4) })
    expect(s.current).toBe(5)
    expect(s.longest).toBe(5)
    expect(s.todayKept).toBe(true)
  })

  it('today not done yet does not break the streak', () => {
    const s = computeStreak({ keptDays: days(MON, 4), startDate: MON, today: addDays(MON, 4) })
    expect(s.current).toBe(4)
    expect(s.todayKept).toBe(false)
    expect(s.frozenDays).toEqual([])
  })

  it('one missed day a week is covered by the rest day', () => {
    // Mon..Sun, missed Wednesday
    const s = computeStreak({ keptDays: days(MON, 7, [2]), startDate: MON, today: addDays(MON, 6) })
    expect(s.current).toBe(6)
    expect(s.frozenDays).toEqual([addDays(MON, 2)])
    expect(s.freezeAvailableThisWeek).toBe(false)
  })

  it('a second missed day in the same week resets the streak', () => {
    const s = computeStreak({ keptDays: days(MON, 7, [2, 4]), startDate: MON, today: addDays(MON, 6) })
    expect(s.current).toBe(2) // Sat, Sun
    expect(s.longest).toBe(3) // Mon, Tue, (Wed frozen), Thu
    expect(s.lastReset).toBe(addDays(MON, 4))
  })

  it('the freeze refills each week', () => {
    // two weeks, one miss each week
    const s = computeStreak({ keptDays: days(MON, 14, [1, 9]), startDate: MON, today: addDays(MON, 13) })
    expect(s.current).toBe(12)
    expect(s.frozenDays).toHaveLength(2)
  })

  it('a freeze is not spent when there is no streak to protect', () => {
    const s = computeStreak({ keptDays: days(MON, 7, [0, 1]), startDate: MON, today: addDays(MON, 6) })
    expect(s.frozenDays).toEqual([])
    expect(s.current).toBe(5)
    expect(s.freezeAvailableThisWeek).toBe(true)
  })

  it('total kept days survive resets', () => {
    const s = computeStreak({ keptDays: days(MON, 10, [3, 4, 5]), startDate: MON, today: addDays(MON, 9) })
    expect(s.totalKept).toBe(7)
  })

  it('handles no history', () => {
    const s = computeStreak({ keptDays: new Set(), startDate: null, today: MON })
    expect(s.current).toBe(0)
    expect(s.longest).toBe(0)
  })
})

describe('streakMessage', () => {
  const banned = /fail|lost|lose|broke|broken|lazy|shame|disappoint|gave up|ruin/i
  it('is always kind', () => {
    const today = addDays(MON, 9)
    const cases = [
      computeStreak({ keptDays: new Set(), startDate: MON, today }),
      computeStreak({ keptDays: days(MON, 10, [7, 8]), startDate: MON, today }),
      computeStreak({ keptDays: days(MON, 10, [8]), startDate: MON, today }),
      computeStreak({ keptDays: days(MON, 9), startDate: MON, today }),
      computeStreak({ keptDays: days(MON, 10), startDate: MON, today }),
    ]
    for (const s of cases) {
      const m = streakMessage(s, today)
      expect(m.length).toBeGreaterThan(10)
      expect(m).not.toMatch(banned)
    }
  })

  it('mentions the rest day when it saved the streak', () => {
    const today = addDays(MON, 9)
    const s = computeStreak({ keptDays: days(MON, 10, [8]), startDate: MON, today })
    expect(streakMessage(s, today)).toMatch(/rest day/)
  })
})
