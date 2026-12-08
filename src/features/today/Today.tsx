import { useMemo } from 'react'
import { Link } from 'react-router'
import { useAllDailyGoals, useDailyGoals, useGoals, useProfile } from '../../db/hooks'
import { addDays, formatLong, todayKey } from '../../shared/dates'
import type { DailyGoal, YearlyGoal } from '../../shared/types'
import { SunriseRing, skyFor, type Sky } from '../../ui/SunriseRing'
import { IllustrationPlan } from '../../ui/Illustrations'
import { now } from '../../shared/clock'
import { useBreakpoint } from '../../ui/useBreakpoint'
import { useToast } from '../../ui/Toast'
import { IconArrow, IconFlame, IconMoon, IconPlus } from '../../ui/icons'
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
import { Day7Card } from '../testmode/Day7Card'
import { AskCoachCard } from '../coach/CoachChat'
import { StepPhoto } from '../photos/StepPhoto'
import { usePhotoStreak } from '../photos/photos'
import { isSkyUnlocked } from '../rewards/rewards'
import { IconCamera } from '../../ui/icons'

function greeting(h: number) {
  if (h < 5) return 'Still up'
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function GoalRow({ goal, yearly, onToggle }: { goal: DailyGoal; yearly?: YearlyGoal; onToggle: () => void }) {
  const done = !!goal.completedAt
  return (
    <li className="goal-row flex items-center" data-done={done}>
      <button
        onClick={onToggle}
        data-done={done}
        aria-pressed={done}
        className="goal-toggle flex min-h-[76px] min-w-0 flex-1 items-center gap-4 py-3 pr-2 pl-4 text-left hoverable"
      >
        <span className={cx('check-box grid size-9 shrink-0 place-items-center rounded-full border-2', done ? 'border-accent bg-accent' : 'border-line')}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path className="check-path" d="M5 12.5l4.5 4.5L19 7.5" stroke="var(--accent-ink)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className="min-w-0 flex-1">
          <span className={cx('block text-base font-medium transition-colors duration-200', done && 'text-muted')}>{goal.title}</span>
          {yearly && <span className="block truncate text-sm text-muted">{yearly.title}</span>}
        </span>
      </button>
      <StepPhoto step={goal} />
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
  const hour = now().getHours()
  const photoStreak = usePhotoStreak()
  // A reward sky the student picked, if it's still theirs; otherwise the time-of-day sky.
  const sky = isSkyUnlocked(profile?.ringSky, photoStreak?.longest ?? 0) ? profile!.ringSky as Sky : skyFor(hour)
  const bp = useBreakpoint()

  const onToggle = async (g: DailyGoal) => {
    const nowDone = await toggleDailyGoal(g.id)
    // A light tap on phones that support it, only when a step is completed.
    if (nowDone && 'vibrate' in navigator) navigator.vibrate?.(12)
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
      <p className="flex items-center gap-1.5 font-display text-2xl font-semibold md:text-3xl lg:text-4xl">
        <IconFlame width={22} height={22} className="text-band-sun-text" />
        <span className="tnum">{streak.current}</span> day{streak.current === 1 ? '' : 's'}
      </p>
      <p className="mt-1.5 max-w-[34ch] text-base leading-snug text-band-muted">{streakMessage(streak, today)}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <p className={cx('inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium', streak.freezeAvailableThisWeek ? 'bg-white/12 text-band-sun-text' : 'bg-white/8 text-band-muted')}>
          <IconMoon width={14} height={14} /> {streak.freezeAvailableThisWeek ? 'Rest day ready' : 'Rest day used'}
        </p>
        <Link to="/rewards" className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-white/12 px-3.5 text-sm font-medium text-band-ink hover:bg-white/20">
          <IconCamera width={14} height={14} /> {photoStreak?.current ? <><span aria-hidden>{photoStreak.current} day{photoStreak.current === 1 ? '' : 's'}</span><span className="sr-only">{photoStreak.current}-day photo streak</span></> : 'Photos'}
        </Link>
      </div>
    </>
  )
  const banners = <div className="space-y-3"><WellbeingCard /><ReminderBanners /></div>

  return (
    <div className="lg:pt-8">
      {/* The dawn band: the app's one big colour moment. */}
      <header className="dawn-band -mx-5 rounded-b-hero bg-band px-5 pt-8 pb-7 text-band-ink md:mx-0 md:mt-6 md:grid md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-8 md:rounded-hero md:px-10 md:py-9 lg:mt-0 lg:gap-12 lg:px-12 lg:py-10" style={{ paddingTop: 'max(2rem, env(safe-area-inset-top))' }}>
        <div className="min-w-0">
          <p className="text-sm text-band-muted">{formatLong(today)}</p>
          <h1 className="font-display text-3xl font-semibold tracking-[-0.015em] text-balance lg:text-4xl">{greeting(hour)}, {profile.name}</h1>
          <div className="mt-7 hidden md:block">{streakBlock}</div>
        </div>
        <section aria-label="Today's progress" className="mt-6 flex items-center gap-5 md:mt-0">
          <SunriseRing done={doneCount} size={bp === 'lg' ? 232 : bp === 'md' ? 200 : 168} sky={sky} label={`${doneCount} of 3 steps done today`} />
          <div className="min-w-0 flex-1 md:hidden">{streakBlock}</div>
        </section>
      </header>

      <div className="mt-6 md:mt-8 md:grid md:grid-cols-[minmax(0,1fr)_minmax(260px,300px)] md:gap-x-8 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)] lg:gap-x-12">
      <div className="min-w-0">
        <div className="mb-6 md:hidden">{banners}</div>

        <div className="mb-3 flex items-center justify-between gap-4">
          <h2 className="font-display text-xl font-semibold">Today&rsquo;s three</h2>
          {todays.length > 0 && (
            <Link to="/plan?for=today" className="inline-flex min-h-11 items-center rounded-full bg-accent-soft px-4 text-sm font-semibold text-accent-text hoverable">Change steps</Link>
          )}
        </div>
        {todays.length ? (
          <>
            <ul data-list className="divide-y divide-line overflow-hidden rounded-card bg-surface ring-1 ring-line">
              {todays.map((g) => <GoalRow key={g.id} goal={g} yearly={byId.get(g.yearlyGoalId)} onToggle={() => onToggle(g)} />)}
            </ul>
            {doneCount === 3 && <p className="fade-in mt-3 text-muted">All three done. That&rsquo;s a good day.</p>}
          </>
        ) : (
          <div className="flex flex-col gap-4 rounded-card bg-surface p-5 ring-1 ring-line sm:flex-row sm:items-center">
            <IllustrationPlan className="h-20 w-28 shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">Nothing set for today yet</span>
              <span className="text-sm text-muted">Pick three small steps. Link them to a yearly goal, or keep them just for today.</span>
            </span>
            <Link to="/plan?for=today" className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-control bg-accent px-5 font-semibold text-accent-ink press">
              <IconPlus width={18} height={18} /> Add today&rsquo;s steps
            </Link>
          </div>
        )}

        {bp === 'base' && <div className="mt-6"><Day7Card /></div>}
      </div>

      <aside className="min-w-0 md:pt-2">
        <div className="hidden md:mb-4 md:block">{banners}</div>
        {bp !== 'base' && <Day7Card />}
        <CoachTeaser />
        <AskCoachCard />
        <SundayCard />
        <YourDay />

        <div className="mt-8 rounded-card bg-surface p-5 ring-1 ring-line md:mt-4"><MoodPicker date={today} /></div>

        <h2 className="mt-8 mb-3 font-display text-xl font-semibold">Tonight</h2>
        {tomorrows?.length ? (
          <Link to="/plan" className="flex items-center justify-between gap-4 rounded-card bg-surface p-5 ring-1 ring-line hoverable">
            <span className="min-w-0">
              <span className="block font-medium">Tomorrow&rsquo;s three are set</span>
              <span className="block truncate text-sm text-muted">{tomorrows.map((t) => t.title).join(', ')}</span>
            </span>
            <span className="text-sm font-medium text-accent-text">Edit</span>
          </Link>
        ) : (
          <Link
            to="/plan"
            className={cx('flex items-center justify-between gap-4 rounded-card p-5 transition-colors', hour >= 18 ? 'bg-accent text-accent-ink' : 'bg-surface ring-1 ring-line hoverable')}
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
