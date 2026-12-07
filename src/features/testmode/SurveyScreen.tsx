import { useId, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button } from '../../ui/Button'
import { TopBar } from '../../ui/TopBar'
import { IllustrationThanks } from '../../ui/Illustrations'
import { cx } from '../../ui/cx'
import { MAX_ANSWER, saveSurvey, useTestStats } from './testStats'
import type { Disappointment, SurveyAnswers } from './types'

type TextKey = 'whoBenefits' | 'mainBenefit' | 'alternative' | 'improve'

const CHOICES: { value: Disappointment; label: string }[] = [
  { value: 'very', label: 'Very disappointed' },
  { value: 'somewhat', label: 'Somewhat disappointed' },
  { value: 'not', label: 'Not disappointed' },
]

const TEXT_QUESTIONS: { key: TextKey; q: string; hint: string }[] = [
  { key: 'whoBenefits', q: 'What kind of person do you think would get the most out of Stride?', hint: 'For example: someone preparing for boards, someone who wants a routine.' },
  { key: 'mainBenefit', q: 'What’s the main thing Stride does for you?', hint: 'One sentence is plenty.' },
  { key: 'alternative', q: 'If Stride disappeared tomorrow, what would you use instead?', hint: 'Another app, a notebook, nothing at all. Any answer helps.' },
  { key: 'improve', q: 'How could we make Stride better for you?', hint: 'What annoyed you, what was missing, what you’d change first.' },
]
const TOTAL = 1 + TEXT_QUESTIONS.length

/** The day-7 survey (Sean Ellis product-market-fit question, then four open questions). One question per screen. */
export function SurveyScreen() {
  const stats = useTestStats()
  const nav = useNavigate()
  const [i, setI] = useState(-1) // -1: intro (retakes only), 0..4: questions, 5: finished
  const [a, setA] = useState<SurveyAnswers | null>(null)
  const [saving, setSaving] = useState(false)

  if (!stats) return null
  if (stats.status !== 'active') {
    return (
      <div className="pt-4">
        <TopBar title="Survey" />
        <p className="mt-6 text-muted">Test mode is off on this device, so there&rsquo;s no survey to answer. You can join the test from You &rarr; Test mode.</p>
      </div>
    )
  }

  const answers: SurveyAnswers = a ?? {
    disappointment: stats.survey?.disappointment ?? (undefined as unknown as Disappointment),
    whoBenefits: stats.survey?.whoBenefits ?? '',
    mainBenefit: stats.survey?.mainBenefit ?? '',
    alternative: stats.survey?.alternative ?? '',
    improve: stats.survey?.improve ?? '',
  }
  const set = (patch: Partial<SurveyAnswers>) => setA({ ...answers, ...patch })
  const step = i === -1 && !stats.survey ? 0 : i

  if (step === TOTAL) return <Finished />

  if (step === -1) {
    return (
      <div className="flex min-h-dvh flex-col">
        <TopBar title="Survey" />
        <div className="fade-in pt-4">
          <h1 className="font-display text-3xl font-semibold">Answer again?</h1>
          <p className="mt-3 text-lg text-muted">You&rsquo;ve already answered. Answering again replaces your previous answers in your summary.</p>
          <Button block className="mt-8" onClick={() => setI(0)}>Start the survey again</Button>
          <Button variant="ghost" block className="mt-2" onClick={() => nav(-1)}>Keep my answers</Button>
        </div>
      </div>
    )
  }

  const finish = async () => {
    setSaving(true)
    await saveSurvey(answers)
    setSaving(false)
    setI(TOTAL)
  }
  const next = () => (step === TOTAL - 1 ? void finish() : setI(step + 1))

  return (
    <div className="flex min-h-dvh flex-col pb-8">
      <TopBar title="Day 7 survey" onBack={step > 0 ? () => setI(step - 1) : undefined} />
      <div className="mb-8" role="progressbar" aria-label="Survey progress" aria-valuemin={1} aria-valuemax={TOTAL} aria-valuenow={step + 1} aria-valuetext={`Question ${step + 1} of ${TOTAL}`}>
        <p className="mb-2 text-sm text-muted tnum">Question {step + 1} of {TOTAL}</p>
        <div className="flex gap-1.5">
          {Array.from({ length: TOTAL }, (_, j) => <span key={j} className={cx('h-1.5 flex-1 rounded-full transition-colors duration-200', j <= step ? 'bg-sun-arc' : 'bg-surface-2')} />)}
        </div>
      </div>

      <div key={step} className="fade-in flex flex-1 flex-col">
        {step === 0 ? (
          <ChoiceQuestion value={answers.disappointment} onChange={(v) => set({ disappointment: v })} />
        ) : (
          <TextQuestion
            q={TEXT_QUESTIONS[step - 1]!.q}
            hint={TEXT_QUESTIONS[step - 1]!.hint}
            value={answers[TEXT_QUESTIONS[step - 1]!.key]}
            onChange={(v) => set({ [TEXT_QUESTIONS[step - 1]!.key]: v })}
          />
        )}
        <div className="mt-auto grid gap-2 pt-8 md:mt-10 md:max-w-[400px]">
          <Button block disabled={(step === 0 && !answers.disappointment) || saving} onClick={next}>
            {step === TOTAL - 1 ? (saving ? 'Saving…' : 'Finish') : 'Next'}
          </Button>
          {step > 0 && !answers[TEXT_QUESTIONS[step - 1]!.key].trim() && (
            <Button variant="ghost" block disabled={saving} onClick={next}>Skip this one</Button>
          )}
        </div>
      </div>
    </div>
  )
}

function ChoiceQuestion({ value, onChange }: { value?: Disappointment; onChange: (v: Disappointment) => void }) {
  const name = useId()
  return (
    <fieldset>
      <legend className="font-display text-2xl font-semibold text-balance md:text-3xl">How would you feel if you could no longer use Stride?</legend>
      <div className="mt-6 grid gap-2">
        {CHOICES.map((c) => (
          <label key={c.value} className={cx('flex min-h-14 cursor-pointer items-center gap-3 rounded-control px-4 ring-1 transition-colors duration-150', value === c.value ? 'bg-accent-soft ring-2 ring-accent' : 'bg-surface ring-line hoverable')}>
            <input type="radio" name={name} value={c.value} checked={value === c.value} onChange={() => onChange(c.value)} className="size-5 accent-[var(--accent)]" />
            <span className="text-base font-medium">{c.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function TextQuestion({ q, hint, value, onChange }: { q: string; hint: string; value: string; onChange: (v: string) => void }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="block font-display text-2xl font-semibold text-balance md:text-3xl">{q}</label>
      <p id={`${id}-hint`} className="mt-2 text-muted">{hint} Optional.</p>
      <textarea
        id={id}
        aria-describedby={`${id}-hint ${id}-note`}
        value={value}
        maxLength={MAX_ANSWER}
        rows={5}
        onChange={(e) => onChange(e.target.value)}
        className="mt-5 w-full resize-none rounded-card bg-surface p-4 text-base leading-relaxed text-ink ring-1 ring-line placeholder:text-muted/70 focus:ring-2 focus:ring-accent focus:outline-none"
      />
      <p id={`${id}-note`} className="mt-2 flex justify-between gap-4 text-sm text-muted">
        <span>Please don&rsquo;t include your name, phone number or email.</span>
        <span className="tnum shrink-0">{value.length}/{MAX_ANSWER}</span>
      </p>
    </div>
  )
}

function Finished() {
  return (
    <div className="flex min-h-dvh flex-col justify-center pb-16 text-center">
      <div className="fade-in">
        <IllustrationThanks className="mx-auto h-40 w-60" />
        <h1 className="mt-4 font-display text-3xl font-semibold">Thank you. Really.</h1>
        <p className="mx-auto mt-3 max-w-[38ch] text-lg text-muted">Your answers are saved on this device. Sending us your summary is the last step, and it only takes a moment.</p>
        <div className="mx-auto mt-10 grid max-w-[400px] gap-2">
          <Link to="/test/share" className="inline-flex min-h-13 items-center justify-center rounded-control bg-accent px-5 font-semibold text-accent-ink press">Share my test summary</Link>
          <Link to="/" className="inline-flex min-h-13 items-center justify-center rounded-control px-5 font-medium hoverable">Back to Today</Link>
        </div>
      </div>
    </div>
  )
}
