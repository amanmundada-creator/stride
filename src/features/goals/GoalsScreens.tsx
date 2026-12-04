import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { useAllDailyGoals, useGoals, useMilestones } from '../../db/hooks'
import { daysBetween, monthName, todayKey } from '../../shared/dates'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import { TopBar } from '../../ui/TopBar'
import { IconArrow, IconPlus } from '../../ui/icons'
import { cx } from '../../ui/cx'
import { CATEGORIES } from './categories'
import { GoalBuilder } from './GoalBuilder'
import { currentMonthIndex, deleteGoal, formatPercent, progressFor } from './goalsRepo'
import { GoalPlanCard } from '../coach/GoalPlanCard'
import { ReadingList } from '../resources/ResourcesScreen'
import { matchResources } from '../resources/resources'
import { MIN_GOALS } from '../onboarding/Onboarding'

function useDoneCounts() {
  const all = useAllDailyGoals()
  return useMemo(() => {
    const m = new Map<string, number>()
    all?.forEach((g) => g.completedAt && m.set(g.yearlyGoalId, (m.get(g.yearlyGoalId) ?? 0) + 1))
    return m
  }, [all])
}

export function GoalsList() {
  const goals = useGoals()
  const done = useDoneCounts()
  return (
    <div>
      <header className="flex items-end justify-between pt-8 pb-5 lg:pt-12">
        <h1 className="font-display text-3xl font-semibold">Goals</h1>
        <Link to="/goals/new" className="flex h-12 items-center gap-1.5 rounded-full bg-surface-2 pr-4 pl-3 font-medium hoverable">
          <IconPlus width={20} height={20} /> Add
        </Link>
      </header>
      <nav aria-label="Look back and plan" className="mb-6">
        <ul data-list className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface ring-1 ring-line lg:grid lg:grid-cols-4 lg:divide-x lg:divide-y-0">
          {[
            { to: '/review', title: 'Your year so far', sub: 'Mood, best days, what works' },
            { to: '/weekly', title: 'Weekly review', sub: 'Look back, plan next week' },
            { to: '/coach', title: 'Coach ideas', sub: 'Adjustments to approve' },
            { to: '/resources', title: 'Reading', sub: 'Short, practical tips' },
          ].map((l) => (
            <li key={l.to}>
              <Link to={l.to} className="flex min-h-16 items-center justify-between gap-3 px-5 py-3 hoverable">
                <span className="min-w-0">
                  <span className="block font-medium">{l.title}</span>
                  <span className="block truncate text-sm text-muted">{l.sub}</span>
                </span>
                <IconArrow width={20} height={20} className="shrink-0 text-accent-text lg:hidden" />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <ul data-list className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface ring-1 ring-line">
        {goals?.map((g) => {
          const p = progressFor(g, done.get(g.id) ?? 0)
          return (
            <li key={g.id}>
              <Link to={`/goals/${g.id}`} className="block px-5 py-5 hoverable lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(240px,320px)] lg:items-center lg:gap-8">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-display text-xl leading-snug font-semibold">{g.title}</p>
                  <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-medium text-muted">{CATEGORIES[g.category].label}</span>
                </div>
                <div className="mt-4 lg:mt-0">
                  <div className="h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={Math.round(p.percent)} aria-valuemin={0} aria-valuemax={100} aria-label={`${g.title} progress`}>
                    <div className="h-full rounded-full bg-sun-arc transition-[width] duration-500" style={{ width: `${Math.max(p.percent, 1.5)}%` }} />
                  </div>
                  <p className="tnum mt-2 text-sm text-muted">{formatPercent(p.percent)}% of the year, {p.done} of {p.total} steps</p>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
      {goals && goals.length < MIN_GOALS && (
        <p className="mt-4 text-sm text-muted">Stride works best with at least {MIN_GOALS} goals.</p>
      )}
    </div>
  )
}

export function NewGoal() {
  const nav = useNavigate()
  return (
    <>
      <TopBar title="New goal" />
      <GoalBuilder onSaved={(g) => nav(`/goals/${g.id}`, { replace: true })} onCancel={() => nav(-1)} />
    </>
  )
}

export function GoalDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const goal = useLiveQuery(() => (id ? db.yearlyGoals.get(id) : undefined), [id])
  const milestones = useMilestones(id)
  const done = useDoneCounts()
  const goalsCount = useGoals()?.length ?? 0
  const [confirming, setConfirming] = useState(false)
  if (!goal) return <TopBar />
  const p = progressFor(goal, done.get(goal.id) ?? 0)
  const nowIdx = currentMonthIndex(goal.startDate)
  const days = daysBetween(goal.startDate, todayKey())
  return (
    <>
      <TopBar />
      <h1 className="font-display text-3xl leading-tight font-semibold text-balance">{goal.title}</h1>
      <p className="mt-2"><span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-medium text-muted">{CATEGORIES[goal.category].label}</span></p>
      <div className="mt-6">
        <p className="text-[17px]">
          <span className="tnum font-display text-2xl font-semibold">{formatPercent(p.percent)}%</span> of the way through the year&rsquo;s plan, with <span className="tnum font-medium">{p.done}</span> of <span className="tnum">{p.total}</span> steps done.
        </p>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={Math.round(p.percent)} aria-valuemin={0} aria-valuemax={100} aria-label={`${goal.title} progress`}>
          <div className="h-full rounded-full bg-sun-arc" style={{ width: `${Math.max(p.percent, 1.5)}%` }} />
        </div>
        <p className="mt-3 text-sm text-muted">Started {days === 0 ? 'today' : `${days} day${days === 1 ? '' : 's'} ago`}. About {goal.weeklySteps} steps a week; each one moves you {formatPercent(p.perStep)}% closer.</p>
      </div>

      <GoalPlanCard goalId={goal.id} />

      <h2 className="mt-8 mb-4 font-display text-xl font-semibold">Month by month</h2>
      <ol>
        {milestones?.map((m, i) => {
          const isNow = m.monthIndex === nowIdx
          const past = m.monthIndex < nowIdx
          return (
            <li key={m.id} className="flex gap-4" aria-current={isNow ? 'step' : undefined}>
              <div className="flex flex-col items-center">
                <span className={cx('mt-1.5 size-3 shrink-0 rounded-full', isNow ? 'bg-accent ring-4 ring-accent-soft' : past ? 'bg-muted' : 'bg-surface-2 ring-1 ring-line')} />
                {i < (milestones.length - 1) && <span className="mt-1 w-px flex-1 bg-line" />}
              </div>
              <div className={cx('pb-6', !isNow && 'opacity-80')}>
                <p className="text-sm text-muted">{monthName(m.monthStart)}{isNow && <span className="ml-2 rounded-full bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent-text">This month</span>}</p>
                <p className="font-medium">{m.title}</p>
                <p className="text-sm text-muted">{m.detail}</p>
              </div>
            </li>
          )
        })}
      </ol>

      <h2 className="mt-4 mb-3 font-display text-xl font-semibold">Worth a read this month</h2>
      <ReadingList resources={matchResources(goal, todayKey())} />
      <Link to="/resources" className="mt-3 flex min-h-12 items-center justify-center rounded-2xl text-sm font-medium text-accent-text hoverable">All reading</Link>

      <div className="mt-6 space-y-2">
        {!confirming ? (
          <Button variant="danger" block onClick={() => setConfirming(true)}>Remove this goal</Button>
        ) : (
          <Card className="space-y-3">
            <p>Remove <strong>{goal.title}</strong> and its daily steps? This can&rsquo;t be undone.{goalsCount <= MIN_GOALS && ` You'll have fewer than ${MIN_GOALS} goals.`}</p>
            <div className="flex gap-2">
              <Button variant="secondary" block onClick={() => setConfirming(false)}>Keep it</Button>
              <Button variant="danger" block onClick={async () => { await deleteGoal(goal.id); nav('/goals', { replace: true }) }}>Remove</Button>
            </div>
          </Card>
        )}
      </div>
    </>
  )
}
