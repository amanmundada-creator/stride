import { db, type Routine, type RoutineItem } from '../../db/schema'
import { newId } from '../../shared/id'
import type { DateKey } from '../../shared/types'

const item = (label: string, minutes = 0): RoutineItem => ({ id: newId(), label, minutes })

export const DEFAULT_ROUTINES: Record<Routine['id'], () => RoutineItem[]> = {
  morning: () => [item('Glass of water'), item('Make your bed'), item('Stretch', 5), item('Breakfast'), item('Look at today’s three', 1)],
  evening: () => [item('Pack your bag for tomorrow'), item('Phone charging outside your room'), item('Journal and plan tomorrow', 5), item('Read something fun', 10), item('Lights out')],
}

export async function getRoutine(kind: Routine['id']): Promise<Routine> {
  const r = await db.routines.get(kind)
  if (r) return r
  const fresh = { id: kind, items: DEFAULT_ROUTINES[kind]() }
  await db.routines.put(fresh)
  return fresh
}

export const runId = (kind: Routine['id'], date: DateKey) => `${kind}:${date}`

export async function toggleItem(kind: Routine['id'], date: DateKey, itemId: string, allIds: string[], force?: boolean) {
  const id = runId(kind, date)
  const run = (await db.routineRuns.get(id)) ?? { id, date, kind, doneItemIds: [] }
  const has = run.doneItemIds.includes(itemId)
  const on = force ?? !has
  const done = on ? [...new Set([...run.doneItemIds, itemId])] : run.doneItemIds.filter((x) => x !== itemId)
  const complete = allIds.every((x) => done.includes(x))
  await db.routineRuns.put({ ...run, doneItemIds: done, completedAt: complete ? (run.completedAt ?? Date.now()) : undefined })
}

/** Remaining milliseconds for a timer that ends at `endsAt`, never negative. */
export const remaining = (endsAt: number, now = Date.now()) => Math.max(0, endsAt - now)
export const mmss = (ms: number) => {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
