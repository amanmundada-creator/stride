import { db } from '../../db/schema'
import { newId } from '../../shared/id'
import type { DailyGoal, DateKey } from '../../shared/types'
import { recordPlan, recordStepToggle } from '../testmode/testStats'

/** yearlyGoalId '' means the step stands on its own (not linked to a yearly goal). */
export interface DraftGoal { title: string; yearlyGoalId: string; source?: 'user' | 'ai' }

/** Exactly three goals per day. Replaces whatever was set for that day before. */
export async function setDailyGoals(date: DateKey, drafts: DraftGoal[]) {
  if (drafts.length !== 3) throw new Error('A day has exactly 3 goals')
  if (drafts.some((d) => !d.title.trim())) throw new Error('Each step needs a title')
  let saved: DailyGoal[] = []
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
    saved = rows
  })
  // Test mode: only the date and each step's random ID and done state (never the text).
  await recordPlan(date, saved.map((r) => ({ id: r.id, done: !!r.completedAt })))
}

export async function toggleDailyGoal(id: string): Promise<boolean> {
  const g = await db.dailyGoals.get(id)
  if (!g) return false
  const done = !g.completedAt
  await db.dailyGoals.update(id, { completedAt: done ? Date.now() : undefined })
  await recordStepToggle(id, g.date, done)
  return done
}
