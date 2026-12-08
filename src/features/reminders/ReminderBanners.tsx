import { useEffect } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '../../db/schema'
import { useProfile } from '../../db/hooks'
import { todayKey } from '../../shared/dates'
import { IconBell, IconClose } from '../../ui/icons'
import { checkReminders, copyFor, scheduleReminders } from './reminders'

export function useReminderClock() {
  const profile = useProfile()
  const remindersJson = JSON.stringify(profile?.reminders ?? [])
  // Re-schedule ahead whenever reminders change (only does anything where timed notifications exist).
  useEffect(() => {
    void scheduleReminders(JSON.parse(remindersJson))
  }, [remindersJson])
  useEffect(() => {
    void checkReminders()
    const t = setInterval(() => void checkReminders(), 20_000)
    const onVis = () => document.visibilityState === 'visible' && void checkReminders()
    document.addEventListener('visibilitychange', onVis)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVis) }
  }, [])
}

export function ReminderBanners() {
  const profile = useProfile()
  const fires = useLiveQuery(() => db.reminderFires.where('date').equals(todayKey()).toArray().then((l) => l.filter((f) => !f.dismissed)), [])
  if (!profile || !fires?.length) return null
  return (
    <div className="space-y-2">
      {fires.map((f) => {
        const r = profile.reminders.find((x) => x.id === f.reminderId)
        if (!r) return null
        const copy = copyFor(r)
        return (
          <div key={f.id} role="status" className="fade-in flex items-center gap-3 rounded-control bg-accent-soft py-2 pr-1 pl-4 text-ink">
            <IconBell className="shrink-0 text-accent-text" />
            <Link to={copy.to} className="min-w-0 flex-1 py-1" onClick={() => db.reminderFires.update(f.id, { dismissed: true })}>
              <p className="font-medium">{copy.title}</p>
              <p className="text-sm text-muted">{copy.body}</p>
            </Link>
            <button aria-label="Dismiss reminder" className="grid size-12 shrink-0 place-items-center rounded-full" onClick={() => db.reminderFires.update(f.id, { dismissed: true })}>
              <IconClose width={20} height={20} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
