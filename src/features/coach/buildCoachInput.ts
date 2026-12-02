// The ONLY place that assembles data for the AI coach. It reads goals,
// milestones, daily steps, the coach's own approved preferences, and mood
// scores only when the user allowed it. It never touches the journal.
import { db } from '../../db/schema'
import { minimizeInput } from '../../ai/minimize'
import type { CoachInput, CoachPreferences } from '../../ai/types'
import { addDays, todayKey, weekKey } from '../../shared/dates'

export const COACH_HISTORY_DAYS = 120

export async function buildCoachInput(today = todayKey()): Promise<CoachInput> {
  const from = addDays(today, -COACH_HISTORY_DAYS)
  const [profile, goals, milestones, completions, approved] = await Promise.all([
    db.profile.get('me'),
    db.yearlyGoals.toArray(),
    db.milestones.toArray(),
    db.dailyGoals.where('date').aboveOrEqual(from).toArray(),
    db.suggestions.where('status').equals('approved').toArray(),
  ])
  const wk = weekKey(today)
  const preferences: CoachPreferences = {
    avoidDays: approved.flatMap((s) => (s.payload.kind === 'avoid_day' ? [{ goalId: s.payload.goalId, weekday: s.payload.weekday }] : [])),
    focusGoalIds: approved.flatMap((s) => (s.payload.kind === 'add_step' && s.weekKey === wk ? [s.payload.goalId] : [])),
    lighter: approved.some((s) => s.payload.kind === 'lighter_week' && s.weekKey === wk),
  }
  const input: CoachInput = { goals, milestones, completions, preferences }
  if (profile?.aiMayReadMood) input.moods = await db.moods.where('date').aboveOrEqual(from).toArray()
  return minimizeInput(input)
}
