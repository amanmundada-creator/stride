// Test mode data shapes. Deliberately narrow: counts, booleans, calendar dates,
// random IDs, and the survey answers a tester types in themselves. There is no
// field for journal text, mood, goal text or daily step text, and there must never be.
import type { DateKey } from '../../shared/types'

export type TestStatus = 'undecided' | 'active' | 'declined' | 'off'

export type Disappointment = 'very' | 'somewhat' | 'not'

export interface SurveyAnswers {
  /** "How would you feel if you could no longer use Stride?" */
  disappointment: Disappointment
  /** Free text the tester types in. Each is optional and capped at 500 characters. */
  whoBenefits: string
  mainBenefit: string
  improve: string
  alternative: string
}

export interface TestStats {
  id: 'me'
  status: TestStatus
  /** Anonymous, random, e.g. "T-4F9K2Q". Not derived from anything about the tester. */
  testerId?: string
  consentedAt?: number
  /** The consent day. Nothing is counted before it. */
  startDate?: DateKey
  /** Distinct days the app was opened. */
  openDates: DateKey[]
  /** Days the app was opened by tapping a reminder notification. */
  promptedOpenDates: DateKey[]
  onboardingCompleted: boolean
  /** Days for which a set of three steps was planned (each counts as 3 steps set). */
  plannedDates: DateKey[]
  /** Completed steps: random step ID → the day it belongs to. No step text. */
  completedSteps: Record<string, DateKey>
  /** Days with a saved journal entry (the count only; never the entry). */
  journalDates: DateKey[]
  /** Coach interactions the tester started (see README for the exact list). */
  coachQuestions: number
  survey?: SurveyAnswers & { completedAt: number }
  surveyRetakes: number
  /** The day-7 card on Today was dismissed with "Not now". */
  surveyPromptDismissed: boolean
}
