import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useProfile } from '../../db/hooks'
import { IconLock } from '../../ui/icons'
import { isPremium, PREMIUM_FEATURES, type PremiumFeature } from './subscription'

export function usePremium(): boolean | undefined {
  const profile = useProfile()
  return profile === undefined ? undefined : isPremium(profile?.subscription)
}

/** Renders children for Premium users; otherwise a calm locked card that explains what's inside. */
export function PremiumGate({ feature, children, compact }: { feature: PremiumFeature; children: ReactNode; compact?: boolean }) {
  const premium = usePremium()
  if (premium === undefined) return null
  if (premium) return <>{children}</>
  const f = PREMIUM_FEATURES[feature]
  return (
    <div className={compact ? 'mt-6' : 'mt-4'}>
      <div className="rounded-[22px] bg-surface p-5 ring-1 ring-line">
        <p className="flex items-center gap-1.5 text-sm font-medium text-accent-text"><IconLock width={16} height={16} /> Premium</p>
        <p className="mt-1 font-display text-lg font-semibold">{f.title}</p>
        <p className="mt-1 text-[15px] text-muted">{f.blurb}</p>
        <Link to="/premium" className="mt-4 inline-flex min-h-12 items-center justify-center rounded-2xl bg-accent px-5 font-semibold text-accent-ink">See plans</Link>
      </div>
    </div>
  )
}
