import { db, type Reminder } from '../../db/schema'
import { newId } from '../../shared/id'
import { todayKey } from '../../shared/dates'

export const REMINDER_COPY: Record<Reminder['kind'], { title: string; body: string; to: string }> = {
  morning: { title: 'Your three for today', body: 'Three small steps. Start with the easiest one.', to: '/' },
  evening: { title: 'Wind down', body: 'A few private lines in your journal, then set tomorrow’s three.', to: '/plan' },
}

export const defaultReminders = (): Reminder[] => [
  { id: newId(), kind: 'morning', label: 'Morning check-in', time: '07:30', enabled: true },
  { id: newId(), kind: 'evening', label: 'Evening journal + plan', time: '21:30', enabled: true },
]

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h! * 60 + m!
}

/** A reminder is due from its time until 3 hours later, once per day. */
export const FIRE_WINDOW_MIN = 180

export function dueReminders(reminders: Reminder[], firedIds: Set<string>, now = new Date()): Reminder[] {
  const mins = now.getHours() * 60 + now.getMinutes()
  const date = todayKey(now)
  return reminders.filter((r) => {
    if (!r.enabled || firedIds.has(`${r.id}:${date}`)) return false
    const t = toMinutes(r.time)
    return mins >= t && mins < t + FIRE_WINDOW_MIN
  })
}

/** Checks reminders, records fires, and shows a system notification if allowed. */
export async function checkReminders(now = new Date()) {
  const profile = await db.profile.get('me')
  if (!profile?.onboarded) return
  const date = todayKey(now)
  const fired = new Set((await db.reminderFires.where('date').equals(date).toArray()).map((f) => f.id))
  for (const r of dueReminders(profile.reminders, fired, now)) {
    await db.reminderFires.put({ id: `${r.id}:${date}`, reminderId: r.id, date, firedAt: now.getTime(), dismissed: false })
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      const copy = REMINDER_COPY[r.kind]
      try {
        const reg = await navigator.serviceWorker?.getRegistration()
        if (reg) await reg.showNotification(copy.title, { body: copy.body, icon: `${import.meta.env.BASE_URL}pwa-192x192.png`, tag: r.id, data: { to: copy.to } })
        else new Notification(copy.title, { body: copy.body, icon: `${import.meta.env.BASE_URL}pwa-192x192.png`, tag: r.id })
      } catch {
        // The in-app banner still shows.
      }
    }
  }
}
