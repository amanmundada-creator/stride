// Researcher dashboard maths. Pure functions, no DOM, so they're unit-tested.
import { parseSummary, type TestSummary } from '../features/testmode/summary'

export const BENCHMARK = 0.4 // Sean Ellis: 40% "very disappointed" suggests product-market fit

/**
 * Pulls every test summary out of pasted text or file contents: one JSON object, an
 * array of them, or several objects pasted one after another (with any text between).
 * Anything that isn't a valid summary is counted as rejected, never half-loaded.
 */
export function extractSummaries(text: string): { summaries: TestSummary[]; rejected: number } {
  const summaries: TestSummary[] = []
  let rejected = 0
  const take = (v: unknown) => {
    if (Array.isArray(v)) return v.forEach(take)
    const s = parseSummary(v)
    if (s) summaries.push(s)
    else rejected++
  }
  const trimmed = text.trim()
  if (!trimmed) return { summaries, rejected }
  try {
    take(JSON.parse(trimmed))
    return { summaries, rejected }
  } catch {
    // Not one JSON value: scan for top-level {...} blocks.
  }
  let depth = 0, start = -1, inStr = false, esc = false
  for (let i = 0; i < trimmed.length; i++) {
    const c = trimmed[i]
    if (inStr) {
      if (esc) esc = false
      else if (c === '\\') esc = true
      else if (c === '"') inStr = false
      continue
    }
    if (c === '"') inStr = true
    else if (c === '{') { if (depth++ === 0) start = i }
    else if (c === '}' && depth > 0 && --depth === 0) {
      try { take(JSON.parse(trimmed.slice(start, i + 1))) } catch { rejected++ }
    }
  }
  return { summaries, rejected }
}

/** One row per tester: if the same tester sent several summaries, the newest wins. */
export function dedupe(list: TestSummary[]): TestSummary[] {
  const by = new Map<string, TestSummary>()
  for (const s of list) {
    const prev = by.get(s.testerId)
    if (!prev || s.generatedOn > prev.generatedOn || (s.generatedOn === prev.generatedOn && s.daysSinceStart >= prev.daysSinceStart)) by.set(s.testerId, s)
  }
  return [...by.values()].sort((a, b) => a.testerId.localeCompare(b.testerId))
}

export interface Averages {
  daysOpened: number
  daysOpenedUnprompted: number
  daysWithGoalDone: number
  completionRate: number
  journalEntries: number
  coachQuestions: number
  longestStreak: number
}
export const AVERAGE_KEYS: (keyof Averages)[] = ['daysOpened', 'daysOpenedUnprompted', 'daysWithGoalDone', 'completionRate', 'journalEntries', 'coachQuestions', 'longestStreak']

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

export function averages(list: TestSummary[]): Averages | null {
  if (!list.length) return null
  return Object.fromEntries(AVERAGE_KEYS.map((k) => [k, mean(list.map((s) => s[k]))!])) as unknown as Averages
}

export interface Results {
  testers: number
  surveyed: number
  split: { very: number; somewhat: number; not: number }
  /** Share of surveyed testers who'd be "very disappointed", 0 to 1. null with no survey answers. */
  seanEllis: number | null
  meetsBenchmark: boolean
  onboardingRate: number | null
  averages: Averages | null
  /** Very disappointed vs everyone else who answered. */
  compare: { very: Averages | null; others: Averages | null }
  answers: Record<'whoBenefits' | 'mainBenefit' | 'alternative' | 'improve', { testerId: string; disappointment: string; text: string }[]>
}

export function computeResults(input: TestSummary[]): Results {
  const list = dedupe(input)
  const answered = list.filter((s) => s.survey)
  const split = { very: 0, somewhat: 0, not: 0 }
  for (const s of answered) split[s.survey!.disappointment]++
  const seanEllis = answered.length ? split.very / answered.length : null
  const answers: Results['answers'] = { whoBenefits: [], mainBenefit: [], alternative: [], improve: [] }
  for (const s of answered) {
    for (const k of Object.keys(answers) as (keyof Results['answers'])[]) {
      const text = s.survey![k].trim()
      if (text) answers[k].push({ testerId: s.testerId, disappointment: s.survey!.disappointment, text })
    }
  }
  return {
    testers: list.length,
    surveyed: answered.length,
    split,
    seanEllis,
    meetsBenchmark: seanEllis != null && seanEllis >= BENCHMARK,
    onboardingRate: list.length ? list.filter((s) => s.onboardingCompleted).length / list.length : null,
    averages: averages(list),
    compare: {
      very: averages(answered.filter((s) => s.survey!.disappointment === 'very')),
      others: averages(answered.filter((s) => s.survey!.disappointment !== 'very')),
    },
    answers,
  }
}

const CSV_COLUMNS = [
  'testerId', 'appVersion', 'startDate', 'generatedOn', 'daysSinceStart', 'daysOpened', 'daysOpenedUnprompted', 'daysOpenedFromReminder',
  'daysWithGoalDone', 'goalsSet', 'goalsDone', 'completionRate', 'journalEntries', 'coachQuestions', 'longestStreak', 'currentStreak',
  'onboardingCompleted', 'disappointment', 'whoBenefits', 'mainBenefit', 'alternative', 'improve', 'surveyRetakes',
] as const

const cell = (v: unknown) => {
  let t = v == null ? '' : String(v)
  // Spreadsheet formula injection: a typed answer starting with = + - @ is shown as text.
  if (/^[=+\-@\t\r]/.test(t)) t = "'" + t
  // Semicolons too: some spreadsheet locales split CSV on ";".
  return /[",;\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
}

export function toCsv(input: TestSummary[]): string {
  const rows = dedupe(input).map((s) => {
    const flat: Record<string, unknown> = {
      ...s,
      disappointment: s.survey?.disappointment ?? '',
      whoBenefits: s.survey?.whoBenefits ?? '',
      mainBenefit: s.survey?.mainBenefit ?? '',
      alternative: s.survey?.alternative ?? '',
      improve: s.survey?.improve ?? '',
      surveyRetakes: s.survey?.retakes ?? '',
    }
    return CSV_COLUMNS.map((c) => cell(flat[c])).join(',')
  })
  return [CSV_COLUMNS.join(','), ...rows].join('\r\n') + '\r\n'
}

/** Ten made-up testers so the dashboard can be shown before real summaries arrive. Clearly labelled as sample data in the UI. */
export function sampleSummaries(): TestSummary[] {
  const feel = ['very', 'very', 'very', 'very', 'somewhat', 'somewhat', 'somewhat', 'not', 'not', 'somewhat'] as const
  const text = {
    whoBenefits: ['Class 12 students with boards coming up', 'Anyone who wants a routine but hates big to-do lists', 'People who start strong and lose steam', '', 'JEE aspirants', 'Students living in a hostel', '', '', 'Maybe younger kids', 'People who like journaling'],
    mainBenefit: ['I actually study a little every day now', 'Three steps feels doable', 'The sunrise makes me want to finish', 'Planning at night means mornings are easy', 'Seeing my streak', '', 'The journal is private, I like that', '', '', 'Small steps'],
    alternative: ['Notes app', 'Nothing really', 'A notebook', 'Google Keep', '', 'Forest', '', 'Nothing', 'Notes app', ''],
    improve: ['Let me add a fourth step on weekends', 'Widgets for the home screen', 'Reminders sometimes came late', 'Dark mode on the welcome screen', '', 'More coach ideas for sport goals', 'Faster planning flow', 'I forgot to open it', 'Too many screens', 'Sync between phone and laptop'],
  }
  return feel.map((f, i) => {
    const days = 6 // day 7 of the test
    const opened = [7, 7, 6, 7, 5, 4, 6, 2, 3, 5][i]!
    const set = [21, 21, 18, 21, 15, 12, 18, 6, 9, 15][i]!
    const done = [18, 17, 13, 19, 9, 7, 10, 2, 3, 8][i]!
    return {
      format: 'stride-test-summary-v1' as const,
      testerId: `T-SAMPL${'ABCDEFGHJK'[i]}`,
      appVersion: '0.2.0',
      startDate: '2026-12-01',
      generatedOn: '2026-12-08',
      daysSinceStart: days,
      daysOpened: opened,
      daysOpenedUnprompted: Math.max(0, opened - [2, 1, 3, 0, 2, 2, 1, 1, 2, 3][i]!),
      daysOpenedFromReminder: [2, 1, 3, 0, 2, 2, 1, 1, 2, 3][i]!,
      daysWithGoalDone: Math.min(opened, Math.ceil(done / 2.5)),
      goalsSet: set,
      goalsDone: done,
      completionRate: Math.round((done / set) * 100) / 100,
      journalEntries: [6, 5, 3, 7, 2, 1, 4, 0, 1, 3][i]!,
      coachQuestions: [9, 4, 6, 3, 2, 1, 5, 0, 1, 2][i]!,
      longestStreak: [7, 6, 4, 7, 3, 2, 4, 1, 2, 3][i]!,
      currentStreak: [7, 5, 2, 7, 1, 0, 3, 0, 1, 2][i]!,
      onboardingCompleted: i !== 7,
      survey: { disappointment: f, whoBenefits: text.whoBenefits[i]!, mainBenefit: text.mainBenefit[i]!, alternative: text.alternative[i]!, improve: text.improve[i]!, retakes: 0 },
    }
  })
}
