import { describe, expect, it } from 'vitest'
import { COACH_SYSTEM_PROMPT, buildCoachUserMessage, finalizeCoachNote, isStruggling, ruleBasedNote, validateSummary, type CoachSummary } from './coachNote'

const week = (p: number, d: number) => ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => ({ day, planned: p, done: d }))
const base = (o: Partial<CoachSummary> = {}): CoachSummary => ({
  purpose: 'weekly_review',
  goals: [
    { title: 'Score 90% in boards', category: 'study', weeklySteps: 5, planned14: 10, done14: 8 },
    { title: 'Run 5K', category: 'fitness', weeklySteps: 4, planned14: 6, done14: 3 },
  ],
  last14: { planned: 21, done: 14, prevPlanned: 21, prevDone: 15, byWeekday: week(3, 2) },
  streak: { current: 9, longest: 24, restDayUsedThisWeek: false },
  ...o,
})

describe('validateSummary', () => {
  it('accepts a good summary and drops unknown fields', () => {
    const dirty = { ...base(), journal: 'secret', mood: 2, goals: [{ ...base().goals[0], note: 'x' }] } as unknown
    const v = validateSummary(dirty)!
    expect(JSON.stringify(v)).not.toMatch(/secret|journal|mood|note/)
    expect(v.goals[0]).toEqual(base().goals[0])
  })
  it.each([
    ['no goals', { ...base(), goals: [] }],
    ['bad purpose', { ...base(), purpose: 'gossip' }],
    ['done > planned', { ...base(), last14: { ...base().last14, done: 99 } }],
    ['bad category', { ...base(), goals: [{ ...base().goals[0], category: 'weightloss' }] }],
    ['six weekdays', { ...base(), last14: { ...base().last14, byWeekday: week(1, 1).slice(1) } }],
    ['negative', { ...base(), streak: { current: -1, longest: 1, restDayUsedThisWeek: false } }],
  ])('rejects %s', (_n, bad) => {
    expect(validateSummary(bad)).toBeNull()
  })
  it('trims long titles and strips control characters', () => {
    const v = validateSummary({ ...base(), goals: [{ ...base().goals[0], title: 'a\u0007b'.padEnd(200, 'c') }] })!
    expect(v.goals[0]!.title.length).toBe(80)
    expect(v.goals[0]!.title).not.toContain('\u0007')
  })
})

describe('coach prompt', () => {
  it('states the rules and sends only the summary', () => {
    expect(COACH_SYSTEM_PROMPT).toMatch(/Based on:/)
    expect(COACH_SYSTEM_PROMPT).toMatch(/14416/)
    expect(COACH_SYSTEM_PROMPT).toMatch(/calorie/i)
    expect(COACH_SYSTEM_PROMPT).toMatch(/doctor or qualified trainer/)
    expect(COACH_SYSTEM_PROMPT).toMatch(/never see their journal or mood/)
    const msg = buildCoachUserMessage(base())
    expect(msg).toContain('weekly_review')
    expect(msg).not.toMatch(/purpose/)
  })
})

describe('finalizeCoachNote', () => {
  it('always ends with exactly one Based on line', () => {
    const r = finalizeCoachNote('Nice work on study.\nBased on: 14 of 21 steps.', base())
    expect(r.ok).toBe(true)
    expect(r.text.split('\n').filter((l) => /^based on:/i.test(l))).toHaveLength(1)
    expect(r.text.trim().split('\n').at(-1)).toMatch(/^Based on:/)
  })
  it('adds a Based on line when the model forgot it', () => {
    expect(finalizeCoachNote('Keep going.', base()).text).toMatch(/Based on: your 2 goals, 14 of 21 steps/)
  })
  it('points health goals to a doctor or trainer', () => {
    expect(finalizeCoachNote('Keep going.', base()).text).toMatch(/doctor or qualified trainer/)
  })
  it('mentions Tele-MANAS when completion drops sharply', () => {
    const low = base({ last14: { planned: 21, done: 4, prevPlanned: 21, prevDone: 17, byWeekday: week(3, 0) } })
    expect(isStruggling(low)).toBe(true)
    expect(finalizeCoachNote('Smaller steps help.', low).text).toMatch(/14416/)
    expect(isStruggling(base())).toBe(false)
  })
  it.each(['Try 1200 kcal a day.', 'You could skip breakfast to lose weight faster.', 'A water fast for 2 days resets you.'])('rejects unsafe advice: %s', (t) => {
    expect(finalizeCoachNote(t, base()).ok).toBe(false)
  })
})

describe('ruleBasedNote', () => {
  it('follows the same rules without a model', () => {
    const low = base({ last14: { planned: 21, done: 4, prevPlanned: 21, prevDone: 17, byWeekday: week(3, 0) } })
    for (const s of [base(), low, base({ purpose: 'plan_tomorrow' })]) {
      const t = ruleBasedNote(s)
      expect(t.trim().split('\n').at(-1)).toMatch(/^Based on:/)
      expect(t).not.toMatch(/mood|journal|fail|lazy/i)
    }
    expect(ruleBasedNote(low)).toMatch(/14416/)
  })
})
