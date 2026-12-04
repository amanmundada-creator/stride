// Streaks with grace. A day is "kept" when at least one of its daily goals is
// done. Each ISO week gets one automatic rest day (stored as a "freeze"): the
// first missed day in a week is covered and the streak carries on. Today never counts as missed while it
// is still today.
import { addDays, weekKey } from '../../shared/dates'
import type { DateKey } from '../../shared/types'

export const MIN_DONE_TO_KEEP_DAY = 1

export interface StreakInput {
  keptDays: ReadonlySet<DateKey>
  startDate: DateKey | null // first day the user had goals
  today: DateKey
}

export interface StreakState {
  current: number
  longest: number
  totalKept: number
  todayKept: boolean
  frozenDays: DateKey[]
  freezeAvailableThisWeek: boolean
  /** The most recent day a streak ended, if any. */
  lastReset: DateKey | null
}

export function computeStreak({ keptDays, startDate, today }: StreakInput): StreakState {
  const usedWeeks = new Set<string>()
  const frozenDays: DateKey[] = []
  let run = 0
  let longest = 0
  let totalKept = 0
  let lastReset: DateKey | null = null

  if (startDate && startDate <= today) {
    for (let d = startDate; d <= today; d = addDays(d, 1)) {
      if (keptDays.has(d)) {
        run++
        totalKept++
        longest = Math.max(longest, run)
      } else if (d === today) {
        // still in progress
      } else if (run > 0 && !usedWeeks.has(weekKey(d))) {
        usedWeeks.add(weekKey(d))
        frozenDays.push(d)
      } else {
        if (run > 0) lastReset = d
        run = 0
      }
    }
  }

  return {
    current: run,
    longest,
    totalKept,
    todayKept: keptDays.has(today),
    frozenDays,
    freezeAvailableThisWeek: !usedWeeks.has(weekKey(today)),
    lastReset,
  }
}

/** Kind words only. Never shaming, never "failed" or "lost". */
export function streakMessage(s: StreakState, today: DateKey): string {
  const yesterday = addDays(today, -1)
  if (s.frozenDays.includes(yesterday) && s.current > 0) {
    return `Yesterday was your rest day. Your ${s.current}-day streak is safe.`
  }
  if (s.current === 0 && s.totalKept === 0) return 'Day one is the hardest and the best. One small step counts.'
  if (s.current === 0) {
    return `Fresh start today. You’ve shown up on ${s.totalKept} day${s.totalKept === 1 ? '' : 's'} so far, and every one of them still counts.`
  }
  if (!s.todayKept) {
    return s.freezeAvailableThisWeek
      ? `${s.current} days and counting. One step today keeps it going, and your rest day is there if life gets busy.`
      : `${s.current} days and counting. One step today keeps it going.`
  }
  if (s.current >= 7 && s.current === s.longest) return `${s.current} days, your longest yet. Nice and steady.`
  return `${s.current} day${s.current === 1 ? '' : 's'} in a row. Nice and steady.`
}
