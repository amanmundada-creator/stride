import { describe, expect, it } from 'vitest'
import { checkWellbeing } from './wellbeing'
import { addDays } from '../../shared/dates'
import type { MoodEntry, MoodLevel } from '../../shared/types'

const TODAY = '2026-12-02'
const series = (levels: (MoodLevel | null)[]): MoodEntry[] =>
  // levels[0] is 13 days ago, levels[13] is today
  levels.flatMap((l, i) => (l == null ? [] : [{ id: String(i), date: addDays(TODAY, i - 13), level: l, at: 0 }]))

describe('checkWellbeing', () => {
  it('shows after 14 days of mostly low mood', () => {
    expect(checkWellbeing(series([2, 1, 2, 2, 3, 2, 2, 1, 2, 2, 2, 3, 2, 2]), TODAY).show).toBe(true)
  })

  it('tolerates missed check-ins', () => {
    expect(checkWellbeing(series([2, null, 1, 2, null, 2, 2, null, 2, 1, null, 2, 2, 2]), TODAY).show).toBe(true)
  })

  it('does not show for a single bad week', () => {
    expect(checkWellbeing(series([4, 4, 3, 4, 3, 4, 4, 2, 1, 2, 2, 1, 2, 2]), TODAY).show).toBe(false)
  })

  it('does not show when low days have already passed', () => {
    expect(checkWellbeing(series([1, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1, 4, 4, 4]), TODAY).show).toBe(false)
  })

  it('does not show with too few check-ins to say', () => {
    expect(checkWellbeing(series([2, null, null, 2, null, null, 2, null, null, 2, null, null, null, 2]), TODAY).show).toBe(false)
  })

  it('does not show for an okay fortnight', () => {
    expect(checkWellbeing(series([3, 3, 2, 3, 4, 3, 3, 2, 3, 3, 3, 4, 3, 3]), TODAY).show).toBe(false)
  })

  it('ignores older history outside the window', () => {
    const old: MoodEntry[] = Array.from({ length: 20 }, (_, i) => ({ id: `o${i}`, date: addDays(TODAY, -40 + i), level: 1, at: 0 }))
    expect(checkWellbeing([...old, ...series([4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4])], TODAY).show).toBe(false)
  })
})
