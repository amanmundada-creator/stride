import { useLiveQuery } from 'dexie-react-hooks'
import { db } from './schema'
import type { DateKey } from '../shared/types'

/** undefined while loading, null if there is no profile yet. */
export const useProfile = () => useLiveQuery(() => db.profile.get('me').then((p) => p ?? null), [])
export const useGoals = () => useLiveQuery(() => db.yearlyGoals.orderBy('createdAt').toArray(), [])
export const useDailyGoals = (date: DateKey) => useLiveQuery(() => db.dailyGoals.where('date').equals(date).sortBy('order'), [date])
export const useAllDailyGoals = () => useLiveQuery(() => db.dailyGoals.toArray(), [])
export const useMilestones = (goalId: string | undefined) =>
  useLiveQuery(() => (goalId ? db.milestones.where('goalId').equals(goalId).sortBy('monthIndex') : []), [goalId])
