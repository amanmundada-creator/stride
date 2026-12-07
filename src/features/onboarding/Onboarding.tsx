import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { db, type Reminder } from '../../db/schema'
import { useGoals, useProfile } from '../../db/hooks'
import { createCryptoMeta } from '../../journal/crypto'
import { keyStore } from '../../journal/keyStore'
import { seedDemo } from '../../db/demo'
import { Button } from '../../ui/Button'
import { Field } from '../../ui/Field'
import { IconLock } from '../../ui/icons'
import { GoalBuilder } from '../goals/GoalBuilder'
import { CATEGORIES } from '../goals/categories'
import { defaultReminders } from '../reminders/reminders'
import { SunMark } from '../../app/AppLayout'
import { SunriseRing, skyFor } from '../../ui/SunriseRing'
import { now } from '../../shared/clock'
import { useBreakpoint } from '../../ui/useBreakpoint'
import { recordOnboardingCompleted } from '../testmode/testStats'

type Step = 'welcome' | 'age' | 'too-young' | 'privacy' | 'passphrase' | 'goals' | 'reminders'
export const MIN_AGE = 16
export const MIN_GOALS = 3

function Progress({ step }: { step: Step }) {
  const order: Step[] = ['welcome', 'age', 'privacy', 'passphrase', 'goals', 'reminders']
  const i = order.indexOf(step)
  if (i < 0) return null
  return (
    <div className="flex gap-1.5 pt-6 pb-8" aria-label={`Step ${i + 1} of ${order.length}`}>
      {order.map((s, j) => <span key={s} className={`h-1 flex-1 rounded-full ${j <= i ? 'bg-accent' : 'bg-surface-2'}`} />)}
    </div>
  )
}

export function Onboarding() {
  const nav = useNavigate()
  const profile = useProfile()
  const goals = useGoals()
  const [step, setStep] = useState<Step>('welcome')
  const [name, setName] = useState('')
  const [age, setAge] = useState('')
  const [pass, setPass] = useState('')
  const [pass2, setPass2] = useState('')
  const [understood, setUnderstood] = useState(false)
  const [busy, setBusy] = useState(false)
  const [adding, setAdding] = useState(false)
  const [builderKey, setBuilderKey] = useState(0)
  const [reminders, setReminders] = useState<Reminder[]>(defaultReminders)

  // Resume after a reload: passphrase is done once a profile exists.
  useEffect(() => {
    if (profile === undefined) return
    if (profile?.onboarded) nav('/', { replace: true })
    else if (profile && step === 'welcome') setStep('goals')
  }, [profile, nav, step])

  const ageNum = Number(age)
  const passError = pass.length > 0 && pass.length < 8 ? 'At least 8 characters.' : undefined
  const matchError = pass2.length > 0 && pass2 !== pass ? 'These don’t match yet.' : undefined

  if (step === 'welcome') {
    return (
      <Welcome
        name={name}
        setName={setName}
        busy={busy}
        onContinue={() => setStep('age')}
        onDemo={async () => { setBusy(true); await seedDemo(); nav('/', { replace: true }) }}
      />
    )
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-[430px] flex-col px-5 pb-10 md:max-w-[520px]">
      <Progress step={step} />

      {step === 'age' && (
        <form className="fade-in space-y-6" onSubmit={(e) => { e.preventDefault(); setStep(ageNum < MIN_AGE ? 'too-young' : 'privacy') }}>
          <h1 className="font-display text-3xl font-semibold">How old are you, {name.trim()}?</h1>
          <p className="text-muted">Stride is made for people aged {MIN_AGE} and up.</p>
          <Field label="Age" type="number" inputMode="numeric" min={10} max={99} value={age} onChange={(e) => setAge(e.target.value)} />
          <Button type="submit" block disabled={!age || ageNum < 10 || ageNum > 99}>Continue</Button>
        </form>
      )}

      {step === 'too-young' && (
        <section className="fade-in space-y-4 pt-10" role="alert">
          <h1 className="font-display text-3xl font-semibold">Stride isn&rsquo;t open to you just yet</h1>
          <p className="text-lg text-muted">It&rsquo;s built for people aged {MIN_AGE} and over. We&rsquo;ll be glad to see you then. Until that day, a parent, teacher or school counsellor is a great person to set goals with.</p>
          <Button variant="secondary" block onClick={() => { setAge(''); setStep('age') }}>I typed my age wrong</Button>
        </section>
      )}

      {step === 'privacy' && (
        <section className="fade-in space-y-6">
          <div className="grid size-14 place-items-center rounded-control bg-accent-soft text-accent-text"><IconLock width={28} height={28} /></div>
          <h1 className="font-display text-3xl font-semibold">Your journal is yours alone</h1>
          <ul className="space-y-4 text-base">
            <li><strong>Locked with your passphrase.</strong> <span className="text-muted">Entries are encrypted on this phone before they&rsquo;re saved.</span></li>
            <li><strong>Nobody else can read it.</strong> <span className="text-muted">Not us, not the AI coach. Your journal never leaves this device.</span></li>
            <li><strong>The coach only sees goals.</strong> <span className="text-muted">It learns from which steps you complete. Never your journal, never your mood.</span></li>
            <li><strong>No tracking.</strong> <span className="text-muted">No ads, no analytics. Everything stays on this device.</span></li>
          </ul>
          <Button block onClick={() => setStep('passphrase')}>Set my passphrase</Button>
        </section>
      )}

      {step === 'passphrase' && (
        <form
          className="fade-in space-y-5"
          onSubmit={async (e) => {
            e.preventDefault()
            if (pass.length < 8 || pass !== pass2 || !understood) return
            setBusy(true)
            const { key, meta } = await createCryptoMeta(pass)
            await db.profile.put({
              id: 'me', name: name.trim(), age: ageNum, createdAt: Date.now(), onboarded: false, demo: false,
              lockAfterMinutes: 5, reminders, cryptoMeta: meta,
            })
            keyStore.set(key)
            setPass(''); setPass2('')
            setBusy(false)
            setStep('goals')
          }}
        >
          <h1 className="font-display text-3xl font-semibold">Choose a journal passphrase</h1>
          <p className="text-muted">A short sentence is easier to remember than a password. Something like <em>&ldquo;mango lassi on rainy days&rdquo;</em>.</p>
          <Field label="Passphrase" type="password" autoComplete="new-password" value={pass} onChange={(e) => setPass(e.target.value)} error={passError} hint="At least 8 characters." />
          <Field label="Type it again" type="password" autoComplete="new-password" value={pass2} onChange={(e) => setPass2(e.target.value)} error={matchError} />
          <label className="flex cursor-pointer items-start gap-3 rounded-control bg-surface p-4 ring-1 ring-line">
            <input type="checkbox" className="mt-1 size-5 accent-[var(--accent)]" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} />
            <span>I understand that if I forget this passphrase, <strong>my journal can&rsquo;t be recovered</strong>. Not even by Stride.</span>
          </label>
          <Button type="submit" block disabled={busy || pass.length < 8 || pass !== pass2 || !understood}>
            {busy ? 'Locking it up…' : 'Save passphrase'}
          </Button>
        </form>
      )}

      {step === 'goals' && (
        <section className="fade-in space-y-6">
          {!adding ? (
            <>
              <div>
                <h1 className="font-display text-3xl font-semibold">Your goals for the year</h1>
                <p className="mt-2 text-muted">Pick at least {MIN_GOALS}. Mixing areas helps, like one for your body, one for your mind and one just for fun.</p>
              </div>
              <ul className="space-y-2">
                {goals?.map((g) => (
                  <li key={g.id} className="rounded-control bg-surface p-4 ring-1 ring-line">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-medium">{g.title}</p>
                      <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-medium text-muted">{CATEGORIES[g.category].label}</span>
                    </div>
                  </li>
                ))}
                {Array.from({ length: Math.max(0, MIN_GOALS - (goals?.length ?? 0)) }).map((_, i) => (
                  <li key={i}>
                    <button onClick={() => setAdding(true)} className="flex h-[72px] w-full items-center rounded-control border border-dashed border-line px-4 text-muted hoverable">
                      Goal {(goals?.length ?? 0) + i + 1}
                    </button>
                  </li>
                ))}
              </ul>
              <div className="space-y-2">
                {(goals?.length ?? 0) >= MIN_GOALS && <Button block onClick={() => setStep('reminders')}>Continue</Button>}
                <Button variant={(goals?.length ?? 0) >= MIN_GOALS ? 'ghost' : 'primary'} block onClick={() => setAdding(true)}>Add a goal</Button>
              </div>
            </>
          ) : (
            <GoalBuilder key={builderKey} onSaved={() => { setAdding(false); setBuilderKey((k) => k + 1) }} onCancel={() => setAdding(false)} />
          )}
        </section>
      )}

      {step === 'reminders' && (
        <section className="fade-in space-y-6">
          <h1 className="font-display text-3xl font-semibold">When should we nudge you?</h1>
          <p className="text-muted">Two gentle reminders a day. You can change these any time.</p>
          <div className="space-y-3">
            {reminders.map((r, i) => (
              <label key={r.id} className="flex items-center justify-between gap-4 rounded-control bg-surface p-4 ring-1 ring-line">
                <span className="font-medium">{r.label}</span>
                <input
                  type="time"
                  value={r.time}
                  onChange={(e) => setReminders((rs) => rs.map((x, j) => (j === i ? { ...x, time: e.target.value } : x)))}
                  className="h-12 rounded-control bg-surface-2 px-3 text-ink"
                />
              </label>
            ))}
          </div>
          <Button
            block
            onClick={async () => {
              if (typeof Notification !== 'undefined' && Notification.permission === 'default') {
                try { await Notification.requestPermission() } catch { /* banners still work */ }
              }
              await db.profile.update('me', { reminders, onboarded: true })
              await recordOnboardingCompleted()
              nav('/', { replace: true })
            }}
          >
            Allow reminders and start
          </Button>
          <Button variant="ghost" block onClick={async () => { await db.profile.update('me', { reminders, onboarded: true }); await recordOnboardingCompleted(); nav('/', { replace: true }) }}>
            In-app reminders only
          </Button>
        </section>
      )}
    </div>
  )
}

/**
 * First launch. The dawn band (the app's one big colour moment) carries the brand and
 * the sunrise; the form sits on the plain page. Side by side from 768px.
 */
function Welcome({ name, setName, busy, onContinue, onDemo }: { name: string; setName: (v: string) => void; busy: boolean; onContinue: () => void; onDemo: () => void }) {
  const sky = skyFor(now().getHours())
  const bp = useBreakpoint()
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-6 md:p-6 lg:gap-10 lg:p-8">
      <section
        className="dawn-band relative flex flex-col overflow-hidden rounded-b-hero bg-band px-6 pt-8 pb-10 text-band-ink md:rounded-hero md:px-10 md:py-10 lg:px-14 lg:py-12"
        style={{ paddingTop: 'max(2rem, env(safe-area-inset-top))' }}
      >
        <p className="flex items-center gap-2 font-display text-lg font-semibold"><SunMark className="size-7 text-band-ink" /> Stride</p>
        <div className="mt-8 md:mt-auto">
          <SunriseRing done={2} decorative size={bp === 'lg' ? 280 : bp === 'md' ? 220 : 148} sky={sky} />
        </div>
        <h1 className="mt-8 max-w-[14ch] font-display text-4xl font-semibold tracking-[-0.02em] text-balance lg:text-5xl">Big goals, three small steps a day.</h1>
        <p className="mt-3 max-w-[38ch] text-lg text-band-muted md:mb-auto">Set a few goals for the year. Each evening, write a private note and pick tomorrow&rsquo;s three steps.</p>
      </section>

      <section className="fade-in mx-auto flex max-w-[430px] flex-col px-5 pt-8 pb-10 md:max-w-[400px] md:justify-center md:px-0">
        <h2 className="font-display text-2xl font-semibold">Let&rsquo;s get you started</h2>
        <p className="mt-1.5 text-muted">Two minutes, no account. Everything stays on this device.</p>
        <form className="mt-8" onSubmit={(e) => { e.preventDefault(); if (name.trim()) onContinue() }}>
          <Field label="What should we call you?" hint="A first name or a nickname. It stays on this device." value={name} onChange={(e) => setName(e.target.value)} autoComplete="nickname" maxLength={40} />
          <Button type="submit" block className="mt-5" disabled={!name.trim()}>Continue</Button>
        </form>
        <div className="mt-8 flex items-center gap-3 text-sm text-muted"><span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" /></div>
        <Button variant="secondary" block className="mt-6" disabled={busy} onClick={onDemo}>
          {busy ? 'Loading demo…' : 'Just looking? Explore with demo data'}
        </Button>
      </section>
    </div>
  )
}
