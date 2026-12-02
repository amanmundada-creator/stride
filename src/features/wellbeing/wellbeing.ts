// On-device wellbeing check. Runs only on mood scores, only on this device.
import { addDays } from '../../shared/dates'
import type { DateKey, MoodEntry } from '../../shared/types'

export const WINDOW_DAYS = 14
export const LOW_LEVEL = 2 // "Low" or "Rough"
export const MIN_CHECKINS = 8
export const LOW_SHARE = 0.75

export interface WellbeingResult {
  show: boolean
  checkIns: number
  lowDays: number
}

/**
 * True when mood has stayed low across the last 14 days: enough check-ins to
 * be meaningful, most of them low, and low readings at both the start and the
 * end of the window (so a single bad weekend doesn't trigger it).
 */
export function checkWellbeing(moods: MoodEntry[], today: DateKey): WellbeingResult {
  const from = addDays(today, -(WINDOW_DAYS - 1))
  const recent = moods.filter((m) => m.date >= from && m.date <= today)
  const low = recent.filter((m) => m.level <= LOW_LEVEL).map((m) => m.date).sort()
  const spansWindow = low.length > 0 && low[0]! <= addDays(from, 2) && low[low.length - 1]! >= addDays(today, -2)
  const show = recent.length >= MIN_CHECKINS && low.length / recent.length >= LOW_SHARE && spansWindow
  return { show, checkIns: recent.length, lowDays: low.length }
}

const SNOOZE_KEY = 'stride.wellbeingSnoozeUntil'
export const snoozeWellbeing = (days = 7) => localStorage.setItem(SNOOZE_KEY, String(Date.now() + days * 86_400_000))
export const isWellbeingSnoozed = () => Number(localStorage.getItem(SNOOZE_KEY) ?? 0) > Date.now()
