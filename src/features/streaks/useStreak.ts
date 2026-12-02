import { useMemo } from 'react'
import { useAllDailyGoals } from '../../db/hooks'
import { todayKey } from '../../shared/dates'
import type { DailyGoal } from '../../shared/types'
import { computeStreak, MIN_DONE_TO_KEEP_DAY } from './streaks'

export function streakFromGoals(goals: DailyGoal[], today = todayKey()) {
  const doneByDay = new Map<string, number>()
  let start: string | null = null
  for (const g of goals) {
    if (g.date > today) continue
    if (!start || g.date < start) start = g.date
    if (g.completedAt) doneByDay.set(g.date, (doneByDay.get(g.date) ?? 0) + 1)
  }
  const kept = new Set([...doneByDay].filter(([, n]) => n >= MIN_DONE_TO_KEEP_DAY).map(([d]) => d))
  return computeStreak({ keptDays: kept, startDate: start, today })
}

export function useStreak() {
  const all = useAllDailyGoals()
  return useMemo(() => (all ? streakFromGoals(all) : undefined), [all])
}
