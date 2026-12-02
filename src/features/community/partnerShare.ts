// Exactly what an accountability partner can see: goal titles, this week's
// step counts and the streak number. Never journal entries, moods, step
// details or anything else.
import type { DailyGoal, DateKey, YearlyGoal } from '../../shared/types'
import { addDays, fromKey } from '../../shared/dates'

export interface PartnerShare {
  name: string
  streak: number
  goals: { title: string; weekDone: number; weekPlanned: number }[]
}

export function buildPartnerShare(name: string, goals: YearlyGoal[], steps: DailyGoal[], streak: number, today: DateKey): PartnerShare {
  const monday = addDays(today, -((fromKey(today).getDay() + 6) % 7))
  const week = steps.filter((s) => s.date >= monday && s.date <= today)
  return {
    name,
    streak,
    goals: goals.map((g) => ({
      title: g.title,
      weekDone: week.filter((s) => s.yearlyGoalId === g.id && s.completedAt).length,
      weekPlanned: week.filter((s) => s.yearlyGoalId === g.id).length,
    })),
  }
}

export function newInviteCode(rand = Math.random) {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  return 'STR-' + Array.from({ length: 4 }, () => chars[Math.floor(rand() * chars.length)]).join('')
}

export const isInviteCode = (v: string) => /^STR-[A-HJ-NP-Z2-9]{4}$/i.test(v.trim())
