import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { todayKey } from '../../shared/dates'
import { cx } from '../../ui/cx'
import { IconCheck } from '../../ui/icons'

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
    <section className="mt-8 md:mt-4">
      <h2 className="mb-4 font-display text-xl font-semibold">Your day</h2>
      {/* A day line, morning to evening: one track, four stops. */}
      <ol className="relative grid grid-cols-4">
        <span aria-hidden className="absolute top-[15px] right-[12.5%] left-[12.5%] h-0.5 rounded-full bg-line" />
        {tiles.map((t) => (
          <li key={t.to} className="relative">
            <Link to={t.to} className="group flex min-h-[88px] flex-col items-center rounded-control px-1 pb-2 text-center">
              <span className={cx('relative grid size-8 place-items-center rounded-full ring-2 transition-colors duration-150', t.done ? 'bg-accent text-accent-ink ring-accent' : 'bg-bg text-muted ring-line group-hover:ring-accent')}>
                {t.done ? <IconCheck width={16} height={16} /> : <span className="size-2 rounded-full bg-current" />}
              </span>
              <span className="mt-2 text-base leading-tight font-medium">{t.label}</span>
              <span className="mt-0.5 max-w-full truncate text-xs text-muted">{t.sub}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}
