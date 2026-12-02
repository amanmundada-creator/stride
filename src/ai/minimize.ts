// Rebuilds a CoachInput field by field, dropping anything not on the allow-list.
// Even if something extra were attached upstream, it cannot leave this function.
import type { CoachInput } from './types'

export function minimizeInput(input: CoachInput): CoachInput {
  const out: CoachInput = {
    goals: input.goals.map((g) => ({
      id: g.id, category: g.category, title: g.title, weeklySteps: g.weeklySteps, startDate: g.startDate, createdAt: g.createdAt,
      answers: { currentLevel: g.answers.currentLevel, hoursPerWeek: g.answers.hoursPerWeek, pastAttempts: g.answers.pastAttempts },
    })),
    milestones: input.milestones.map((m) => ({
      id: m.id, goalId: m.goalId, monthIndex: m.monthIndex, monthStart: m.monthStart, title: m.title, detail: m.detail, metricLabel: m.metricLabel, metricValue: m.metricValue,
    })),
    completions: input.completions.map((c) => ({
      id: c.id, date: c.date, yearlyGoalId: c.yearlyGoalId, title: c.title, order: c.order, source: c.source, completedAt: c.completedAt,
    })),
  }
  if (input.moods) out.moods = input.moods.map((m) => ({ id: m.id, date: m.date, level: m.level, at: m.at }))
  if (input.preferences) {
    out.preferences = {
      avoidDays: input.preferences.avoidDays.map((a) => ({ goalId: a.goalId, weekday: a.weekday })),
      focusGoalIds: [...input.preferences.focusGoalIds],
      lighter: !!input.preferences.lighter,
    }
  }
  return out
}
