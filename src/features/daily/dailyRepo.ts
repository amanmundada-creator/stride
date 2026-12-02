import { db } from '../../db/schema'
import { newId } from '../../shared/id'
import type { DailyGoal, DateKey } from '../../shared/types'

export interface DraftGoal { title: string; yearlyGoalId: string; source?: 'user' | 'ai' }

/** Exactly three goals per day. Replaces whatever was set for that day before. */
export async function setDailyGoals(date: DateKey, drafts: DraftGoal[]) {
  if (drafts.length !== 3) throw new Error('A day has exactly 3 goals')
  if (drafts.some((d) => !d.title.trim() || !d.yearlyGoalId)) throw new Error('Each goal needs a title and a yearly goal')
  await db.transaction('rw', db.dailyGoals, async () => {
    const existing = await db.dailyGoals.where('date').equals(date).sortBy('order')
    const rows: DailyGoal[] = drafts.map((d, i) => {
      const prev = existing[i]
      const same = prev && prev.title === d.title.trim() && prev.yearlyGoalId === d.yearlyGoalId
      return {
        id: prev?.id ?? newId(),
        date,
        order: i,
        title: d.title.trim(),
        yearlyGoalId: d.yearlyGoalId,
        source: d.source ?? 'user',
        completedAt: same ? prev.completedAt : undefined,
      }
    })
    await db.dailyGoals.where('date').equals(date).delete()
    await db.dailyGoals.bulkAdd(rows)
  })
}

export async function toggleDailyGoal(id: string): Promise<boolean> {
  const g = await db.dailyGoals.get(id)
  if (!g) return false
  const done = !g.completedAt
  await db.dailyGoals.update(id, { completedAt: done ? Date.now() : undefined })
  return done
}
