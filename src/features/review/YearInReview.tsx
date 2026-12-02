import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { useAllDailyGoals, useGoals } from '../../db/hooks'
import { formatLong, formatShort, fromKey, todayKey } from '../../shared/dates'
import { Card } from '../../ui/Card'
import { TopBar } from '../../ui/TopBar'
import { ColumnChart } from '../../ui/charts/ColumnChart'
import { IconLock } from '../../ui/icons'
import { MOOD_LABELS } from '../mood/moodRepo'
import { MoodFace } from '../mood/MoodPicker'
import { computeReview } from './stats'
import { PremiumGate, usePremium } from '../pricing/PremiumGate'

const pct = (x: number) => `${Math.round(x * 100)}%`
const one = (x: number) => x.toFixed(1)

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="rounded-[20px] bg-surface p-4 ring-1 ring-line">
      <p className="tnum font-display text-[32px] leading-none font-semibold">{value}</p>
      <p className="mt-2 text-sm text-muted">{label}</p>
    </div>
  )
}

export function YearInReview() {
  const premium = usePremium()
  if (premium === false) return <><TopBar title="Your year so far" /><PremiumGate feature="insights">{null}</PremiumGate></>
  return premium ? <YearInReviewBody /> : null
}

function YearInReviewBody() {
  const daily = useAllDailyGoals()
  const goals = useGoals()
  const moods = useLiveQuery(() => db.moods.toArray(), [])
  // Only dates are read from the journal table; entries stay encrypted.
  const journalDates = useLiveQuery(() => db.journalEntries.orderBy('date').keys() as Promise<string[]>, [])
  const today = todayKey()
  const r = useMemo(
    () => (daily && goals && moods && journalDates ? computeReview({ dailyGoals: daily, moods, goals, journalDates, today }) : null),
    [daily, goals, moods, journalDates, today],
  )
  if (!r) return <TopBar title="Your year so far" />

  if (!r.since) {
    return (
      <>
        <TopBar title="Your year so far" />
        <p className="mt-6 text-muted">Your review fills in as you go. Check back after a week of steps and check-ins.</p>
      </>
    )
  }

  const bestWeekday = [...r.weekday].filter((w) => w.planned >= 3).sort((a, b) => b.rate - a.rate)[0]

  return (
    <div className="pb-10">
      <TopBar title="Your year so far" />
      <p className="text-muted">Since {formatShort(r.since)}, {r.daysTracked} days in.</p>
      <p className="mt-1 flex items-center gap-1.5 text-xs text-muted"><IconLock width={14} height={14} /> Worked out on this phone. Never uploaded.</p>

      <div className="mt-5 grid grid-cols-2 gap-2">
        <Stat value={r.daysShownUp} label="days you showed up" />
        <Stat value={r.longestStreak} label="longest streak" />
        <Stat value={r.stepsDone} label="steps completed" />
        <Stat value={r.fullDays} label="days with all three" />
      </div>

      {r.moodWeekly.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-xl font-semibold">Mood, week by week</h2>
          <Card className="mt-3">
            <ColumnChart
              title="Average mood each week, 1 to 5"
              summary={`Average mood each week · ${r.moodCheckIns} check-ins`}
              tableHeaders={['Week starting', 'Average mood']}
              max={5}
              ticks={[{ value: 0, label: '' }, { value: 1, label: 'Rough' }, { value: 3, label: 'Okay' }, { value: 5, label: 'Great' }]}
              showEveryLabel={r.moodWeekly.length <= 6}
              data={r.moodWeekly.map((w) => ({
                key: w.weekStart,
                label: formatShort(w.weekStart),
                value: w.avg,
                tooltip: `Week of ${formatShort(w.weekStart)} · ${one(w.avg)} (${MOOD_LABELS[Math.round(w.avg) as 1]}) · ${w.count} check-in${w.count === 1 ? '' : 's'}`,
              }))}
            />
          </Card>
          {r.moodFullVsOther && (
            <p className="mt-3 text-[15px] leading-relaxed text-muted">
              On days you finished all three, your mood averaged <strong className="text-ink">{one(r.moodFullVsOther.full)}</strong>. On other days, <strong className="text-ink">{one(r.moodFullVsOther.other)}</strong>.
              {r.moodFullVsOther.full > r.moodFullVsOther.other + 0.2 && ' Small steps and good days tend to go together.'}
            </p>
          )}
        </section>
      )}

      {r.bestDays.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-xl font-semibold">Some of your best days</h2>
          <ul className="mt-3 space-y-2">
            {r.bestDays.map((d) => (
              <li key={d.date} className="flex items-center gap-4 rounded-[20px] bg-surface p-4 ring-1 ring-line">
                {d.mood ? <span className="text-accent-text"><MoodFace level={d.mood} size={32} /></span> : null}
                <span>
                  <span className="block font-medium">{formatLong(d.date)}</span>
                  <span className="text-sm text-muted">All three done{d.mood ? `, feeling ${MOOD_LABELS[d.mood].toLowerCase()}` : ''}</span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h2 className="font-display text-xl font-semibold">Which days work for you</h2>
        <Card className="mt-3">
          <ColumnChart
            title="Share of steps completed by weekday"
            summary={bestWeekday ? `${bestWeekday.dayLong}s are your strongest: ${pct(bestWeekday.rate)} of steps done` : 'Steps completed by weekday'}
            tableHeaders={['Weekday', 'Steps completed']}
            max={1}
            ticks={[{ value: 0, label: '0%' }, { value: 0.5, label: '50%' }, { value: 1, label: '100%' }]}
            data={r.weekday.map((w) => ({ key: w.day, label: w.day, value: w.rate, tooltip: `${w.dayLong}: ${pct(w.rate)} · ${w.done} of ${w.planned} steps` }))}
          />
        </Card>
        <p className="mt-3 text-[15px] text-muted">Overall you&rsquo;ve completed <strong className="text-ink">{pct(r.completionRate)}</strong> of the steps you set. Steady beats perfect.</p>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-xl font-semibold">By goal</h2>
        <ul className="mt-3 space-y-4">
          {r.perGoal.map((g) => (
            <li key={g.goalId}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="min-w-0 truncate font-medium">{g.title}</span>
                <span className="tnum shrink-0 text-sm text-muted">{g.done} of {g.planned} · {pct(g.rate)}</span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-2" role="img" aria-label={`${g.title}: ${pct(g.rate)} of steps completed`}>
                <div className="h-full rounded-full bg-chart" style={{ width: `${Math.max(g.rate * 100, 2)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8 grid grid-cols-2 gap-2">
        <Stat value={r.entriesWritten} label="journal entries" />
        <Stat value={r.moodCheckIns} label="mood check-ins" />
      </section>
      <p className="mt-6 text-xs text-muted">Computed {fromKey(today).toLocaleDateString('en-IN')} from data on this device.</p>
    </div>
  )
}
