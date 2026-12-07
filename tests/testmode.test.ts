import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '../src/db/schema'
import { DEMO_PASSPHRASE, seedDemo } from '../src/db/demo'
import { keyStore } from '../src/journal/keyStore'
import { unlockWith } from '../src/journal/crypto'
import { saveEntry } from '../src/journal/repo'
import { setDailyGoals, toggleDailyGoal } from '../src/features/daily/dailyRepo'
import { createBackup, restoreBackup } from '../src/features/backup/backup'
import {
  agreeToTest, declineTest, dismissSurveyPrompt, generateTesterId, getTestStats, recordCoachQuestion, recordOpen,
  saveSurvey, surveyDue, testDay, turnOffTest,
} from '../src/features/testmode/testStats'
import { buildSummary, parseSummary, SUMMARY_KEYS, summaryJson, summaryLines } from '../src/features/testmode/summary'
import { computeResults, extractSummaries, sampleSummaries, toCsv } from '../src/results/stats'
import { addDays, todayKey } from '../src/shared/dates'
import type { TestSummary } from '../src/features/testmode/summary'

const CANARY = {
  journal: 'CANARY-JOURNAL-zq81 my private thoughts',
  goal: 'CANARY-GOAL-pw44 lose weight secretly',
  step: 'CANARY-STEP-mm07 call the counsellor',
  answer: 'Boards students who plan at night',
}

// Fake only Date, so IndexedDB's own timers keep running.
const setDay = (iso: string) => vi.setSystemTime(new Date(`${iso}T10:00:00`))

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  setDay('2026-12-07')
  await seedDemo(1_000)
  await db.testStats.clear()
})
afterEach(() => { keyStore.lock(); vi.useRealTimers() })

async function goalId() { return (await db.yearlyGoals.toArray())[0]!.id }

describe('tester ID', () => {
  it('looks like T- plus 6 unambiguous characters, and differs each time', () => {
    const ids = new Set(Array.from({ length: 50 }, () => generateTesterId()))
    for (const id of ids) expect(id).toMatch(/^T-[2-9A-HJKMNP-Z]{6}$/)
    expect(ids.size).toBeGreaterThan(45)
  })
})

describe('summary privacy: journal, mood, goal and step text can never appear', () => {
  it('leaves out every canary after the real app paths ran with them', async () => {
    await agreeToTest(true)
    const today = todayKey()
    const gid = await goalId()
    await db.yearlyGoals.update(gid, { title: CANARY.goal })
    await setDailyGoals(today, [
      { title: CANARY.step, yearlyGoalId: gid },
      { title: `${CANARY.step} 2`, yearlyGoalId: gid },
      { title: `${CANARY.step} 3`, yearlyGoalId: gid },
    ])
    const steps = await db.dailyGoals.where('date').equals(today).toArray()
    await toggleDailyGoal(steps[0]!.id)
    const key = await unlockWith(DEMO_PASSPHRASE, (await db.profile.get('me'))!.cryptoMeta)
    await saveEntry(today, { body: CANARY.journal, prompts: { wentWell: CANARY.journal, drained: CANARY.journal } }, undefined, key!)
    await db.moods.put({ id: 'm-canary', date: addDays(today, -400), level: 1 as never, at: Date.now() })
    await saveSurvey({ disappointment: 'very', whoBenefits: CANARY.answer, mainBenefit: '', alternative: '', improve: '' })

    const summary = buildSummary(await getTestStats())!
    const out = summaryJson(summary)
    const stored = JSON.stringify(await db.testStats.toArray())
    for (const text of [out, stored, JSON.stringify(summaryLines(summary))]) {
      expect(text).not.toContain('CANARY')
      expect(text).not.toMatch(/mood|journal text|level/i)
    }
    // Only the allow-listed fields, all numbers/booleans/dates/ID, plus the tester's own answers.
    expect(Object.keys(summary).sort()).toEqual([...SUMMARY_KEYS].sort())
    expect(summary.survey?.whoBenefits).toBe(CANARY.answer)
    expect(summary.goalsDone).toBe(1)
    expect(summary.journalEntries).toBe(1)
    for (const [k, v] of Object.entries(summary)) {
      if (k === 'survey') continue
      expect(['number', 'boolean', 'string']).toContain(typeof v)
      if (typeof v === 'string') expect(v.length).toBeLessThan(40) // format, ID, version, dates only
    }
  })

  it('parseSummary drops anything extra a pasted file tries to add', async () => {
    await agreeToTest(true)
    const s = buildSummary(await getTestStats())!
    const tampered = { ...s, journal: CANARY.journal, mood: 2, survey: { ...s, disappointment: 'not', note: CANARY.journal } }
    const parsed = parseSummary(JSON.parse(JSON.stringify(tampered)))!
    expect(JSON.stringify(parsed)).not.toContain('CANARY')
    expect(parsed).not.toHaveProperty('mood')
  })

  it('there is no summary at all without consent', async () => {
    expect(buildSummary(await getTestStats())).toBeNull()
    await declineTest()
    expect(buildSummary(await getTestStats())).toBeNull()
  })
})

describe('counters', () => {
  it('counts nothing before "I agree"', async () => {
    const gid = await goalId()
    await recordOpen(false)
    await recordCoachQuestion()
    await setDailyGoals(addDays(todayKey(), 1), [{ title: 'a', yearlyGoalId: gid }, { title: 'b', yearlyGoalId: gid }, { title: 'c', yearlyGoalId: gid }])
    const s = await getTestStats()
    expect(s.status).toBe('undecided')
    expect(s.openDates).toEqual([])
    expect(s.coachQuestions).toBe(0)
    expect(s.plannedDates).toEqual([])
  })

  it('opens: once a day, reminder taps counted separately', async () => {
    await agreeToTest(true)
    await recordOpen(false); await recordOpen(false)
    setDay('2026-12-08'); await recordOpen(true)
    setDay('2026-12-09'); await recordOpen(false)
    const sum = buildSummary(await getTestStats())!
    expect(sum.daysOpened).toBe(3)
    expect(sum.daysOpenedFromReminder).toBe(1)
    expect(sum.daysOpenedUnprompted).toBe(2)
  })

  it('steps: editing a day doesn’t double count; unticking takes a completion back', async () => {
    await agreeToTest(true)
    const gid = await goalId()
    const day = addDays(todayKey(), 1)
    const plan = (t: string) => setDailyGoals(day, [{ title: t, yearlyGoalId: gid }, { title: 'b', yearlyGoalId: gid }, { title: 'c', yearlyGoalId: gid }])
    await plan('a')
    await plan('a edited')
    const [s1, s2] = await db.dailyGoals.where('date').equals(day).sortBy('order')
    await toggleDailyGoal(s1!.id); await toggleDailyGoal(s2!.id); await toggleDailyGoal(s2!.id)
    setDay('2026-12-08')
    const sum = buildSummary(await getTestStats())!
    expect(sum.goalsSet).toBe(3)
    expect(sum.goalsDone).toBe(1)
    expect(sum.completionRate).toBe(0.33)
    expect(sum.daysWithGoalDone).toBe(1)
  })

  it('journal: repeat saves on one day count once; coach interactions add up', async () => {
    await agreeToTest(true)
    const key = await unlockWith(DEMO_PASSPHRASE, (await db.profile.get('me'))!.cryptoMeta)
    const id = await saveEntry(todayKey(), { body: 'one' }, undefined, key!)
    await saveEntry(todayKey(), { body: 'two' }, id, key!)
    setDay('2026-12-08')
    await saveEntry(todayKey(), { body: 'three' }, undefined, key!)
    await recordCoachQuestion(); await recordCoachQuestion()
    const sum = buildSummary(await getTestStats())!
    expect(sum.journalEntries).toBe(2)
    expect(sum.coachQuestions).toBe(2)
  })

  it('longest streak comes from days with a step done', async () => {
    await agreeToTest(true)
    const gid = await goalId()
    for (const d of ['2026-12-07', '2026-12-08', '2026-12-09']) {
      setDay(d)
      await setDailyGoals(d, [{ title: 'a', yearlyGoalId: gid }, { title: 'b', yearlyGoalId: gid }, { title: 'c', yearlyGoalId: gid }])
      await toggleDailyGoal((await db.dailyGoals.where('date').equals(d).first())!.id)
    }
    const sum = buildSummary(await getTestStats())!
    expect(sum.longestStreak).toBe(3)
    expect(sum.currentStreak).toBe(3)
  })

  it('turning test mode off stops counting and deletes the numbers', async () => {
    await agreeToTest(true)
    await recordCoachQuestion()
    await turnOffTest()
    await recordCoachQuestion()
    const s = await getTestStats()
    expect(s.status).toBe('off')
    expect(s.testerId).toBeUndefined()
    expect(s.coachQuestions).toBe(0)
  })
})

describe('day 7 survey timing', () => {
  it('is due from day 7, not before', async () => {
    await agreeToTest(true) // day 1 = 2026-12-07
    for (const [d, due] of [['2026-12-07', false], ['2026-12-12', false], ['2026-12-13', true], ['2026-12-20', true]] as const) {
      setDay(d)
      const s = await getTestStats()
      expect([testDay(s), surveyDue(s)]).toEqual([testDay(s), due])
    }
    setDay('2026-12-13')
    expect(testDay(await getTestStats())).toBe(7)
  })

  it('shows only once: "Not now" or answering hides it for good', async () => {
    await agreeToTest(true)
    setDay('2026-12-13')
    await dismissSurveyPrompt()
    expect(surveyDue(await getTestStats())).toBe(false)
    setDay('2026-12-20')
    expect(surveyDue(await getTestStats())).toBe(false)

    await db.testStats.update('me', { surveyPromptDismissed: false })
    await saveSurvey({ disappointment: 'somewhat', whoBenefits: '', mainBenefit: '', alternative: '', improve: '' })
    expect(surveyDue(await getTestStats())).toBe(false)
  })

  it('a retake replaces the answers and is counted', async () => {
    await agreeToTest(true)
    await saveSurvey({ disappointment: 'not', whoBenefits: 'x', mainBenefit: '', alternative: '', improve: '' })
    await saveSurvey({ disappointment: 'very', whoBenefits: '  lots   of   space  ', mainBenefit: 'y'.repeat(900), alternative: '', improve: '' })
    const s = await getTestStats()
    expect(s.survey?.disappointment).toBe('very')
    expect(s.survey?.whoBenefits).toBe('lots of space')
    expect(s.survey?.mainBenefit.length).toBe(500)
    expect(s.surveyRetakes).toBe(1)
  })
})

describe('backup and restore', () => {
  it('round-trips test mode with everything else', async () => {
    const joined = await agreeToTest(true)
    await recordCoachQuestion()
    const file = await createBackup(DEMO_PASSPHRASE, 1_000)
    expect(file).not.toContain(joined.testerId!) // encrypted
    await Promise.all(db.tables.map((t) => t.clear()))
    await restoreBackup(file, DEMO_PASSPHRASE)
    const s = await getTestStats()
    expect(s.testerId).toBe(joined.testerId)
    expect(s.coachQuestions).toBe(1)
    expect(await db.journalEntries.count()).toBeGreaterThan(0)
  })
})

describe('dashboard maths', () => {
  const make = (i: number, feel: 'very' | 'somewhat' | 'not' | null): TestSummary => ({
    ...sampleSummaries()[0]!,
    testerId: `T-TEST${String.fromCharCode(65 + Math.floor(i / 26))}${String.fromCharCode(65 + (i % 26))}`,
    survey: feel ? { disappointment: feel, whoBenefits: '', mainBenefit: '', alternative: '', improve: '', retakes: 0 } : null,
  })

  it('4 of 10 very disappointed is 40% and meets the benchmark', () => {
    const list = [...Array(4)].map((_, i) => make(i, 'very')).concat([...Array(6)].map((_, i) => make(10 + i, i < 3 ? 'somewhat' : 'not')))
    const r = computeResults(list)
    expect(r.seanEllis).toBe(0.4)
    expect(r.meetsBenchmark).toBe(true)
    expect(r.split).toEqual({ very: 4, somewhat: 3, not: 3 })
  })

  it('3 of 10 is below the benchmark; testers without answers are left out of the %', () => {
    const list = [...Array(3)].map((_, i) => make(i, 'very')).concat([...Array(7)].map((_, i) => make(10 + i, 'not')), [make(30, null)])
    const r = computeResults(list)
    expect(r.testers).toBe(11)
    expect(r.surveyed).toBe(10)
    expect(r.seanEllis).toBe(0.3)
    expect(r.meetsBenchmark).toBe(false)
  })

  it('an empty dataset does not crash', () => {
    const r = computeResults([])
    expect(r).toMatchObject({ testers: 0, surveyed: 0, seanEllis: null, meetsBenchmark: false, averages: null, onboardingRate: null })
    expect(toCsv([]).split('\r\n')[0]).toContain('testerId')
    expect(extractSummaries('')).toEqual({ summaries: [], rejected: 0 })
  })

  it('reads pasted text with several summaries, skips junk, and counts a tester once', () => {
    const a = make(1, 'very'), b = make(2, 'not')
    const newer = { ...a, generatedOn: '2026-12-20', survey: { ...a.survey!, disappointment: 'somewhat' as const } }
    const text = `Here's mine:\n${JSON.stringify(a)}\nand ${JSON.stringify(b)} {"not":"a summary"} ${JSON.stringify(newer)}`
    const { summaries, rejected } = extractSummaries(text)
    expect(summaries.length).toBe(3)
    expect(rejected).toBe(1)
    const r = computeResults(summaries)
    expect(r.testers).toBe(2)
    expect(r.split).toEqual({ very: 0, somewhat: 1, not: 1 })
  })

  it('CSV escapes quotes and neutralises spreadsheet formulas', () => {
    const s = make(1, 'very')
    s.survey!.improve = '=HYPERLINK("x")'
    s.survey!.mainBenefit = 'plans, "small" steps'
    const csv = toCsv([s])
    expect(csv).toContain(`"'=HYPERLINK(""x"")"`)
    expect(csv).toContain('"plans, ""small"" steps"')
    s.survey!.alternative = 'x;=1+1'
    expect(toCsv([s])).toContain('"x;=1+1"')
  })
})
