// Reminders at times the student chooses. Two ways they arrive:
//  1. Scheduled ahead by the service worker, on browsers that support timed
//     notifications (Notification Triggers). These fire even when Stride is closed.
//  2. Everywhere else, a clock in the app checks every 20 seconds while Stride is
//     open or in the background, shows a system notification if allowed, and
//     always leaves an in-app banner.
import { db, type Reminder } from '../../db/schema'
import { newId } from '../../shared/id'
import { addDays, fromKey, todayKey } from '../../shared/dates'

export const REMINDER_COPY: Record<Reminder['kind'], { title: string; body: string; to: string }> = {
  morning: { title: 'Your three for today', body: 'Three small steps. Start with the easiest one.', to: '/' },
  evening: { title: 'Wind down', body: 'A few private lines in your journal, then set tomorrow’s three.', to: '/plan' },
  custom: { title: 'A nudge you set', body: 'Open Stride when you have a moment.', to: '/' },
}

export const copyFor = (r: Reminder) => (r.kind === 'custom' ? { ...REMINDER_COPY.custom, title: r.label || REMINDER_COPY.custom.title } : REMINDER_COPY[r.kind])

export const defaultReminders = (): Reminder[] => [
  { id: newId(), kind: 'morning', label: 'Morning check-in', time: '07:30', enabled: true },
  { id: newId(), kind: 'evening', label: 'Evening journal + plan', time: '21:30', enabled: true },
]

export const newCustomReminder = (): Reminder => ({ id: newId(), kind: 'custom', label: 'Study block', time: '17:00', enabled: true, days: [0, 1, 2, 3, 4] })

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h! * 60 + m!
}
const weekday = (d: Date) => (d.getDay() + 6) % 7
export const onDay = (r: Reminder, d: Date) => !r.days || r.days.length === 0 || r.days.includes(weekday(d))

/** A reminder is due from its time until 3 hours later, once per day. */
export const FIRE_WINDOW_MIN = 180

export function dueReminders(reminders: Reminder[], firedIds: Set<string>, now = new Date()): Reminder[] {
  const mins = now.getHours() * 60 + now.getMinutes()
  const date = todayKey(now)
  return reminders.filter((r) => {
    if (!r.enabled || !onDay(r, now) || firedIds.has(`${r.id}:${date}`)) return false
    const t = toMinutes(r.time)
    return mins >= t && mins < t + FIRE_WINDOW_MIN
  })
}

/** The next occurrences of each enabled reminder within `days` days, soonest first. */
export function nextOccurrences(reminders: Reminder[], now = new Date(), days = 7): { reminder: Reminder; at: Date; date: string }[] {
  const out: { reminder: Reminder; at: Date; date: string }[] = []
  for (let i = 0; i <= days; i++) {
    const date = addDays(todayKey(now), i)
    const base = fromKey(date)
    for (const r of reminders) {
      if (!r.enabled || !onDay(r, base)) continue
      const at = new Date(base)
      const t = toMinutes(r.time)
      at.setHours(Math.floor(t / 60), t % 60, 0, 0)
      if (at.getTime() > now.getTime()) out.push({ reminder: r, at, date })
    }
  }
  return out.sort((a, b) => a.at.getTime() - b.at.getTime())
}

type TriggerCtor = new (timestamp: number) => unknown
const triggerCtor = (): TriggerCtor | null =>
  typeof window !== 'undefined' && 'TimestampTrigger' in window && typeof Notification !== 'undefined' && 'showTrigger' in Notification.prototype
    ? (window as unknown as { TimestampTrigger: TriggerCtor }).TimestampTrigger
    : null

export type DeliveryMode = 'scheduled' | 'while-open' | 'banners-only'

/** How reminders can reach this student on this browser, in plain terms for Settings. */
export function deliveryMode(): DeliveryMode {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return 'banners-only'
  return triggerCtor() ? 'scheduled' : 'while-open'
}

const icon = () => `${import.meta.env.BASE_URL}pwa-192x192.png`

/**
 * On browsers with timed notifications: replaces Stride's scheduled reminders
 * with the next week of occurrences. Elsewhere it does nothing, and the clock
 * in checkReminders covers delivery while the app is open.
 */
export async function scheduleReminders(reminders: Reminder[], now = new Date()) {
  const Trigger = triggerCtor()
  if (!Trigger || deliveryMode() !== 'scheduled') return 0
  const reg = await navigator.serviceWorker?.ready
  if (!reg) return 0
  const existing = await reg.getNotifications({ includeTriggered: true } as GetNotificationOptions)
  existing.filter((n) => n.tag.startsWith('stride-reminder:')).forEach((n) => n.close())
  const upcoming = nextOccurrences(reminders, now, 7)
  for (const o of upcoming) {
    const copy = copyFor(o.reminder)
    await reg.showNotification(copy.title, {
      body: copy.body, icon: icon(), tag: `stride-reminder:${o.reminder.id}:${o.date}`, data: { to: copy.to },
      showTrigger: new Trigger(o.at.getTime()),
    } as NotificationOptions)
  }
  return upcoming.length
}

export async function showNotification(title: string, body: string, tag: string, to: string) {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return false
  try {
    const reg = await navigator.serviceWorker?.getRegistration()
    if (reg) await reg.showNotification(title, { body, icon: icon(), tag, data: { to } })
    else new Notification(title, { body, icon: icon(), tag })
    return true
  } catch {
    return false
  }
}

/** Checks reminders, records fires (for the in-app banner) and shows a system notification if allowed. */
export async function checkReminders(now = new Date()) {
  const profile = await db.profile.get('me')
  if (!profile?.onboarded) return
  const date = todayKey(now)
  const fired = new Set((await db.reminderFires.where('date').equals(date).toArray()).map((f) => f.id))
  const scheduled = deliveryMode() === 'scheduled'
  for (const r of dueReminders(profile.reminders, fired, now)) {
    await db.reminderFires.put({ id: `${r.id}:${date}`, reminderId: r.id, date, firedAt: now.getTime(), dismissed: false })
    // Already delivered by the scheduled notification on browsers that support it.
    if (!scheduled) {
      const copy = copyFor(r)
      await showNotification(copy.title, copy.body, `stride-reminder:${r.id}:${date}`, copy.to)
    }
  }
}
