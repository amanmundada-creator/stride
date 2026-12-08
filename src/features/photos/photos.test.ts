import { describe, expect, it } from 'vitest'
import { photoStreak } from './photos'
import { REWARDS, isSkyUnlocked, nextReward, unlocked } from '../rewards/rewards'

const p = (date: string, check: 'unchecked' | 'matched' | 'not_matched' = 'unchecked') => ({ date, check })

describe('photo streak', () => {
  it('counts consecutive days, and today without a photo yet does not break it', () => {
    const photos = [p('2026-12-05'), p('2026-12-06'), p('2026-12-07')]
    expect(photoStreak(photos, '2026-12-08')).toEqual({ current: 3, longest: 3, todayDone: false })
    expect(photoStreak([...photos, p('2026-12-08', 'matched')], '2026-12-08')).toEqual({ current: 4, longest: 4, todayDone: true })
  })
  it('a missed day resets current but not longest; rejected photos do not count', () => {
    const photos = [p('2026-12-01'), p('2026-12-02'), p('2026-12-03'), p('2026-12-06'), p('2026-12-07', 'not_matched')]
    expect(photoStreak(photos, '2026-12-07')).toEqual({ current: 1, longest: 3, todayDone: false })
  })
  it('several photos on one day count once; empty is zero', () => {
    expect(photoStreak([p('2026-12-07'), p('2026-12-07')], '2026-12-07').current).toBe(1)
    expect(photoStreak([], '2026-12-07')).toEqual({ current: 0, longest: 0, todayDone: false })
  })
})

describe('rewards', () => {
  it('unlock at 3, 7, 14, 30, 60 and 100 days and stay unlocked', () => {
    expect(REWARDS.map((r) => r.days)).toEqual([3, 7, 14, 30, 60, 100])
    expect(unlocked(2)).toEqual([])
    expect(unlocked(7).map((r) => r.id)).toEqual(['first-flame', 'monsoon'])
    expect(nextReward(7)?.days).toBe(14)
    expect(nextReward(100)).toBeUndefined()
    expect(isSkyUnlocked('monsoon', 6)).toBe(false)
    expect(isSkyUnlocked('monsoon', 7)).toBe(true)
    expect(isSkyUnlocked('made-up', 1000)).toBe(false)
  })
})
