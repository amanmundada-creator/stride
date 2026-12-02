import { useMemo } from 'react'
import { Link } from 'react-router'
import { useAllDailyGoals, useDailyGoals, useGoals, useProfile } from '../../db/hooks'
import { addDays, formatLong, todayKey } from '../../shared/dates'
import type { DailyGoal, YearlyGoal } from '../../shared/types'
import { Card } from '../../ui/Card'
import { ProgressRing } from '../../ui/ProgressRing'
import { useToast } from '../../ui/Toast'
import { IconArrow, IconFlame, IconSnow } from '../../ui/icons'
import { cx } from '../../ui/cx'
import { toggleDailyGoal } from '../daily/dailyRepo'
import { formatPercent, progressFor } from '../goals/goalsRepo'
import { ReminderBanners } from '../reminders/ReminderBanners'
import { streakMessage } from '../streaks/streaks'
import { useStreak } from '../streaks/useStreak'
import { MoodPicker } from '../mood/MoodPicker'
import { WellbeingCard } from '../wellbeing/WellbeingCard'
import { CoachTeaser } from '../coach/CoachScreen'
import { SundayCard } from '../weekly/WeeklyReview'
import { YourDay } from './YourDay'

function greeting(h = new Date().getHours()) {
  if (h < 5) return 'Still up'
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function GoalRow({ goal, yearly, onToggle }: { goal: DailyGoal; yearly?: YearlyGoal; onToggle: () => void }) {
  const done = !!goal.completedAt
  return (
    <li>
      <button
        onClick={onToggle}
        data-done={done}
        aria-pressed={done}
        className="goal-row flex min-h-[76px] w-full items-center gap-4 rounded-[20px] bg-surface px-4 py-3 text-left ring-1 ring-line hoverable"
      >
        <span className={cx('check-box grid size-9 shrink-0 place-items-center rounded-full border-2', done ? 'border-accent bg-accent' : 'border-line')}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path className="check-path" d="M5 12.5l4.5 4.5L19 7.5" stroke="var(--accent-ink)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="min-w-0 flex-1">
          <span className={cx('block text-[17px] font-medium transition-colors duration-200', done && 'text-muted line-through decoration-muted/50')}>{goal.title}</span>
          {yearly && <span className="block truncate text-sm text-muted">{yearly.title}</span>}
        </span>
      </button>
    </li>
  )
}

export function Today() {
  const profile = useProfile()
  const today = todayKey()
  const tomorrow = addDays(today, 1)
  const todays = useDailyGoals(today)
  const tomorrows = useDailyGoals(tomorrow)
  const goals = useGoals()
  const all = useAllDailyGoals()
  const streak = useStreak()
  const toast = useToast()
  const byId = useMemo(() => new Map(goals?.map((g) => [g.id, g])), [goals])
  const doneCount = todays?.filter((g) => g.completedAt).length ?? 0
  const hour = new Date().getHours()

  const onToggle = async (g: DailyGoal) => {
    const nowDone = await toggleDailyGoal(g.id)
    const yearly = byId.get(g.yearlyGoalId)
    if (nowDone && yearly && all) {
      const done = all.filter((x) => x.yearlyGoalId === yearly.id && (x.completedAt || x.id === g.id)).length
      const p = progressFor(yearly, done)
      toast(`This moved you ${formatPercent(p.perStep)}% closer`, `${yearly.title} · step ${p.done} of ${p.total}`)
    }
  }

  if (!todays || !goals || !profile) return null

  return (
    <div className="pt-8">
      <p className="text-sm text-muted">{formatLong(today)}</p>
      <h1 className="font-display text-[32px] leading-tight font-semibold">{greeting(hour)}, {profile.name}</h1>

      <div className="mt-5 space-y-3"><WellbeingCard /><ReminderBanners /></div>

      <Card className="mt-4 flex items-center gap-5">
        <ProgressRing value={todays.length ? doneCount / 3 : 0} size={104} label={`${doneCount} of 3 done today`}>
          <span className="text-center">
            <span className="tnum block font-display text-3xl leading-none font-semibold">{doneCount}<span className="text-lg text-muted">/3</span></span>
          </span>
        </ProgressRing>
        {streak && (
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 font-display text-xl font-semibold">
              <IconFlame width={20} height={20} className="text-accent-text" />
              <span className="tnum">{streak.current}</span> day{streak.current === 1 ? '' : 's'}
            </p>
            <p className="mt-1 text-sm leading-snug text-muted">{streakMessage(streak, today)}</p>
            <p className={cx('mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium', streak.freezeAvailableThisWeek ? 'bg-surface-2 text-ink' : 'bg-surface-2 text-muted')}>
              <IconSnow width={14} height={14} /> {streak.freezeAvailableThisWeek ? 'Weekly freeze ready' : 'Freeze used this week'}
            </p>
          </div>
        )}
      </Card>

      <h2 className="mt-8 mb-3 font-display text-xl font-semibold">Today&rsquo;s three</h2>
      {todays.length ? (
        <>
          <ul className="space-y-2">
            {todays.map((g) => <GoalRow key={g.id} goal={g} yearly={byId.get(g.yearlyGoalId)} onToggle={() => onToggle(g)} />)}
          </ul>
          {doneCount === 3 && <p className="fade-in mt-3 text-center text-muted">All three done. That&rsquo;s a good day.</p>}
        </>
      ) : (
        <Link to="/plan?for=today" className="flex items-center justify-between rounded-[20px] border border-dashed border-line p-5 hoverable">
          <span>
            <span className="block font-medium">Nothing set for today yet</span>
            <span className="text-sm text-muted">Pick three small steps now.</span>
          </span>
          <IconArrow className="text-accent-text" />
        </Link>
      )}

      <CoachTeaser />
      <SundayCard />
      <YourDay />

      <Card className="mt-8"><MoodPicker date={today} /></Card>

      <h2 className="mt-8 mb-3 font-display text-xl font-semibold">Tonight</h2>
      {tomorrows?.length ? (
        <Link to="/plan" className="flex items-center justify-between rounded-[20px] bg-surface p-5 ring-1 ring-line hoverable">
          <span>
            <span className="block font-medium">Tomorrow&rsquo;s three are set</span>
            <span className="text-sm text-muted">{tomorrows.map((t) => t.title).join(' · ')}</span>
          </span>
          <span className="text-sm font-medium text-accent-text">Edit</span>
        </Link>
      ) : (
        <Link
          to="/plan"
          className={cx('flex items-center justify-between rounded-[20px] p-5 transition-colors', hour >= 18 ? 'bg-accent text-accent-ink' : 'bg-surface ring-1 ring-line hoverable')}
        >
          <span>
            <span className="block font-semibold">Journal, then plan tomorrow</span>
            <span className={cx('text-sm', hour >= 18 ? 'opacity-80' : 'text-muted')}>About 5 minutes. Best done before bed.</span>
          </span>
          <IconArrow />
        </Link>
      )}
    </div>
  )
}
