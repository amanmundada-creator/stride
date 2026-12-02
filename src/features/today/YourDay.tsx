import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { todayKey } from '../../shared/dates'
import { cx } from '../../ui/cx'

export function YourDay() {
  const today = todayKey()
  const status = useLiveQuery(async () => {
    const [m, e, habits, focus] = await Promise.all([
      db.routineRuns.get(`morning:${today}`),
      db.routineRuns.get(`evening:${today}`),
      db.habitLogs.where('date').equals(today).count(),
      db.focusSessions.where('date').equals(today).count(),
    ])
    return { morning: !!m?.completedAt, evening: !!e?.completedAt, habits, focus }
  }, [today])
  const tiles = [
    { to: '/routine/morning', label: 'Morning', sub: status?.morning ? 'Done' : 'Routine', done: status?.morning },
    { to: '/habits', label: 'Habits', sub: status?.habits ? `${status.habits} logged` : 'Log today', done: (status?.habits ?? 0) >= 3 },
    { to: '/focus', label: 'Focus', sub: status?.focus ? `${status.focus} today` : '25 min', done: (status?.focus ?? 0) > 0 },
    { to: '/routine/evening', label: 'Evening', sub: status?.evening ? 'Done' : 'Routine', done: status?.evening },
  ]
  return (
    <section className="mt-8">
      <h2 className="mb-3 font-display text-xl font-semibold">Your day</h2>
      <ul className="grid grid-cols-4 gap-2">
        {tiles.map((t) => (
          <li key={t.to}>
            <Link to={t.to} className={cx('flex h-[76px] flex-col justify-end rounded-[18px] p-3 ring-1 hoverable', t.done ? 'bg-accent-soft ring-accent/40' : 'bg-surface ring-line')}>
              <span className="text-[15px] font-medium leading-tight">{t.label}</span>
              <span className="truncate text-xs text-muted">{t.sub}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
