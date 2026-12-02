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
import { PremiumGate } from '../pricing/PremiumGate'
import { ResourceCard } from '../resources/ResourcesScreen'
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
      <header className="flex items-end justify-between pt-8 pb-5">
        <h1 className="font-display text-3xl font-semibold">Goals</h1>
        <Link to="/goals/new" className="flex h-12 items-center gap-1.5 rounded-full bg-surface-2 pr-4 pl-3 font-medium hoverable">
          <IconPlus width={20} height={20} /> Add
        </Link>
      </header>
      <Link to="/review" className="mb-4 flex items-center justify-between rounded-[22px] bg-accent-soft px-5 py-4 hoverable">
        <span>
          <span className="block font-display text-lg font-semibold">Your year so far</span>
          <span className="text-sm text-muted">Mood trends, best days, what&rsquo;s working</span>
        </span>
        <IconArrow className="text-accent-text" />
      </Link>
      <div className="mb-5 grid grid-cols-3 gap-2">
        <Link to="/coach" className="rounded-[20px] bg-surface p-4 ring-1 ring-line hoverable">
          <span className="block font-medium">Weekly check-in</span>
          <span className="text-sm text-muted">Coach ideas</span>
        </Link>
        <Link to="/resources" className="rounded-[20px] bg-surface p-4 ring-1 ring-line hoverable">
          <span className="block font-medium">Reading</span>
          <span className="text-sm text-muted">Short practical tips</span>
        </Link>
        <Link to="/weekly" className="rounded-[20px] bg-surface p-4 ring-1 ring-line hoverable">
          <span className="block font-medium">Weekly review</span>
          <span className="text-sm text-muted">Look back</span>
        </Link>
      </div>
      <ul className="space-y-3">
        {goals?.map((g) => {
          const p = progressFor(g, done.get(g.id) ?? 0)
          return (
            <li key={g.id}>
              <Link to={`/goals/${g.id}`} className="block rounded-[22px] bg-surface p-5 ring-1 ring-line hoverable">
                <p className="text-sm text-accent-text">{CATEGORIES[g.category].label}</p>
                <p className="mt-0.5 font-display text-xl leading-snug font-semibold">{g.title}</p>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface-2" role="progressbar" aria-valuenow={Math.round(p.percent)} aria-valuemin={0} aria-valuemax={100} aria-label={`${g.title} progress`}>
                  <div className="h-full rounded-full bg-accent transition-[width] duration-500" style={{ width: `${Math.max(p.percent, 1.5)}%` }} />
                </div>
                <p className="tnum mt-2 text-sm text-muted">{formatPercent(p.percent)}% of the year · {p.done} of {p.total} steps</p>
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
      <p className="text-sm text-accent-text">{CATEGORIES[goal.category].label}</p>
      <h1 className="font-display text-3xl leading-tight font-semibold text-balance">{goal.title}</h1>
      <Card className="mt-5 grid grid-cols-3 gap-2 text-center">
        <div><p className="tnum font-display text-2xl font-semibold">{formatPercent(p.percent)}%</p><p className="text-xs text-muted">of the year</p></div>
        <div><p className="tnum font-display text-2xl font-semibold">{p.done}</p><p className="text-xs text-muted">steps done</p></div>
        <div><p className="tnum font-display text-2xl font-semibold">{goal.weeklySteps}</p><p className="text-xs text-muted">steps / week</p></div>
      </Card>
      <p className="mt-3 text-sm text-muted">Started {days === 0 ? 'today' : `${days} day${days === 1 ? '' : 's'} ago`}. Each step moves you {formatPercent(p.perStep)}% closer.</p>

      <PremiumGate feature="coach_plan" compact><GoalPlanCard goalId={goal.id} /></PremiumGate>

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
      <ul className="space-y-3">
        {matchResources(goal, todayKey()).map((r) => <li key={r.id}><ResourceCard r={r} /></li>)}
      </ul>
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
