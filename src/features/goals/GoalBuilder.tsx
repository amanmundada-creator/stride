import { useMemo, useState } from 'react'
import { Button } from '../../ui/Button'
import { Choice } from '../../ui/Choice'
import { Field } from '../../ui/Field'
import { Stepper } from '../../ui/Stepper'
import { cx } from '../../ui/cx'
import { monthName, todayKey } from '../../shared/dates'
import type { CurrentLevel, GoalCategory, PastAttempts, YearlyGoal } from '../../shared/types'
import { CATEGORIES, CATEGORY_ORDER } from './categories'
import { createGoal } from './goalsRepo'
import { generateMilestones, weeklyStepsFor } from './milestones'
import { checkGoalSafety } from '../../ai/guardrails'
import { GuardNotice } from './GuardNotice'

type Step = 'category' | 'questions' | 'preview'

export function GoalBuilder({ onSaved, onCancel }: { onSaved: (g: YearlyGoal) => void; onCancel?: () => void }) {
  const [step, setStep] = useState<Step>('category')
  const [category, setCategory] = useState<GoalCategory | null>(null)
  const [title, setTitle] = useState('')
  const [level, setLevel] = useState<CurrentLevel | null>(null)
  const [hours, setHours] = useState(3)
  const [past, setPast] = useState<PastAttempts | null>(null)
  const [saving, setSaving] = useState(false)

  const meta = category ? CATEGORIES[category] : null
  const answers = { currentLevel: level ?? 'beginner', hoursPerWeek: meta?.askHours ? hours : 7, pastAttempts: past ?? 'never' }
  const preview = useMemo(
    () => (category && step === 'preview' ? generateMilestones('preview', category, answers, todayKey()) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [category, step, level, hours, past],
  )
  const [showAll, setShowAll] = useState(false)

  if (step === 'category') {
    return (
      <div className="fade-in space-y-3">
        <h2 className="font-display text-2xl font-semibold">What kind of goal?</h2>
        <div className="grid grid-cols-2 gap-2">
          {CATEGORY_ORDER.map((c) => (
            <button
              key={c}
              onClick={() => { setCategory(c); setHours(CATEGORIES[c].hoursDefault || 3); setStep('questions') }}
              className="flex min-h-24 flex-col items-start justify-start rounded-[20px] bg-surface p-4 text-left ring-1 ring-line hoverable"
            >
              <span className="font-display text-lg font-semibold">{CATEGORIES[c].label}</span>
              <span className="text-sm text-muted">{CATEGORIES[c].blurb}</span>
            </button>
          ))}
        </div>
        {onCancel && <Button variant="ghost" block onClick={onCancel}>Cancel</Button>}
      </div>
    )
  }

  const safety = checkGoalSafety(title)

  if (step === 'questions' && meta) {
    const ready = title.trim().length >= 3 && level && past && safety.level !== 'block'
    return (
      <form className="fade-in space-y-7" onSubmit={(e) => { e.preventDefault(); if (ready) setStep('preview') }}>
        <div>
          <p className="text-sm font-medium text-accent-text">{meta.label}</p>
          <h2 className="font-display text-2xl font-semibold">A few quick questions</h2>
          <p className="mt-1 text-muted">Honest answers make a plan you can actually keep.</p>
        </div>
        <div>
          <Field label="Your goal for the year" placeholder={meta.titlePlaceholder} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} autoFocus />
          {title.trim().length >= 3 && safety.level !== 'ok' && (
            <div className="mt-3">
              <GuardNotice result={safety} onUseAlternative={(alt) => { setTitle(alt); if (safety.level === 'block') setCategory('diet') }} />
            </div>
          )}
        </div>
        <Choice<CurrentLevel>
          label="Where are you right now?"
          value={level}
          onChange={setLevel}
          options={[
            { value: 'beginner', label: 'Just starting' },
            { value: 'some', label: 'I do it sometimes' },
            { value: 'regular', label: 'I do it regularly' },
          ]}
        />
        {meta.askHours && <Stepper label={meta.hoursQuestion} value={hours} onChange={setHours} min={0.5} max={30} step={0.5} unit="h / week" />}
        <Choice<PastAttempts>
          label="Have you tried this before?"
          value={past}
          onChange={setPast}
          options={[
            { value: 'never', label: 'No, this is new' },
            { value: 'tried_stopped', label: 'Yes, but I stopped', hint: 'Totally normal. We’ll plan around it.' },
            { value: 'ongoing', label: 'I’m already doing it' },
          ]}
        />
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setStep('category')}>Back</Button>
          <Button type="submit" block disabled={!ready}>See my plan</Button>
        </div>
      </form>
    )
  }

  if (step === 'preview' && category && meta) {
    const weekly = weeklyStepsFor(category, answers)
    const shown = showAll ? preview : preview.slice(0, 4)
    return (
      <div className="fade-in space-y-5">
        <div>
          <p className="text-sm font-medium text-accent-text">Your plan</p>
          <h2 className="font-display text-2xl font-semibold text-balance">{title.trim()}</h2>
          <p className="mt-2 text-muted">
            About <strong className="text-ink">{weekly} small steps a week</strong>, growing month by month.
            {past === 'tried_stopped' && ' We’re starting a little smaller than last time. That’s on purpose.'}
          </p>
        </div>
        <ol className="space-y-0">
          {shown.map((m, i) => (
            <li key={m.id} className="relative flex gap-4 pb-5">
              <div className="flex flex-col items-center">
                <span className={cx('mt-1 size-3 rounded-full', i === 0 ? 'bg-accent' : 'bg-surface-2 ring-1 ring-line')} />
                {i < shown.length - 1 && <span className="mt-1 w-px flex-1 bg-line" />}
              </div>
              <div className="-mt-0.5">
                <p className="text-sm text-muted">{monthName(m.monthStart)}</p>
                <p className="font-medium">{m.title}</p>
                <p className="text-sm text-muted">{m.detail}</p>
              </div>
            </li>
          ))}
        </ol>
        {!showAll && <Button variant="ghost" block onClick={() => setShowAll(true)}>Show all 12 months</Button>}
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setStep('questions')}>Edit</Button>
          <Button
            block
            disabled={saving}
            onClick={async () => {
              setSaving(true)
              onSaved(await createGoal(category, title, answers))
            }}
          >
            Save goal
          </Button>
        </div>
      </div>
    )
  }
  return null
}
