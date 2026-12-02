// Turns a yearly goal's onboarding answers into 12 monthly milestones.
// Pure and deterministic so it can be tested and re-run when the plan changes.
import { addMonths } from '../../shared/dates'
import type { DateKey, GoalAnswers, GoalCategory, Milestone } from '../../shared/types'

export type Stage = 'foundation' | 'build' | 'strengthen' | 'sustain'

interface CategoryPlan {
  metricLabel: string
  unit: (v: number) => string
  start: (a: GoalAnswers) => number
  target: (a: GoalAnswers) => number
  step: number
  /** Max month-on-month growth, e.g. 0.1 = 10%. */
  maxGrowth?: number
  /** Months in the ramp (before hold) at which the value stays flat to recover. */
  holdEvery?: number
  stages: Record<Stage, [title: string, tip: string]>
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const roundTo = (v: number, step: number) => Math.round(v / step) * step
const levelPick = <T,>(a: GoalAnswers, beginner: T, some: T, regular: T) =>
  a.currentLevel === 'beginner' ? beginner : a.currentLevel === 'some' ? some : regular
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
const hoursFmt = (v: number) => `${v % 1 === 0 ? v : v.toFixed(1)} h`

export const PLANS: Record<GoalCategory, CategoryPlan> = {
  fitness: {
    metricLabel: 'Active minutes a week',
    unit: (v) => `${v} min of movement a week`,
    start: (a) => Math.min(a.hoursPerWeek * 60, levelPick(a, 60, 90, 120)) * (a.pastAttempts === 'tried_stopped' ? 0.8 : 1),
    target: (a) => a.hoursPerWeek * 60,
    step: 5,
    maxGrowth: 0.1,
    holdEvery: 4,
    stages: {
      foundation: ['Make movement normal', 'Short sessions you can always finish. Showing up beats intensity.'],
      build: ['Add a little, often', 'Grow by no more than about 10% a month so your body keeps up.'],
      strengthen: ['Get stronger, not just busier', 'Mix easy days with one harder session.'],
      sustain: ['Keep it yours', 'Hold steady. Pick a fun event or route to aim at.'],
    },
  },
  study: {
    metricLabel: 'Focused study hours a week',
    unit: (v) => `${hoursFmt(v)} of focused study a week`,
    start: (a) => Math.max(2, a.hoursPerWeek * levelPick(a, 0.5, 0.65, 0.8)),
    target: (a) => a.hoursPerWeek,
    step: 0.5,
    stages: {
      foundation: ['Build the timetable', 'Fixed slots, phone in another room, one subject per block.'],
      build: ['Fill the gaps', 'List weak chapters and give each one a slot.'],
      strengthen: ['Test yourself', 'Past papers and timed practice beat re-reading.'],
      sustain: ['Revise and rest', 'Spaced revision, and protect sleep before exams.'],
    },
  },
  sleep: {
    metricLabel: 'Nights a week in bed on time',
    unit: (v) => `${v} night${v === 1 ? '' : 's'} a week in bed by your target time`,
    start: (a) => levelPick(a, 2, 3, 5),
    target: () => 6,
    step: 1,
    stages: {
      foundation: ['Pick a bedtime and protect it', 'Same wake-up time every day, even Sundays.'],
      build: ['Screens down earlier', 'Phone charging outside the bed 30 minutes before.'],
      strengthen: ['Make mornings easy', 'Daylight soon after waking helps set your body clock.'],
      sustain: ['Keep the rhythm', 'One flexible night a week is fine. Get back on track the next day.'],
    },
  },
  diet: {
    metricLabel: 'Days a week you keep your food habits',
    unit: (v) => `${v} day${v === 1 ? '' : 's'} a week keeping your food habits`,
    start: (a) => levelPick(a, 2, 3, 4),
    target: () => 6,
    step: 1,
    stages: {
      foundation: ['Add, don’t cut', 'Add one fruit or vegetable to a meal each day.'],
      build: ['Water first', 'A glass of water before chai, coffee or a fizzy drink.'],
      strengthen: ['Regular meals', 'Eat at roughly the same times. Skipping meals is not the plan.'],
      sustain: ['Enjoy food, keep the habits', 'Festivals and treats are part of life. Habits carry on afterwards.'],
    },
  },
  skill: {
    metricLabel: 'Practice hours a week',
    unit: (v) => `${hoursFmt(v)} of practice a week`,
    start: (a) => Math.max(1, a.hoursPerWeek * levelPick(a, 0.5, 0.65, 0.8)),
    target: (a) => a.hoursPerWeek,
    step: 0.5,
    stages: {
      foundation: ['Learn the basics', 'Small daily practice. Follow one course or teacher, not ten.'],
      build: ['Make a first small thing', 'Finish a tiny project, even a rough one.'],
      strengthen: ['Share and get feedback', 'Show someone what you made and ask one question.'],
      sustain: ['Go deeper', 'Pick one area you enjoy and practise it on purpose.'],
    },
  },
  custom: {
    metricLabel: 'Hours a week',
    unit: (v) => `${hoursFmt(v)} a week`,
    start: (a) => Math.max(1, a.hoursPerWeek * levelPick(a, 0.5, 0.65, 0.8)),
    target: (a) => a.hoursPerWeek,
    step: 0.5,
    stages: {
      foundation: ['Start small', 'Make it easy enough that you can do it on a bad day.'],
      build: ['Grow a little', 'Add a bit of time once the habit feels normal.'],
      strengthen: ['Push one notch', 'Try something slightly harder than last month.'],
      sustain: ['Keep it going', 'Hold steady and notice how far you have come.'],
    },
  },
}

/** Months it takes to reach the target. Slower for beginners and for people who tried before and stopped. */
export function rampMonths(a: GoalAnswers): number {
  const base = levelPick(a, 8, 6, 4)
  return clamp(base + (a.pastAttempts === 'tried_stopped' ? 2 : 0), 3, 11)
}

export function stageFor(i: number, ramp: number): Stage {
  if (i >= ramp) return 'sustain'
  if (i < Math.ceil(ramp / 3)) return 'foundation'
  if (i < Math.ceil((2 * ramp) / 3)) return 'build'
  return 'strengthen'
}

export function generateMilestones(goalId: string, category: GoalCategory, answers: GoalAnswers, startDate: DateKey): Milestone[] {
  const plan = PLANS[category]
  const ramp = rampMonths(answers)
  const target = roundTo(Math.max(plan.target(answers), plan.step), plan.step)
  const start = Math.min(target, Math.max(plan.step, roundTo(plan.start(answers), plan.step)))
  const out: Milestone[] = []
  let prev = start
  for (let i = 0; i < 12; i++) {
    let v: number
    if (i === 0) v = start
    else if (i >= ramp) v = target
    else v = start + ((target - start) * i) / (ramp - 1 || 1)
    if (plan.holdEvery && i > 0 && i < ramp && i % plan.holdEvery === plan.holdEvery - 1) v = prev
    if (plan.maxGrowth && i > 0) v = Math.min(v, prev * (1 + plan.maxGrowth))
    v = Math.min(target, Math.max(prev, i === 0 ? v : Math.floor(v / plan.step) * plan.step))
    const stage = stageFor(i, ramp)
    const [title, tip] = plan.stages[stage]
    const held = plan.holdEvery && i > 0 && v === prev && i < ramp
    out.push({
      id: `${goalId}:m${i}`,
      goalId,
      monthIndex: i,
      monthStart: addMonths(startDate, i),
      title: cap(plan.unit(v)),
      detail: held ? `${title}. A steady month to let your body catch up.` : `${title}. ${tip}`,
      metricLabel: plan.metricLabel,
      metricValue: v,
    })
    prev = v
  }
  return out
}

/** How many linked daily steps a week this goal expects. The year total is this × 52. */
export function weeklyStepsFor(category: GoalCategory, a: GoalAnswers): number {
  const h = a.hoursPerWeek
  switch (category) {
    case 'fitness': return clamp(Math.round(h / 0.75), 2, 6)
    case 'study': return clamp(Math.round(h / 1.5), 3, 7)
    case 'sleep': return 5
    case 'diet': return 5
    case 'skill': return clamp(Math.round(h), 2, 6)
    case 'custom': return clamp(Math.round(h), 2, 5)
  }
}

export const yearlySteps = (weeklySteps: number) => weeklySteps * 52
