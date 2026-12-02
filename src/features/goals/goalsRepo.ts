import { db } from '../../db/schema'
import { newId } from '../../shared/id'
import { fromKey, todayKey } from '../../shared/dates'
import type { GoalAnswers, GoalCategory, YearlyGoal } from '../../shared/types'
import { generateMilestones, weeklyStepsFor, yearlySteps } from './milestones'

export async function createGoal(category: GoalCategory, title: string, answers: GoalAnswers, startDate = todayKey()): Promise<YearlyGoal> {
  const goal: YearlyGoal = {
    id: newId(),
    category,
    title: title.trim(),
    answers,
    weeklySteps: weeklyStepsFor(category, answers),
    startDate,
    createdAt: Date.now(),
  }
  await db.transaction('rw', db.yearlyGoals, db.milestones, async () => {
    await db.yearlyGoals.add(goal)
    await db.milestones.bulkAdd(generateMilestones(goal.id, category, answers, startDate))
  })
  return goal
}

export async function deleteGoal(id: string) {
  await db.transaction('rw', db.yearlyGoals, db.milestones, db.dailyGoals, async () => {
    await db.yearlyGoals.delete(id)
    await db.milestones.where('goalId').equals(id).delete()
    await db.dailyGoals.where('yearlyGoalId').equals(id).delete()
  })
}

export interface GoalProgress { done: number; total: number; percent: number; perStep: number }

export function progressFor(goal: YearlyGoal, doneCount: number): GoalProgress {
  const total = yearlySteps(goal.weeklySteps)
  return { done: doneCount, total, percent: Math.min(100, (doneCount / total) * 100), perStep: 100 / total }
}

export const formatPercent = (p: number) => (p < 1 ? p.toFixed(1) : p < 10 ? p.toFixed(1).replace(/\.0$/, '') : Math.round(p).toString())

export function currentMonthIndex(startDate: string, today = todayKey()) {
  const s = fromKey(startDate)
  const t = fromKey(today)
  return Math.max(0, Math.min(11, (t.getFullYear() - s.getFullYear()) * 12 + t.getMonth() - s.getMonth()))
}
