import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import type { GoalPlan } from '../../ai/types'
import { todayKey } from '../../shared/dates'
import { Card } from '../../ui/Card'
import { cx } from '../../ui/cx'
import { IconChevron } from '../../ui/icons'
import { buildCoachInput } from './buildCoachInput'
import { getCoach } from './coach'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function GoalPlanCard({ goalId }: { goalId: string }) {
  const [plan, setPlan] = useState<GoalPlan | null>(null)
  // Recompute when steps or milestones change.
  const version = useLiveQuery(async () => `${await db.dailyGoals.count()}:${(await db.milestones.where('goalId').equals(goalId).toArray()).map((m) => m.metricValue).join(',')}`, [goalId])
  useEffect(() => {
    if (version === undefined) return
    let live = true
    void buildCoachInput().then((input) => getCoach().plan(input, goalId, todayKey())).then((p) => live && setPlan(p)).catch(() => {})
    return () => { live = false }
  }, [goalId, version])
  if (!plan) return null
  return (
    <Card className="mt-6">
      <h2 className="font-display text-xl font-semibold">Your plan</h2>
      <p className="mt-1 text-base font-medium">{plan.headline}</p>
      <div className="mt-4" aria-label={`Best days: ${plan.bestDays.join(', ')}`}>
        <div className="grid grid-cols-7 gap-1" aria-hidden>
          {DAYS.map((d) => {
            const on = plan.bestDays.includes(d)
            return <span key={d} className={cx('grid h-10 place-items-center rounded-control text-xs font-medium', on ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted')}>{d.slice(0, 2)}</span>
          })}
        </div>
        <p className="mt-2 text-xs text-muted">{plan.bestDaysFromHistory ? 'Days you most often get it done' : 'Suggested days to start with'}</p>
      </div>
      {plan.thisMonth && (
        <div className="mt-5">
          <p className="text-sm text-muted">This month</p>
          <p className="font-medium">{plan.thisMonth.title}</p>
          {plan.nextMonth && <p className="mt-1 text-sm text-muted">Next month: {plan.nextMonth.title.charAt(0).toLowerCase() + plan.nextMonth.title.slice(1)}</p>}
        </div>
      )}
      {plan.tips.length > 0 && (
        <ul className="mt-5 space-y-2.5 border-t border-line pt-4 text-base leading-relaxed">
          {plan.tips.map((t) => <li key={t}>{t}</li>)}
        </ul>
      )}
      <details className="group mt-4">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-accent-text [&::-webkit-details-marker]:hidden">
          <IconChevron width={16} height={16} className="transition-transform duration-150 group-open:rotate-90" />
          How this plan was made
        </summary>
        <ul className="mt-1 space-y-1.5 rounded-control bg-surface-2 p-4 text-sm text-muted">
          {plan.howBuilt.map((h) => <li key={h}>{h}</li>)}
          <li>The coach only uses your goals and which steps you complete. Never your journal.</li>
        </ul>
      </details>
    </Card>
  )
}
