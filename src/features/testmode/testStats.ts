// Test mode: the ONE module that reads and writes test statistics.
//
// Auditable on purpose. Every recorder below takes only a date, a random ID, a
// boolean or nothing at all, so there is no way for journal text, mood, goal text
// or daily step text to reach the stats. Nothing here talks to the network: the
// numbers stay in this browser until the tester chooses to copy or download a
// summary (see summary.ts).
//
// Nothing is counted unless status is 'active', which only happens after the
// tester taps "I agree" on the consent screen.
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { todayKey } from '../../shared/dates'
import type { DateKey } from '../../shared/types'
import type { SurveyAnswers, TestStats } from './types'
import { testDay } from './summary'

export const SURVEY_DAY = 7
export const MAX_ANSWER = 500
// No 0/O, 1/I/L: easy to read aloud or copy by hand.
const ID_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ'

export function generateTesterId(rand: (n: number) => Uint8Array = (n) => crypto.getRandomValues(new Uint8Array(n))): string {
  const bytes = rand(6)
  return 'T-' + Array.from(bytes, (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join('')
}

const blank = (): TestStats => ({
  id: 'me',
  status: 'undecided',
  openDates: [],
  promptedOpenDates: [],
  onboardingCompleted: false,
  plannedDates: [],
  completedSteps: {},
  journalDates: [],
  coachQuestions: 0,
  surveyRetakes: 0,
  surveyPromptDismissed: false,
})

export const getTestStats = async (): Promise<TestStats> => (await db.testStats.get('me')) ?? blank()

/** undefined while loading. */
export const useTestStats = () => useLiveQuery(() => getTestStats(), [])

const addDate = (list: DateKey[], d: DateKey) => (list.includes(d) ? list : [...list, d].sort())

/** Applies a change to the stats in one transaction. Only runs while the test is active. */
async function record(change: (s: TestStats) => void): Promise<void> {
  try {
    await db.transaction('rw', db.testStats, async () => {
      const s = await getTestStats()
      if (s.status !== 'active') return
      change(s)
      await db.testStats.put(s)
    })
  } catch {
    // Counting must never break the app.
  }
}

// ---------- Consent ----------

export async function agreeToTest(alreadyOnboarded: boolean): Promise<TestStats> {
  const today = todayKey()
  const s: TestStats = {
    ...blank(),
    status: 'active',
    testerId: generateTesterId(),
    consentedAt: Date.now(),
    startDate: today,
    openDates: [today],
    // An existing install that joins later already finished onboarding: count it, so
    // "completed onboarding" reflects reality rather than when they happened to join.
    onboardingCompleted: alreadyOnboarded,
  }
  await db.testStats.put(s)
  return s
}

/**
 * Right after "I agree": steps already planned for today or later count as set, so a
 * tester who planned before joining isn't shown ticks without plans. Reads only each
 * step's random ID, date and done state, never its text.
 */
export async function adoptExistingPlans(): Promise<void> {
  const today = todayKey()
  const rows = await db.dailyGoals.where('date').aboveOrEqual(today).toArray()
  const byDate = new Map<DateKey, { id: string; done: boolean }[]>()
  for (const r of rows) byDate.set(r.date, [...(byDate.get(r.date) ?? []), { id: r.id, done: !!r.completedAt }])
  for (const [date, steps] of byDate) await recordPlan(date, steps)
}

export async function declineTest(): Promise<void> {
  await db.testStats.put({ ...blank(), status: 'declined' })
}

/** Turning test mode off stops counting and deletes the test numbers from this device. */
export async function turnOffTest(): Promise<void> {
  await db.testStats.put({ ...blank(), status: 'off' })
}

/** From Settings: show the consent screen again. */
export async function reopenConsent(): Promise<void> {
  await db.testStats.put({ ...blank(), status: 'undecided' })
}

// ---------- Recorders (hooks called from the app) ----------

/** App opened (or brought back to the front on a new day). `prompted` = opened from a reminder tap. */
export const recordOpen = (prompted: boolean) => record((s) => {
  const d = todayKey()
  s.openDates = addDate(s.openDates, d)
  if (prompted) s.promptedOpenDates = addDate(s.promptedOpenDates, d)
})

export const recordOnboardingCompleted = () => record((s) => { s.onboardingCompleted = true })

/**
 * A day's three steps were set or edited. Only the date and each step's random ID and
 * done state are passed in. Editing a day doesn't count it twice.
 */
export const recordPlan = (date: DateKey, steps: { id: string; done: boolean }[]) => record((s) => {
  s.plannedDates = addDate(s.plannedDates, date)
  for (const st of steps) {
    if (st.done) s.completedSteps[st.id] = date
    else delete s.completedSteps[st.id]
  }
  // Steps that no longer exist for that day (replaced while editing) stop counting.
  const ids = new Set(steps.map((st) => st.id))
  for (const [id, d] of Object.entries(s.completedSteps)) if (d === date && !ids.has(id)) delete s.completedSteps[id]
})

/** A step was ticked or unticked. Unticking takes the completion back off. */
export const recordStepToggle = (stepId: string, date: DateKey, done: boolean) => record((s) => {
  if (done) s.completedSteps[stepId] = date
  else delete s.completedSteps[stepId]
})

/** A journal entry was saved. Only the date is known here; repeat saves on a day count once. */
export const recordJournalSave = (date: DateKey) => record((s) => { s.journalDates = addDate(s.journalDates, date) })

/** The tester started a coach interaction (opened a note, approved or skipped an adjustment, used an idea, opened "Why?"). */
export const recordCoachQuestion = () => record((s) => { s.coachQuestions += 1 })

// ---------- Survey ----------

export const clampAnswer = (t: string) => t.replace(/\s+/g, ' ').trim().slice(0, MAX_ANSWER)

export async function saveSurvey(a: SurveyAnswers): Promise<void> {
  await record((s) => {
    if (s.survey) s.surveyRetakes += 1
    s.survey = {
      disappointment: a.disappointment,
      whoBenefits: clampAnswer(a.whoBenefits),
      mainBenefit: clampAnswer(a.mainBenefit),
      improve: clampAnswer(a.improve),
      alternative: clampAnswer(a.alternative),
      completedAt: Date.now(),
    }
  })
}

export const dismissSurveyPrompt = () => record((s) => { s.surveyPromptDismissed = true })

export { testDay }

/** The day-7 card shows on Today from day 7 until the survey is done or the tester taps "Not now". Once only. */
export function surveyDue(s: TestStats, today: DateKey = todayKey()): boolean {
  return s.status === 'active' && !s.survey && !s.surveyPromptDismissed && testDay(s, today) >= SURVEY_DAY
}
