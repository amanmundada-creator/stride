// Plans and the feature gate. All payments are MOCKED: nothing is charged and
// no payment details are stored.
import type { Subscription } from '../../db/schema'

export const PRICES = { monthly: 79, yearly: 599, trial: 29 } as const
export const TRIAL_DAYS = 7
const DAY = 86_400_000

export type PremiumFeature = 'coach_plan' | 'weekly_checkin' | 'coach_ideas' | 'insights' | 'backup'

export const PREMIUM_FEATURES: Record<PremiumFeature, { title: string; blurb: string }> = {
  coach_plan: { title: 'Personal AI plan', blurb: 'A plan for each goal that follows how you actually do.' },
  weekly_checkin: { title: 'Weekly adjustments', blurb: 'Small, explained changes to your plan every week.' },
  coach_ideas: { title: 'Daily step ideas', blurb: 'Three ideas from your coach when you plan tomorrow.' },
  insights: { title: 'Insights', blurb: 'Your year so far: mood trends, best days, what works.' },
  backup: { title: 'Encrypted backup', blurb: 'Save everything to a file only your passphrase can open.' },
}

export const FREE_FEATURES = ['Yearly goals and monthly milestones', 'Three daily steps and streaks', 'Reminders', 'Private encrypted journal', 'Mood check-ins', 'Routines, habits and focus mode']

export const yearlySaving = () => Math.round((1 - PRICES.yearly / (PRICES.monthly * 12)) * 100)

export function isPremium(sub: Subscription | undefined, now = Date.now()): boolean {
  if (!sub || sub.plan === 'free') return false
  if (now < sub.renewsAt) return true
  // Past the period end: an active AutoPay mandate renews (simulated here); a cancelled one lapses.
  return sub.autopay && !sub.cancelledAt
}

export function startPlan(plan: 'trial' | 'monthly' | 'yearly', method: 'upi_autopay' | 'upi_once', now = Date.now()): Subscription {
  const days = plan === 'trial' ? TRIAL_DAYS : plan === 'monthly' ? 30 : 365
  return { plan, method, startedAt: now, renewsAt: now + days * DAY, autopay: method === 'upi_autopay' }
}

export function cancelAutopay(sub: Subscription, now = Date.now()): Subscription {
  if (sub.plan === 'free') return sub
  return { ...sub, autopay: false, cancelledAt: now }
}

export function planLabel(sub: Subscription | undefined): string {
  if (!sub || sub.plan === 'free') return 'Free'
  return { trial: 'Premium trial', monthly: 'Premium, monthly', yearly: 'Premium, yearly' }[sub.plan]
}

/** What the trial converts to, and what AutoPay will debit. */
export function nextCharge(sub: Subscription): { amount: number; at: number } | null {
  if (sub.plan === 'free' || !sub.autopay) return null
  return { amount: sub.plan === 'yearly' ? PRICES.yearly : PRICES.monthly, at: sub.renewsAt }
}

/** Simple UPI ID shape check, e.g. name@bank. Demo only; the value is never stored. */
export const looksLikeUpiId = (v: string) => /^[a-z0-9._-]{2,256}@[a-z][a-z0-9.-]{1,63}$/i.test(v.trim())
