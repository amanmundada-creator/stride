import { db, type HabitId, type HabitLog } from '../../db/schema'
import { addDays } from '../../shared/dates'
import type { DateKey } from '../../shared/types'

export interface HabitDef {
  id: HabitId
  label: string
  unit: string
  kind: 'count' | 'toggle'
  target: number
  step: number
  max: number
  /** For screen time, less is better. */
  lowerIsBetter?: boolean
}

export const HABITS: HabitDef[] = [
  { id: 'water', label: 'Water', unit: 'glasses', kind: 'count', target: 8, step: 1, max: 20 },
  { id: 'steps', label: 'Steps', unit: 'steps', kind: 'count', target: 6000, step: 500, max: 40000 },
  { id: 'sleep', label: 'Sleep', unit: 'hours', kind: 'count', target: 8, step: 0.5, max: 14 },
  { id: 'no_sugar', label: 'No added sugar', unit: '', kind: 'toggle', target: 1, step: 1, max: 1 },
  { id: 'screen', label: 'Screen time', unit: 'hours', kind: 'count', target: 3, step: 0.5, max: 16, lowerIsBetter: true },
]

export const logId = (habit: HabitId, date: DateKey) => `${habit}:${date}`

export async function setHabit(habit: HabitId, date: DateKey, value: number, source: HabitLog['source'] = 'manual') {
  await db.habitLogs.put({ id: logId(habit, date), habit, date, value, source })
}

export function metTarget(def: HabitDef, value: number | undefined): boolean {
  if (value == null) return false
  return def.lowerIsBetter ? value <= def.target : value >= def.target
}

/**
 * MOCK "Health sync": fills steps and sleep for today and any missing days in
 * the last week with plausible simulated numbers. No health app is contacted.
 */
export async function mockHealthSync(today: DateKey, seed = Date.now()) {
  let x = seed % 2147483647
  const rand = () => ((x = (x * 48271) % 2147483647) / 2147483647)
  const existing = new Set((await db.habitLogs.where('date').aboveOrEqual(addDays(today, -6)).toArray()).map((l) => l.id))
  const rows: HabitLog[] = []
  for (let i = 0; i < 7; i++) {
    const d = addDays(today, -i)
    if (!existing.has(logId('steps', d)) || i === 0) rows.push({ id: logId('steps', d), habit: 'steps', date: d, value: Math.round((3500 + rand() * 6000) / 100) * 100, source: 'health_mock' })
    if (!existing.has(logId('sleep', d))) rows.push({ id: logId('sleep', d), habit: 'sleep', date: d, value: Math.round((6 + rand() * 2.5) * 2) / 2, source: 'health_mock' })
  }
  await db.habitLogs.bulkPut(rows)
  return rows.length
}
