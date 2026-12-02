import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { db } from '../../db/schema'
import { useProfile } from '../../db/hooks'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import { TopBar } from '../../ui/TopBar'
import { IconCheck } from '../../ui/icons'
import { cx } from '../../ui/cx'
import { FREE_FEATURES, isPremium, looksLikeUpiId, PREMIUM_FEATURES, PRICES, startPlan, TRIAL_DAYS, yearlySaving } from './subscription'

type Plan = 'trial' | 'monthly' | 'yearly'
const inr = (n: number) => `₹${n}`

function DemoBanner() {
  return <p role="note" className="rounded-2xl bg-accent-soft px-4 py-3 text-sm font-medium">Demo checkout. No money moves, and nothing you type here is stored.</p>
}

export function Pricing() {
  const nav = useNavigate()
  const profile = useProfile()
  const [plan, setPlan] = useState<Plan>('yearly')
  const premium = isPremium(profile?.subscription)
  const options: { id: Plan; title: string; price: string; note: string; tag?: string }[] = [
    { id: 'yearly', title: 'Yearly', price: `${inr(PRICES.yearly)} / year`, note: `About ${inr(Math.round(PRICES.yearly / 12))} a month`, tag: `Save ${yearlySaving()}%` },
    { id: 'monthly', title: 'Monthly', price: `${inr(PRICES.monthly)} / month`, note: 'Cancel anytime' },
    { id: 'trial', title: `Try ${TRIAL_DAYS} days`, price: `${inr(PRICES.trial)} today`, note: `Then ${inr(PRICES.monthly)}/month with UPI AutoPay. Cancel before day ${TRIAL_DAYS} to pay nothing more.` },
  ]
  return (
    <div className="pb-10">
      <TopBar title="Stride Premium" />
      {premium && <Card className="mb-4"><p className="font-medium">You&rsquo;re on Premium.</p><Link to="/you#plan" className="text-sm text-accent-text underline underline-offset-2">Manage your plan</Link></Card>}
      <h1 className="font-display text-3xl leading-tight font-semibold">A coach that learns how you work</h1>
      <ul className="mt-5 space-y-3">
        {Object.values(PREMIUM_FEATURES).map((f) => (
          <li key={f.title} className="flex gap-3">
            <IconCheck className="mt-0.5 shrink-0 text-accent-text" />
            <span><span className="font-medium">{f.title}.</span> <span className="text-muted">{f.blurb}</span></span>
          </li>
        ))}
      </ul>

      <fieldset className="mt-7">
        <legend className="sr-only">Choose a plan</legend>
        <div className="space-y-2">
          {options.map((o) => (
            <label key={o.id} className={cx('flex cursor-pointer items-center gap-4 rounded-[20px] p-4 ring-1 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent-text', plan === o.id ? 'bg-accent-soft ring-accent' : 'bg-surface ring-line')}>
              <input type="radio" name="plan" className="sr-only" checked={plan === o.id} onChange={() => setPlan(o.id)} />
              <span className={cx('grid size-6 shrink-0 place-items-center rounded-full border-2', plan === o.id ? 'border-accent bg-accent' : 'border-line')}>
                {plan === o.id && <span className="size-2 rounded-full bg-accent-ink" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 font-medium">{o.title}{o.tag && <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-ink">{o.tag}</span>}</span>
                <span className="block text-sm text-muted">{o.note}</span>
              </span>
              <span className="tnum shrink-0 text-right font-display font-semibold">{o.price}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <Button block className="mt-5" disabled={premium} onClick={() => nav(`/premium/checkout?plan=${plan}`)}>Continue</Button>
      <p className="mt-3 text-center text-sm text-muted">If you&rsquo;re under 18, check with a parent or guardian first.</p>

      <Card className="mt-8">
        <p className="font-medium">Always free</p>
        <ul className="mt-2 space-y-1.5 text-[15px] text-muted">{FREE_FEATURES.map((f) => <li key={f}>· {f}</li>)}</ul>
      </Card>
    </div>
  )
}

export function Checkout() {
  const [params] = useSearchParams()
  const nav = useNavigate()
  const plan = (['trial', 'monthly', 'yearly'].includes(params.get('plan') ?? '') ? params.get('plan') : 'yearly') as Plan
  const [method, setMethod] = useState<'upi_autopay' | 'upi_once'>('upi_autopay')
  const [payWith, setPayWith] = useState<'id' | 'app'>('id')
  const [upi, setUpi] = useState('')
  const [stage, setStage] = useState<'form' | 'approve' | 'declined'>('form')
  const [waited, setWaited] = useState(false)
  useEffect(() => {
    if (stage !== 'approve') return
    setWaited(false)
    const t = setTimeout(() => setWaited(true), 1500)
    return () => clearTimeout(t)
  }, [stage])

  const autopay = plan !== 'yearly' || method === 'upi_autopay'
  const today = plan === 'trial' ? PRICES.trial : plan === 'monthly' ? PRICES.monthly : PRICES.yearly
  const recurring = plan === 'yearly' ? PRICES.yearly : PRICES.monthly
  const period = plan === 'yearly' ? 'yearly' : 'monthly'
  const firstRenewal = new Date(Date.now() + (plan === 'trial' ? TRIAL_DAYS : plan === 'monthly' ? 30 : 365) * 86_400_000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  const canPay = payWith === 'app' || looksLikeUpiId(upi)

  if (stage === 'approve' || stage === 'declined') {
    return (
      <div className="pb-10">
        <TopBar title="Approve in your UPI app" back={false} />
        <DemoBanner />
        {stage === 'approve' ? (
          <div className="mt-8 text-center">
            <div className="mx-auto size-14 animate-spin rounded-full border-4 border-surface-2 border-t-accent motion-reduce:animate-none" aria-hidden />
            <p className="mt-5 font-display text-xl font-semibold">Waiting for approval</p>
            <p className="mt-2 text-muted">{autopay ? `Approve the AutoPay mandate of up to ${inr(recurring)} (${period}) and today’s payment of ${inr(today)} with your UPI PIN.` : `Approve the payment of ${inr(today)} with your UPI PIN.`}</p>
            <div className="mt-8 space-y-2">
              <Button block disabled={!waited} onClick={async () => {
                await db.profile.update('me', { subscription: startPlan(plan, autopay ? 'upi_autopay' : 'upi_once') })
                nav('/premium/done', { replace: true })
              }}>Simulate: approved</Button>
              <Button variant="ghost" block onClick={() => setStage('declined')}>Simulate: declined</Button>
            </div>
          </div>
        ) : (
          <div className="mt-8 text-center" role="alert">
            <p className="font-display text-xl font-semibold">The payment didn&rsquo;t go through</p>
            <p className="mt-2 text-muted">Nothing was charged. You can try again, or stay on the free plan. Everything you&rsquo;ve made stays.</p>
            <div className="mt-6 space-y-2">
              <Button block onClick={() => setStage('form')}>Try again</Button>
              <Button variant="ghost" block onClick={() => nav('/', { replace: true })}>Back to Today</Button>
            </div>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="pb-10">
      <TopBar title="Checkout" />
      <DemoBanner />
      <Card className="mt-4">
        <div className="flex items-baseline justify-between">
          <p className="font-medium">{plan === 'trial' ? `${TRIAL_DAYS}-day trial` : plan === 'monthly' ? 'Premium monthly' : 'Premium yearly'}</p>
          <p className="tnum font-display text-xl font-semibold">{inr(today)}</p>
        </div>
        <p className="mt-1 text-sm text-muted">
          {plan === 'trial' ? `Then ${inr(PRICES.monthly)}/month from ${firstRenewal}, unless you cancel before.` : autopay ? `Renews ${period} at ${inr(recurring)} on ${firstRenewal}.` : `Ends on ${firstRenewal}. No automatic renewal.`}
        </p>
      </Card>

      {plan === 'yearly' && (
        <fieldset className="mt-5">
          <legend className="mb-2 text-sm font-medium">How to pay</legend>
          <div className="grid grid-cols-2 gap-2">
            {([['upi_autopay', 'UPI AutoPay', 'Renews yearly'], ['upi_once', 'UPI, one time', 'No renewal']] as const).map(([v, l, h]) => (
              <label key={v} className={cx('cursor-pointer rounded-2xl p-3 ring-1', method === v ? 'bg-accent-soft ring-accent' : 'bg-surface ring-line')}>
                <input type="radio" name="method" className="sr-only" checked={method === v} onChange={() => setMethod(v)} />
                <span className="block font-medium">{l}</span><span className="text-sm text-muted">{h}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      {autopay && (
        <Card className="mt-5">
          <p className="font-medium">UPI AutoPay mandate</p>
          <dl className="mt-2 grid grid-cols-2 gap-y-1.5 text-sm">
            <dt className="text-muted">Maximum debit</dt><dd className="tnum text-right">{inr(recurring)}</dd>
            <dt className="text-muted">How often</dt><dd className="text-right capitalize">{period}</dd>
            <dt className="text-muted">First debit</dt><dd className="text-right">{plan === 'trial' ? firstRenewal : 'Today'}</dd>
          </dl>
          <p className="mt-3 text-sm text-muted">You&rsquo;ll be notified before each debit. Cancel anytime in Stride or in your UPI app.</p>
        </Card>
      )}

      <fieldset className="mt-5">
        <legend className="mb-2 text-sm font-medium">Pay with</legend>
        <div className="grid grid-cols-2 gap-2">
          {([['id', 'UPI ID'], ['app', 'Any UPI app']] as const).map(([v, l]) => (
            <label key={v} className={cx('flex min-h-12 cursor-pointer items-center justify-center rounded-2xl ring-1 font-medium', payWith === v ? 'bg-accent-soft ring-accent' : 'bg-surface ring-line')}>
              <input type="radio" name="paywith" className="sr-only" checked={payWith === v} onChange={() => setPayWith(v)} />{l}
            </label>
          ))}
        </div>
        {payWith === 'id' ? (
          <div className="mt-3">
            <label htmlFor="upi" className="mb-2 block text-sm font-medium">UPI ID</label>
            <input id="upi" value={upi} onChange={(e) => setUpi(e.target.value)} placeholder="yourname@bank" autoComplete="off" spellCheck={false} inputMode="email"
              className="h-14 w-full rounded-2xl bg-surface px-4 text-ink ring-1 ring-line placeholder:text-muted/70 focus:ring-2 focus:ring-accent focus:outline-none" />
            {upi && !looksLikeUpiId(upi) && <p className="mt-2 text-sm text-muted">A UPI ID looks like name@bank.</p>}
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted">You&rsquo;ll pick your UPI app on the next screen.</p>
        )}
      </fieldset>

      <Button block className="mt-6" disabled={!canPay} onClick={() => { setUpi(''); setStage('approve') }}>
        Pay {inr(today)} with UPI
      </Button>
    </div>
  )
}

export function PremiumDone() {
  const profile = useProfile()
  const sub = profile?.subscription
  return (
    <div className="flex min-h-dvh flex-col justify-center pb-16 text-center">
      <h1 className="font-display text-3xl font-semibold">You&rsquo;re on Premium</h1>
      <p className="mt-2 text-muted">{sub && sub.plan === 'trial' ? `Your ${TRIAL_DAYS}-day trial has started.` : 'Thanks for supporting Stride.'} (Demo: nothing was charged.)</p>
      <ul className="mx-auto mt-6 space-y-2 text-left">
        {Object.values(PREMIUM_FEATURES).map((f) => <li key={f.title} className="flex gap-2"><IconCheck className="text-accent-text" />{f.title}</li>)}
      </ul>
      <div className="mt-8 space-y-2">
        <Link to="/coach" className="flex min-h-13 items-center justify-center rounded-2xl bg-accent font-semibold text-accent-ink">Open your weekly check-in</Link>
        <Link to="/" className="flex min-h-12 items-center justify-center rounded-2xl font-medium">Back to Today</Link>
      </div>
    </div>
  )
}
