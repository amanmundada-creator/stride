import { db } from '../../db/schema'
import { newId } from '../../shared/id'
import type { DateKey, MoodLevel } from '../../shared/types'

export const MOOD_LABELS: Record<MoodLevel, string> = { 1: 'Rough', 2: 'Low', 3: 'Okay', 4: 'Good', 5: 'Great' }

/** One mood per day. Tapping again replaces it. Stored apart from the journal. */
export async function setMood(date: DateKey, level: MoodLevel) {
  await db.transaction('rw', db.moods, async () => {
    const existing = await db.moods.where('date').equals(date).first()
    await db.moods.put({ id: existing?.id ?? newId(), date, level, at: Date.now() })
  })
}
