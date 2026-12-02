import { describe, expect, it } from 'vitest'
import { cancelAutopay, isPremium, looksLikeUpiId, nextCharge, PRICES, startPlan, yearlySaving } from './subscription'

const DAY = 86_400_000
const T0 = Date.UTC(2026, 11, 2)

describe('plans and the feature gate', () => {
  it('free and missing subscriptions are not premium', () => {
    expect(isPremium(undefined)).toBe(false)
    expect(isPremium({ plan: 'free' })).toBe(false)
  })

  it('prices match the brief', () => {
    expect(PRICES).toEqual({ monthly: 79, yearly: 599, trial: 29 })
    expect(yearlySaving()).toBe(37)
  })

  it('a 7-day trial is premium, and converts via AutoPay unless cancelled', () => {
    const sub = startPlan('trial', 'upi_autopay', T0)
    expect(isPremium(sub, T0 + 3 * DAY)).toBe(true)
    expect(nextCharge(sub)).toEqual({ amount: 79, at: T0 + 7 * DAY })
    expect(isPremium(sub, T0 + 8 * DAY)).toBe(true) // renewed by AutoPay (simulated)
    const cancelled = cancelAutopay(sub, T0 + 2 * DAY)
    expect(isPremium(cancelled, T0 + 6 * DAY)).toBe(true) // keeps access until the period ends
    expect(isPremium(cancelled, T0 + 8 * DAY)).toBe(false)
    expect(nextCharge(cancelled)).toBeNull()
  })

  it('one-time yearly UPI lapses after a year', () => {
    const sub = startPlan('yearly', 'upi_once', T0)
    expect(sub.plan !== 'free' && sub.autopay).toBe(false)
    expect(isPremium(sub, T0 + 364 * DAY)).toBe(true)
    expect(isPremium(sub, T0 + 366 * DAY)).toBe(false)
  })

  it('checks UPI ID shape only', () => {
    expect(looksLikeUpiId('aarav.17@okbank')).toBe(true)
    expect(looksLikeUpiId('not an id')).toBe(false)
    expect(looksLikeUpiId('@bank')).toBe(false)
  })
})
