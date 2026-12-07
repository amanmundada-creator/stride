import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useProfile } from '../../db/hooks'
import { Button } from '../../ui/Button'
import { IconCheck, IconClose, IconShield } from '../../ui/icons'
import { IllustrationConsent } from '../../ui/Illustrations'
import { SunMark } from '../../ui/SunMark'
import { adoptExistingPlans, agreeToTest, declineTest, recordOpen, useTestStats } from './testStats'

/**
 * Wraps the whole app. On first launch (and once for installs that predate test mode)
 * it shows the consent screen; nothing is counted until "I agree". It also records
 * which days the app is opened, and whether an open came from a reminder tap.
 */
export function TestModeGate({ children }: { children: ReactNode }) {
  const stats = useTestStats()
  const [justJoined, setJustJoined] = useState<string | null>(null)
  usePromptedOpenTracking()

  if (stats === undefined) return <div className="min-h-dvh" />
  if (justJoined) return <TesterIdScreen id={justJoined} onDone={() => setJustJoined(null)} />
  if (stats.status === 'undecided') return <ConsentScreen onJoined={setJustJoined} />
  return <>{children}</>
}

/** Counts one open per day: at launch and when the app comes back to the front. */
function usePromptedOpenTracking() {
  const done = useRef(false)
  useEffect(() => {
    if (done.current) return
    done.current = true
    const url = new URL(window.location.href)
    const prompted = url.searchParams.get('from') === 'reminder'
    if (prompted) {
      url.searchParams.delete('from')
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
    }
    void recordOpen(prompted)
    const onVisible = () => { if (document.visibilityState === 'visible') void recordOpen(false) }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])
}

const COUNTED = [
  'Which days you open Stride, and whether a reminder brought you in',
  'How many daily steps you set and finish',
  'How many journal entries you write (the number, not the words)',
  'How often you use the coach, and your longest streak',
  'Your answers to a short survey on day 7',
]
const NEVER = [
  'What you write in your journal',
  'Your mood check-ins',
  'The words of your goals or daily steps',
  'Your name, phone number or email',
  'Anything sent automatically: nothing leaves this device unless you send it',
]

function ConsentScreen({ onJoined }: { onJoined: (testerId: string) => void }) {
  const profile = useProfile()
  const [busy, setBusy] = useState(false)
  return (
    <main className="mx-auto min-h-dvh max-w-[440px] px-5 pb-10 md:max-w-[720px] md:px-8" style={{ paddingTop: 'max(2rem, env(safe-area-inset-top))' }}>
      <div className="fade-in">
        <p className="flex items-center gap-2 font-display text-lg font-semibold"><SunMark className="size-7 text-ink" /> Stride</p>
        <IllustrationConsent className="-ml-3 mt-4 h-32 w-48 md:h-40 md:w-60" />
        <h1 className="mt-4 font-display text-3xl font-semibold tracking-[-0.015em] text-balance md:text-4xl">Help us find out if Stride is worth building</h1>
        <p className="mt-3 max-w-[56ch] text-lg text-muted">
          Stride is in testing. For one week, it keeps a few simple counts on this device. On day 7 there&rsquo;s a two-minute survey. Then you decide whether to send us a summary.
        </p>

        <div className="mt-8 grid gap-3 md:grid-cols-2">
          <section aria-labelledby="counted-h" className="rounded-card bg-surface p-5 ring-1 ring-line">
            <h2 id="counted-h" className="font-display text-lg font-semibold">What&rsquo;s counted</h2>
            <ul className="mt-3 space-y-2.5">
              {COUNTED.map((t) => (
                <li key={t} className="flex gap-2.5 text-base"><IconCheck width={20} height={20} className="mt-0.5 shrink-0 text-accent-text" />{t}</li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="never-h" className="rounded-card bg-surface p-5 ring-1 ring-line">
            <h2 id="never-h" className="font-display text-lg font-semibold">What&rsquo;s never collected</h2>
            <ul className="mt-3 space-y-2.5">
              {NEVER.map((t) => (
                <li key={t} className="flex gap-2.5 text-base"><IconClose width={20} height={20} className="mt-0.5 shrink-0 text-muted" />{t}</li>
              ))}
            </ul>
          </section>
        </div>

        <div className="mt-3 flex gap-3 rounded-card bg-accent-soft p-5">
          <IconShield width={22} height={22} className="mt-0.5 shrink-0 text-accent-text" />
          <p className="text-base"><strong>Under 18?</strong> Please show this screen to a parent or guardian and decide together. Agreeing means they&rsquo;re okay with it too.</p>
        </div>

        <div className="sticky bottom-0 z-10 -mx-5 mt-8 grid gap-2 border-t border-line bg-bg/95 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-md md:static md:mx-0 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none md:max-w-[400px]">
          <Button
            block
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              const s = await agreeToTest(!!profile?.onboarded)
              await adoptExistingPlans()
              onJoined(s.testerId!)
            }}
          >
            I agree
          </Button>
          <Button variant="secondary" block disabled={busy} onClick={async () => { setBusy(true); await declineTest() }}>
            Not now, use without test mode
          </Button>
        </div>
        <p className="mt-4 text-sm text-muted">You can turn test mode off any time in You &rarr; Test mode. Turning it off deletes the counts.</p>
      </div>
    </main>
  )
}

function TesterIdScreen({ id, onDone }: { id: string; onDone: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[440px] flex-col justify-center px-5 pb-10 text-center md:max-w-[520px]">
      <div className="fade-in">
        <h1 className="font-display text-2xl font-semibold">Thanks, you&rsquo;re in. Here&rsquo;s your tester ID</h1>
        <p className="mt-6 inline-block rounded-card bg-accent-soft px-7 py-5 font-display text-4xl font-semibold tracking-[0.06em] text-accent-text tnum" aria-label={`Tester ID ${id.split('').join(' ')}`}>{id}</p>
        <p className="mx-auto mt-5 max-w-[36ch] text-muted">This ID isn&rsquo;t linked to you in any way. It just lets us tell summaries apart. You&rsquo;ll find it again in You &rarr; Test mode.</p>
        <Button block className="mt-10" onClick={onDone}>Continue</Button>
      </div>
    </main>
  )
}
