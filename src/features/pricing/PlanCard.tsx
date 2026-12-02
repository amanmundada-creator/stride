import { useState } from 'react'
import { Link } from 'react-router'
import { db } from '../../db/schema'
import { useProfile } from '../../db/hooks'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import { cancelAutopay, isPremium, nextCharge, planLabel } from './subscription'

const date = (t: number) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export function PlanCard() {
  const profile = useProfile()
  const [confirm, setConfirm] = useState(false)
  if (!profile) return null
  const sub = profile.subscription
  const premium = isPremium(sub)
  const charge = sub ? (sub.plan === 'free' ? null : nextCharge(sub)) : null
  return (
    <Card>
      <p className="font-display text-lg font-semibold">{premium ? planLabel(sub) : 'Free'}</p>
      {sub && sub.plan !== 'free' && premium && (
        <p className="mt-1 text-sm text-muted">
          {charge ? `UPI AutoPay: ₹${charge.amount} on ${date(charge.at)}.` : `Premium until ${date(sub.renewsAt)}. It won’t renew.`}
        </p>
      )}
      {!premium && <p className="mt-1 text-sm text-muted">Goals, reminders, journal and more. Premium adds the AI coach, insights and encrypted backup.</p>}
      <div className="mt-4 space-y-2">
        {!premium && <Link to="/premium" className="flex min-h-12 items-center justify-center rounded-2xl bg-accent font-semibold text-accent-ink">See Premium</Link>}
        {charge && !confirm && <Button variant="secondary" block onClick={() => setConfirm(true)}>Cancel AutoPay</Button>}
        {charge && confirm && sub && sub.plan !== 'free' && (
          <div className="rounded-2xl bg-surface-2 p-4" role="alert">
            <p className="text-[15px]">Cancel AutoPay? You keep Premium until {date(sub.renewsAt)}, then move to Free. Nothing you&rsquo;ve made is deleted.</p>
            <div className="mt-3 flex gap-2">
              <Button variant="ghost" block onClick={() => setConfirm(false)}>Keep it</Button>
              <Button variant="danger" block onClick={async () => { await db.profile.update('me', { subscription: cancelAutopay(sub) }); setConfirm(false) }}>Cancel AutoPay</Button>
            </div>
          </div>
        )}
        {profile.demo && (
          <Button variant="ghost" block onClick={() => db.profile.update('me', { subscription: premium ? { plan: 'free' } : { plan: 'yearly', method: 'upi_autopay', startedAt: Date.now(), renewsAt: Date.now() + 365 * 86_400_000, autopay: true } })}>
            Demo: switch to {premium ? 'Free' : 'Premium'}
          </Button>
        )}
      </div>
    </Card>
  )
}
