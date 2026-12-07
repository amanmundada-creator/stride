import { db, type StoredSuggestion } from '../../db/schema'
import type { Suggestion } from '../../ai/types'
import { todayKey, weekKey } from '../../shared/dates'
import { PLANS } from '../goals/milestones'
import { buildCoachInput } from './buildCoachInput'
import { getCoach } from './coach'
import { recordCoachQuestion } from '../testmode/testStats'

/** Generates this week's suggestions once and stores them. Decisions already made are kept. */
export async function refreshWeekly(today = todayKey()): Promise<void> {
  const wk = weekKey(today)
  const existing = await db.suggestions.where('weekKey').equals(wk).toArray()
  if (existing.length) return
  const fresh = await getCoach().weekly(await buildCoachInput(today), today)
  const profile = await db.profile.get('me')
  const useful = fresh.filter((s) =>
    // Don't suggest moving a reminder to the time it's already at.
    !(s.payload.kind === 'move_reminder' && profile?.reminders.some((r) => r.kind === 'morning' && r.time === (s.payload as { time: string }).time)),
  )
  const now = Date.now()
  await db.suggestions.bulkPut(useful.map((s) => ({ ...s, status: 'pending' as const, createdAt: now })))
}

export async function decide(id: string, approve: boolean) {
  const s = await db.suggestions.get(id)
  if (!s || s.status !== 'pending') return
  await recordCoachQuestion()
  if (approve) await apply(s)
  await db.suggestions.update(id, { status: approve ? 'approved' : 'rejected', decidedAt: Date.now() })
}

async function apply(s: Suggestion) {
  const p = s.payload
  if (p.kind === 'raise' || p.kind === 'ease') {
    const goal = await db.yearlyGoals.get(p.goalId)
    if (!goal) return
    const plan = PLANS[goal.category]
    const ms = await db.milestones.where('goalId').equals(p.goalId).sortBy('monthIndex')
    await db.transaction('rw', db.milestones, async () => {
      for (const m of ms) {
        if (m.monthIndex < p.monthIndex) continue
        let v = m.metricValue
        if (m.monthIndex === p.monthIndex) v = p.to
        else if (p.kind === 'raise' && v < p.to) v = p.to // later months never drop below the new level
        if (v !== m.metricValue) {
          const label = plan.unit(v)
          await db.milestones.update(m.id, { metricValue: v, title: label.charAt(0).toUpperCase() + label.slice(1) })
        }
      }
    })
  } else if (p.kind === 'move_reminder') {
    const profile = await db.profile.get('me')
    if (!profile) return
    await db.profile.update('me', { reminders: profile.reminders.map((r) => (r.kind === p.reminder ? { ...r, time: p.time } : r)) })
  }
  // add_step, avoid_day and lighter_week take effect through CoachPreferences in buildCoachInput.
}

export type { StoredSuggestion }
