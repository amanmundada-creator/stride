import type { DateKey } from './types'
import { now as clockNow } from './clock'

const pad = (n: number) => String(n).padStart(2, '0')

export function toKey(d: Date): DateKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function fromKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y!, m! - 1, d!)
}

export function todayKey(now: Date = clockNow()): DateKey {
  return toKey(now)
}

export function addDays(key: DateKey, n: number): DateKey {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

export function addMonths(key: DateKey, n: number): DateKey {
  const d = fromKey(key)
  return toKey(new Date(d.getFullYear(), d.getMonth() + n, 1))
}

export function daysBetween(a: DateKey, b: DateKey): number {
  return Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86_400_000)
}

/** ISO week key such as 2026-W49. Weeks start on Monday. */
export function weekKey(key: DateKey): string {
  const d = fromKey(key)
  const day = (d.getDay() + 6) % 7 // Mon=0
  d.setDate(d.getDate() - day + 3) // Thursday of this week
  const firstThu = new Date(d.getFullYear(), 0, 4)
  const week = 1 + Math.round(((d.getTime() - firstThu.getTime()) / 86_400_000 - 3 + ((firstThu.getDay() + 6) % 7)) / 7)
  return `${d.getFullYear()}-W${pad(week)}`
}

export function formatLong(key: DateKey): string {
  return fromKey(key).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
}

export function formatShort(key: DateKey): string {
  return fromKey(key).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export function monthName(key: DateKey): string {
  return fromKey(key).toLocaleDateString('en-IN', { month: 'long' })
}
