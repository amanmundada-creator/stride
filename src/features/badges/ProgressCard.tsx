import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { useAllDailyGoals } from '../../db/hooks'
import { useStreak } from '../streaks/useStreak'
import { Card } from '../../ui/Card'
import { cx } from '../../ui/cx'
import { IconCheck } from '../../ui/icons'
import { computeBadges, levelFor, points } from './badges'

export function ProgressCard() {
  const streak = useStreak()
  const steps = useAllDailyGoals()
  const counts = useLiveQuery(async () => {
    // Plain reads, then de-duplicate here: Safari can fail on key cursors ("Unable to open cursor").
    const [journalRows, focus, runs, habitRows, reviews] = await Promise.all([
      db.journalEntries.toArray(),
      db.focusSessions.count(),
      db.routineRuns.toArray(),
      db.habitLogs.toArray(),
      db.weeklyReviews.count(),
    ])
    const journal = new Set(journalRows.map((r) => r.date))
    const habitLogs = new Set(habitRows.map((r) => r.date))
    const done = runs.filter((r) => r.completedAt)
    return { journalDays: journal.size, focusSessions: focus, routinesDone: done.length, morningRoutines: done.filter((r) => r.kind === 'morning').length, habitDays: habitLogs.size, weeklyReviews: reviews }
  }, [])
  const data = useMemo(() => {
    if (!streak || !counts || !steps) return null
    const input = { streak, ...counts, anyStepDone: steps.some((s) => s.completedAt) }
    return { lvl: levelFor(points(input)), badges: computeBadges(input) }
  }, [streak, counts, steps])
  if (!data) return null
  const { lvl, badges } = data
  return (
    <section className="mt-6">
      <Card>
        <p className="text-sm text-muted">Level {lvl.level}</p>
        <p className="font-display text-2xl font-semibold">{lvl.name}</p>
        {lvl.next && (
          <>
            <div className="mt-3 h-2 rounded-full bg-surface-2" role="progressbar" aria-valuenow={lvl.points} aria-valuemax={lvl.next.at} aria-label={`${lvl.next.toGo} points to ${lvl.next.name}`}>
              <div className="h-full rounded-full bg-sun-arc" style={{ width: `${Math.min(100, (lvl.points / lvl.next.at) * 100)}%` }} />
            </div>
            <p className="tnum mt-2 text-sm text-muted">{lvl.next.toGo} more to {lvl.next.name}. Points come from showing up, never from perfect days.</p>
          </>
        )}
      </Card>
      <h2 className="mt-6 mb-3 font-display text-lg font-semibold">Badges <span className="text-sm font-normal text-muted">{badges.filter((b) => b.earned).length} of {badges.length}</span></h2>
      <ul className="grid grid-cols-2 gap-2">
        {badges.map((b) => (
          <li key={b.id} className={cx('rounded-card p-3.5 ring-1', b.earned ? 'bg-surface ring-line' : 'bg-transparent ring-line/70')}>
            <p className={cx('flex items-center gap-1.5 font-medium', !b.earned && 'text-muted')}>
              {b.earned && <IconCheck width={16} height={16} className="text-accent-text" />}{b.title}
            </p>
            <p className="mt-1 text-xs leading-snug text-muted">{b.detail}</p>
            {!b.earned && b.progress && <p className="tnum mt-1.5 text-xs font-medium text-muted">{b.progress[0]} of {b.progress[1]}</p>}
          </li>
        ))}
      </ul>
    </section>
  )
}
