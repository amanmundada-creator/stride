import { useState } from 'react'
import { db, type Reminder } from '../../db/schema'
import { Button } from '../../ui/Button'
import { Toggle } from '../../ui/Toggle'
import { IconClose, IconPlus } from '../../ui/icons'
import { cx } from '../../ui/cx'
import { useToast } from '../../ui/Toast'
import { deliveryMode, newCustomReminder, showNotification } from './reminders'

const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

const MODE_COPY = {
  scheduled: 'Reminders are scheduled on this device and arrive even when Stride is closed.',
  'while-open': 'Phone notifications are on. This browser can only send them while Stride is open or running in the background; otherwise you’ll see a banner when you open the app.',
  'banners-only': 'Reminders show as banners inside Stride. Turn on phone notifications to get them on your lock screen too.',
} as const

export function RemindersSettings({ reminders }: { reminders: Reminder[] }) {
  const toast = useToast()
  const [perm, setPerm] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'denied')
  const save = (next: Reminder[]) => db.profile.update('me', { reminders: next })
  const patch = (id: string, p: Partial<Reminder>) => save(reminders.map((r) => (r.id === id ? { ...r, ...p } : r)))
  const mode = perm === 'granted' ? deliveryMode() : 'banners-only'

  return (
    <div>
      <ul data-list className="divide-y divide-line overflow-hidden rounded-card bg-surface ring-1 ring-line">
        {reminders.map((r) => (
          <li key={r.id} className="px-4 py-3">
            <div className="flex items-center gap-3">
              {r.kind === 'custom' ? (
                <>
                  <label htmlFor={`rl-${r.id}`} className="sr-only">Reminder name</label>
                  <input id={`rl-${r.id}`} value={r.label} maxLength={40} onChange={(e) => patch(r.id, { label: e.target.value })}
                    className="h-11 min-w-0 flex-1 rounded-control bg-transparent px-1 font-medium focus:bg-surface-2 focus:outline-none" />
                </>
              ) : (
                <span className="min-w-0 flex-1 font-medium">{r.label}</span>
              )}
              <input type="time" aria-label={`${r.label} time`} value={r.time} onChange={(e) => e.target.value && patch(r.id, { time: e.target.value })}
                className="h-11 rounded-control bg-surface-2 px-3 text-ink" />
              <Toggle checked={r.enabled} onChange={(v) => patch(r.id, { enabled: v })} label={`${r.label} on`} />
            </div>
            {r.kind === 'custom' && (
              <div className="mt-2 flex items-center gap-1.5">
                <div role="group" aria-label={`Days for ${r.label}`} className="flex flex-1 gap-1">
                  {DAYS.map((d, i) => {
                    const on = (r.days ?? []).includes(i)
                    return (
                      <button key={i} type="button" aria-pressed={on} aria-label={DAY_NAMES[i]}
                        onClick={() => patch(r.id, { days: on ? (r.days ?? []).filter((x) => x !== i) : [...(r.days ?? []), i].sort() })}
                        className={cx('grid size-10 place-items-center rounded-full text-sm font-medium transition-colors', on ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted')}>
                        {d}
                      </button>
                    )
                  })}
                </div>
                <button type="button" aria-label={`Delete ${r.label}`} onClick={() => save(reminders.filter((x) => x.id !== r.id))}
                  className="grid size-10 place-items-center rounded-full text-muted hoverable"><IconClose width={18} height={18} /></button>
              </div>
            )}
          </li>
        ))}
      </ul>
      {reminders.length < 8 && (
        <Button variant="ghost" className="mt-2" onClick={() => save([...reminders, newCustomReminder()])}>
          <IconPlus width={20} height={20} /> Add a reminder
        </Button>
      )}
      <p className="mt-3 text-sm text-muted">{perm === 'denied' ? 'Reminders show as banners inside Stride. Phone notifications are blocked for this site; you can allow them in your browser’s site settings.' : MODE_COPY[mode]}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {perm === 'default' && (
          <Button variant="secondary" onClick={async () => setPerm(await Notification.requestPermission())}>Turn on phone notifications</Button>
        )}
        {perm === 'granted' && (
          <Button variant="secondary" onClick={async () => {
            const ok = await showNotification('Stride test', 'Reminders will look like this.', 'stride-test', '/')
            toast(ok ? 'Test notification sent' : 'Couldn’t show a notification', ok ? undefined : 'Check this site’s notification setting')
          }}>Send a test notification</Button>
        )}
      </div>
    </div>
  )
}
