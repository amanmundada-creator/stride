import { useMemo } from 'react'
import { Link } from 'react-router'
import { useAllDailyGoals, useDailyGoals, useGoals, useProfile } from '../../db/hooks'
import { addDays, formatLong, todayKey } from '../../shared/dates'
import type { DailyGoal, YearlyGoal } from '../../shared/types'
import { SunriseRing } from '../../ui/SunriseRing'
import { useToast } from '../../ui/Toast'
import { IconArrow, IconFlame, IconMoon } from '../../ui/icons'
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
        className="goal-row flex min-h-[76px] w-full items-center gap-4 px-4 py-3 text-left hoverable"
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

  const streakBlock = streak && (
    <>
      <p className="flex items-center gap-1.5 font-display text-2xl font-semibold lg:text-4xl">
        <IconFlame width={22} height={22} className="text-band-sun-text" />
        <span className="tnum">{streak.current}</span> day{streak.current === 1 ? '' : 's'}
      </p>
      <p className="mt-1.5 max-w-[34ch] text-[15px] leading-snug text-band-muted lg:text-base">{streakMessage(streak, today)}</p>
      <p className={cx('mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium', streak.freezeAvailableThisWeek ? 'bg-white/12 text-band-sun-text' : 'bg-white/8 text-band-muted')}>
        <IconMoon width={14} height={14} /> {streak.freezeAvailableThisWeek ? 'Rest day ready' : 'Rest day used'}
      </p>
    </>
  )
  const banners = <div className="space-y-3"><WellbeingCard /><ReminderBanners /></div>

  return (
    <div className="lg:pt-8">
      {/* The dawn band: the app's one big colour moment. */}
      <header className="dawn-band -mx-5 rounded-b-[32px] bg-band px-5 pt-8 pb-7 text-band-ink lg:mx-0 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:gap-12 lg:rounded-[32px] lg:px-12 lg:py-10" style={{ paddingTop: 'max(2rem, env(safe-area-inset-top))' }}>
        <div className="min-w-0">
          <p className="text-sm text-band-muted">{formatLong(today)}</p>
          <h1 className="font-display text-[32px] leading-tight font-semibold tracking-[-0.015em] lg:text-[44px]">{greeting(hour)}, {profile.name}</h1>
          <div className="mt-8 hidden lg:block">{streakBlock}</div>
        </div>
        <section aria-label="Today's progress" className="mt-6 flex items-center gap-5 lg:mt-0">
          <span className="lg:hidden"><SunriseRing done={doneCount} size={168} label={`${doneCount} of 3 steps done today`} /></span>
          <span className="hidden lg:block"><SunriseRing done={doneCount} size={232} label={`${doneCount} of 3 steps done today`} /></span>
          <div className="min-w-0 flex-1 lg:hidden">{streakBlock}</div>
        </section>
      </header>

      <div className="mt-6 lg:mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)] lg:gap-x-12">
      <div className="min-w-0">
        <div className="mb-6 lg:hidden">{banners}</div>

        <h2 className="mb-3 font-display text-xl font-semibold">Today&rsquo;s three</h2>
        {todays.length ? (
          <>
            <ul data-list className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface ring-1 ring-line">
              {todays.map((g) => <GoalRow key={g.id} goal={g} yearly={byId.get(g.yearlyGoalId)} onToggle={() => onToggle(g)} />)}
            </ul>
            {doneCount === 3 && <p className="fade-in mt-3 text-muted">All three done. That&rsquo;s a good day.</p>}
          </>
        ) : (
          <Link to="/plan?for=today" className="flex items-center justify-between rounded-[22px] border border-dashed border-line p-5 hoverable">
            <span>
              <span className="block font-medium">Nothing set for today yet</span>
              <span className="text-sm text-muted">Pick three small steps now.</span>
            </span>
            <IconArrow className="text-accent-text" />
          </Link>
        )}

      </div>

      <aside className="min-w-0 lg:pt-2">
        <div className="hidden lg:mb-4 lg:block">{banners}</div>
        <CoachTeaser />
        <SundayCard />
        <YourDay />

        <div className="mt-8 rounded-[22px] bg-surface p-5 ring-1 ring-line lg:mt-4"><MoodPicker date={today} /></div>

        <h2 className="mt-8 mb-3 font-display text-xl font-semibold">Tonight</h2>
        {tomorrows?.length ? (
          <Link to="/plan" className="flex items-center justify-between gap-4 rounded-[22px] bg-surface p-5 ring-1 ring-line hoverable">
            <span className="min-w-0">
              <span className="block font-medium">Tomorrow&rsquo;s three are set</span>
              <span className="block truncate text-sm text-muted">{tomorrows.map((t) => t.title).join(', ')}</span>
            </span>
            <span className="text-sm font-medium text-accent-text">Edit</span>
          </Link>
        ) : (
          <Link
            to="/plan"
            className={cx('flex items-center justify-between gap-4 rounded-[22px] p-5 transition-colors', hour >= 18 ? 'bg-accent text-accent-ink' : 'bg-surface ring-1 ring-line hoverable')}
          >
            <span>
              <span className="block font-semibold">Journal, then plan tomorrow</span>
              <span className={cx('text-sm', hour >= 18 ? 'opacity-85' : 'text-muted')}>About 5 minutes. Best done before bed.</span>
            </span>
            <IconArrow />
          </Link>
        )}
      </aside>
      </div>
    </div>
  )
}
