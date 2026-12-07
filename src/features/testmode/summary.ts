// The test summary a tester can choose to copy or download and send to the researcher.
//
// Built field by field from TestStats (which itself holds only counts, dates and
// random IDs) through an explicit allow-list. It contains counts and booleans, plus
// the survey answers the tester typed in. Never journal text, mood, goal text or
// daily step text: those aren't in TestStats, and this file reads nothing else.
//
// parseSummary() is the same allow-list in reverse, used by the researcher dashboard
// (results.html) so a pasted file can't smuggle in extra fields.
import { computeStreak } from '../streaks/streaks'
import { daysBetween, todayKey } from '../../shared/dates'
import type { DateKey } from '../../shared/types'
import type { Disappointment, TestStats } from './types'

/** Day 1 is the consent day. Pure, so the dashboard can share this file without the database. */
export function testDay(s: Pick<TestStats, 'startDate'>, today: DateKey = todayKey()): number {
  return s.startDate ? daysBetween(s.startDate, today) + 1 : 0
}

export const SUMMARY_FORMAT = 'stride-test-summary-v1'
export const APP_VERSION = '0.2.0'

export interface TestSummary {
  format: typeof SUMMARY_FORMAT
  testerId: string
  appVersion: string
  startDate: DateKey
  generatedOn: DateKey
  daysSinceStart: number
  daysOpened: number
  daysOpenedUnprompted: number
  daysOpenedFromReminder: number
  daysWithGoalDone: number
  goalsSet: number
  goalsDone: number
  /** goalsDone / goalsSet, 0 to 1, two decimals. */
  completionRate: number
  journalEntries: number
  coachQuestions: number
  longestStreak: number
  currentStreak: number
  onboardingCompleted: boolean
  survey: null | {
    disappointment: Disappointment
    whoBenefits: string
    mainBenefit: string
    improve: string
    alternative: string
    retakes: number
  }
}

export const SUMMARY_KEYS = [
  'format', 'testerId', 'appVersion', 'startDate', 'generatedOn', 'daysSinceStart', 'daysOpened', 'daysOpenedUnprompted',
  'daysOpenedFromReminder', 'daysWithGoalDone', 'goalsSet', 'goalsDone', 'completionRate', 'journalEntries', 'coachQuestions',
  'longestStreak', 'currentStreak', 'onboardingCompleted', 'survey',
] as const satisfies readonly (keyof TestSummary)[]

export const SURVEY_KEYS = ['disappointment', 'whoBenefits', 'mainBenefit', 'improve', 'alternative', 'retakes'] as const

/** Returns null unless the tester agreed to the test. */
export function buildSummary(s: TestStats, today: DateKey = todayKey()): TestSummary | null {
  if (s.status !== 'active' || !s.testerId || !s.startDate) return null
  const start = s.startDate
  const inTest = (d: DateKey) => d >= start
  const planned = new Set(s.plannedDates)
  // A completion only counts for a day whose steps were counted as set, so done ≤ set.
  const done = Object.values(s.completedSteps).filter((d) => planned.has(d))
  const doneDays = new Set(done.filter((d) => inTest(d) && d <= today))
  const streak = computeStreak({ keptDays: doneDays, startDate: start, today })
  const opened = s.openDates.filter(inTest)
  const prompted = new Set(s.promptedOpenDates.filter(inTest))
  const goalsSet = s.plannedDates.length * 3
  return {
    format: SUMMARY_FORMAT,
    testerId: s.testerId,
    appVersion: APP_VERSION,
    startDate: start,
    generatedOn: today,
    daysSinceStart: Math.max(0, testDay(s, today) - 1),
    daysOpened: opened.length,
    daysOpenedUnprompted: opened.filter((d) => !prompted.has(d)).length,
    daysOpenedFromReminder: prompted.size,
    daysWithGoalDone: doneDays.size,
    goalsSet,
    goalsDone: done.length,
    completionRate: goalsSet ? Math.round((done.length / goalsSet) * 100) / 100 : 0,
    journalEntries: s.journalDates.filter(inTest).length,
    coachQuestions: s.coachQuestions,
    longestStreak: streak.longest,
    currentStreak: streak.current,
    onboardingCompleted: s.onboardingCompleted,
    survey: s.survey
      ? {
          disappointment: s.survey.disappointment,
          whoBenefits: s.survey.whoBenefits,
          mainBenefit: s.survey.mainBenefit,
          improve: s.survey.improve,
          alternative: s.survey.alternative,
          retakes: s.surveyRetakes,
        }
      : null,
  }
}

export const summaryJson = (s: TestSummary) => JSON.stringify(s, null, 2)

/** Human-readable lines for the preview screen. */
export function summaryLines(s: TestSummary): { label: string; value: string }[] {
  const pct = Math.round(s.completionRate * 100)
  return [
    { label: 'Tester ID', value: s.testerId },
    { label: 'Days in the test', value: String(s.daysSinceStart + 1) },
    { label: 'Days you opened Stride', value: `${s.daysOpened} (${s.daysOpenedUnprompted} on your own, ${s.daysOpenedFromReminder} from a reminder)` },
    { label: 'Days with a step done', value: String(s.daysWithGoalDone) },
    { label: 'Steps set and done', value: `${s.goalsDone} of ${s.goalsSet} (${pct}%)` },
    { label: 'Journal entries', value: `${s.journalEntries} (the count only, never what you wrote)` },
    { label: 'Times you used the coach', value: String(s.coachQuestions) },
    { label: 'Longest streak', value: `${s.longestStreak} day${s.longestStreak === 1 ? '' : 's'}` },
    { label: 'Finished setting up', value: s.onboardingCompleted ? 'Yes' : 'No' },
    { label: 'Survey', value: s.survey ? 'Answered (your answers are included as you typed them)' : 'Not answered yet' },
  ]
}

// ---------- Reading summaries back (researcher dashboard) ----------

const int = (v: unknown, max = 100_000) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max ? v : null)
const text = (v: unknown) => (typeof v === 'string' ? v.slice(0, 500) : '')
const date = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null)

/** Rebuilds a summary from untrusted JSON, field by field. Returns null if it isn't one. */
export function parseSummary(input: unknown): TestSummary | null {
  if (!input || typeof input !== 'object') return null
  const o = input as Record<string, unknown>
  if (o.format !== SUMMARY_FORMAT || typeof o.testerId !== 'string' || !/^T-[A-Z0-9]{6}$/.test(o.testerId)) return null
  const nums = {
    daysSinceStart: int(o.daysSinceStart), daysOpened: int(o.daysOpened), daysOpenedUnprompted: int(o.daysOpenedUnprompted),
    daysOpenedFromReminder: int(o.daysOpenedFromReminder), daysWithGoalDone: int(o.daysWithGoalDone), goalsSet: int(o.goalsSet),
    goalsDone: int(o.goalsDone), journalEntries: int(o.journalEntries), coachQuestions: int(o.coachQuestions),
    longestStreak: int(o.longestStreak), currentStreak: int(o.currentStreak),
  }
  if (Object.values(nums).some((n) => n == null)) return null
  const rate = typeof o.completionRate === 'number' && o.completionRate >= 0 && o.completionRate <= 1 ? o.completionRate : null
  const startDate = date(o.startDate)
  const generatedOn = date(o.generatedOn)
  if (rate == null || !startDate || !generatedOn) return null
  let survey: TestSummary['survey'] = null
  if (o.survey && typeof o.survey === 'object') {
    const v = o.survey as Record<string, unknown>
    if (v.disappointment !== 'very' && v.disappointment !== 'somewhat' && v.disappointment !== 'not') return null
    survey = { disappointment: v.disappointment, whoBenefits: text(v.whoBenefits), mainBenefit: text(v.mainBenefit), improve: text(v.improve), alternative: text(v.alternative), retakes: int(v.retakes, 1000) ?? 0 }
  }
  return {
    format: SUMMARY_FORMAT,
    testerId: o.testerId,
    appVersion: typeof o.appVersion === 'string' ? o.appVersion.slice(0, 20) : '',
    startDate,
    generatedOn,
    ...(nums as Record<keyof typeof nums, number>),
    completionRate: rate,
    onboardingCompleted: o.onboardingCompleted === true,
    survey,
  }
}
