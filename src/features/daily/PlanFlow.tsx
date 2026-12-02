import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { db } from '../../db/schema'
import { useGoals } from '../../db/hooks'
import { addDays, formatLong, todayKey } from '../../shared/dates'
import type { YearlyGoal } from '../../shared/types'
import { JournalEditor } from '../../journal/JournalEditor'
import { MoodPicker } from '../mood/MoodPicker'
import { Button } from '../../ui/Button'
import { TopBar } from '../../ui/TopBar'
import { cx } from '../../ui/cx'
import { CATEGORIES } from '../goals/categories'
import { setDailyGoals, type DraftGoal } from './dailyRepo'

type Step = 'journal' | 'goals' | 'done'

function GoalSlot({ index, draft, goals, onChange }: { index: number; draft: DraftGoal; goals: YearlyGoal[]; onChange: (d: DraftGoal) => void }) {
  const linked = goals.find((g) => g.id === draft.yearlyGoalId)
  const inputId = `slot-${index}`
  return (
    <div className="rounded-[22px] bg-surface p-4 ring-1 ring-line">
      <label htmlFor={inputId} className="text-sm font-medium text-muted">Step {index + 1}</label>
      <input
        id={inputId}
        value={draft.title}
        onChange={(e) => onChange({ ...draft, title: e.target.value, source: 'user' })}
        placeholder={linked ? CATEGORIES[linked.category].stepPlaceholder : 'A small, specific step'}
        maxLength={70}
        className="mt-1 h-12 w-full bg-transparent text-lg font-medium text-ink placeholder:text-muted/60 focus:outline-none"
      />
      <div role="radiogroup" aria-label={`Which yearly goal does step ${index + 1} move forward?`} className="mt-2 flex flex-wrap gap-2">
        {goals.map((g) => {
          const on = g.id === draft.yearlyGoalId
          return (
            <button
              key={g.id}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange({ ...draft, yearlyGoalId: g.id })}
              className={cx('h-10 max-w-full truncate rounded-full px-4 text-sm font-medium ring-1 transition-colors', on ? 'bg-accent text-accent-ink ring-accent' : 'bg-surface-2 text-ink ring-line')}
            >
              {g.title}
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function PlanFlow() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const forToday = params.get('for') === 'today'
  const target = forToday ? todayKey() : addDays(todayKey(), 1)
  const goals = useGoals()
  const [step, setStep] = useState<Step>(forToday ? 'goals' : 'journal')
  const [drafts, setDrafts] = useState<DraftGoal[] | null>(null)
  const [saving, setSaving] = useState(false)

  // Prefill from anything already set for the target day; otherwise spread across goals.
  useEffect(() => {
    if (!goals || drafts) return
    void db.dailyGoals.where('date').equals(target).sortBy('order').then((existing) => {
      setDrafts([0, 1, 2].map((i) => existing[i]
        ? { title: existing[i].title, yearlyGoalId: existing[i].yearlyGoalId, source: existing[i].source }
        : { title: '', yearlyGoalId: goals[i % goals.length]?.id ?? '' }))
    })
  }, [goals, drafts, target])

  const ready = drafts?.every((d) => d.title.trim() && d.yearlyGoalId)

  return (
    <div className={cx('flex min-h-dvh flex-col', step === 'journal' && '-mx-5 bg-quiet px-5')}>
      <TopBar
        quiet={step === 'journal'}
        title={step === 'journal' ? undefined : step === 'goals' ? (forToday ? 'Today’s three' : 'Tomorrow’s three') : undefined}
        onBack={step === 'goals' && !forToday ? () => setStep('journal') : undefined}
      />
      {step !== 'done' && !forToday && (
        <div className="mb-5 flex gap-1.5" aria-label={`Step ${step === 'journal' ? 1 : 2} of 2`}>
          <span className="h-1 flex-1 rounded-full bg-accent" />
          <span className={cx('h-1 flex-1 rounded-full', step === 'goals' ? 'bg-accent' : 'bg-surface-2')} />
        </div>
      )}

      {step === 'journal' && (
        <div className="fade-in flex flex-1 flex-col pb-8">
          <JournalEditor date={todayKey()} above={<MoodPicker date={todayKey()} title="First, how are you feeling?" />} saveLabel="Save and plan tomorrow" onSaved={() => setStep('goals')} onSkip={() => setStep('goals')} />
        </div>
      )}

      {step === 'goals' && drafts && goals && (
        <form
          className="fade-in space-y-3"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!ready) return
            setSaving(true)
            await setDailyGoals(target, drafts)
            setSaving(false)
            setStep('done')
          }}
        >
          <p className="text-muted">{formatLong(target)}. Pick three small steps, each tied to a yearly goal. Small enough that you&rsquo;d do them on a tired day.</p>
          {drafts.map((d, i) => (
            <GoalSlot key={i} index={i} draft={d} goals={goals} onChange={(nd) => setDrafts((ds) => ds!.map((x, j) => (j === i ? nd : x)))} />
          ))}
          <Button type="submit" block disabled={!ready || saving} className="mt-2">
            {ready ? 'Set these three' : `Fill in all three steps`}
          </Button>
        </form>
      )}

      {step === 'done' && drafts && (
        <section className="fade-in flex flex-1 flex-col justify-center pb-16 text-center">
          <h1 className="font-display text-3xl font-semibold">{forToday ? 'You’re set for today.' : 'Tomorrow’s three are set.'}</h1>
          <ul className="mx-auto mt-6 space-y-2 text-left">
            {drafts.map((d, i) => <li key={i} className="flex gap-3"><span className="tnum text-muted">{i + 1}</span>{d.title}</li>)}
          </ul>
          {!forToday && <p className="mt-6 text-muted">Sleep well. Future you will thank you.</p>}
          <div className="mt-10 space-y-2">
            <Button block onClick={() => nav('/', { replace: true })}>Back to Today</Button>
          </div>
        </section>
      )}
    </div>
  )
}
