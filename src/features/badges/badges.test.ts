import { describe, expect, it } from 'vitest'
import { computeBadges, levelFor, points, type BadgeInput } from './badges'
import { computeStreak } from '../streaks/streaks'
import { addDays } from '../../shared/dates'

const MON = '2026-11-02'
const days = (n: number, skip: number[] = []) => new Set([...Array(n).keys()].filter((i) => !skip.includes(i)).map((i) => addDays(MON, i)))
const input = (kept: Set<string>, n: number, extra: Partial<BadgeInput> = {}): BadgeInput => ({
  streak: computeStreak({ keptDays: kept, startDate: MON, today: addDays(MON, n - 1) }),
  journalDays: 0, focusSessions: 0, morningRoutines: 0, routinesDone: 0, habitDays: 0, weeklyReviews: 0, anyStepDone: kept.size > 0, ...extra,
})

describe('levels and badges', () => {
  it('missing days never removes points', () => {
    const perfect = points(input(days(20), 20))
    const withMisses = points(input(days(20, [5, 6, 7]), 20))
    expect(withMisses).toBe(perfect - 3) // only the missed days themselves don't add
    expect(withMisses).toBeGreaterThan(0)
  })

  it('a reset streak keeps total-days badges', () => {
    const b = computeBadges(input(days(30, [10, 11, 12]), 30))
    expect(b.find((x) => x.id === 'seven_days')!.earned).toBe(true)
    expect(b.find((x) => x.id === 'comeback')!.earned).toBe(true)
  })

  it('rewards taking a rest day', () => {
    expect(computeBadges(input(days(10, [3]), 10)).find((x) => x.id === 'freeze')!.earned).toBe(true)
  })

  it('shows progress on locked badges', () => {
    const b = computeBadges(input(days(3), 3, { focusSessions: 4 }))
    expect(b.find((x) => x.id === 'focus')).toMatchObject({ earned: false, progress: [4, 10] })
  })

  it('levels go up with points', () => {
    expect(levelFor(0)).toMatchObject({ level: 1, name: 'Starter' })
    expect(levelFor(35)).toMatchObject({ level: 2, name: 'Steady', next: { name: 'Committed', toGo: 15 } })
    expect(levelFor(999).next).toBeNull()
  })
})
