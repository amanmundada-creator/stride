import { describe, expect, it } from 'vitest'
import { moderate } from './moderation'
import { buildPartnerShare, isInviteCode, newInviteCode } from './partnerShare'
import type { DailyGoal, YearlyGoal } from '../../shared/types'

describe('room moderation', () => {
  it.each(['I want to kill myself', 'thinking about suicide', 'I just want to end it all', 'sometimes I want to die', 'there is no reason to live',
    'I hurt myself again', 'self-harm', 'everyone would be better off without me', 'marna chahta hoon', 'ab jeena nahi hai', 'aatmahatya'])('flags self-harm: "%s"', (t) => {
    expect(moderate(t).kind).toBe('self_harm')
  })

  it.each(['this is fucking hard', 'what the shit', 'chutiya teacher'])('flags profanity: "%s"', (t) => {
    expect(moderate(t).kind).toBe('profanity')
  })

  it.each(['add me on whatsapp', 'DM me on insta', 'call me 9876543210', 'mail me at a.b@gmail.com'])('flags contact sharing: "%s"', (t) => {
    expect(moderate(t).kind).toBe('contact')
  })

  it.each(['My class test went badly', 'Scunthorpe is a town', 'assignment due', 'I want to dive into chemistry', 'killing it at maths today', 'cut my screen time', 'history from 300 BC', 'I died laughing'])('lets ordinary messages through: "%s"', (t) => {
    expect(moderate(t).kind).toBe('ok')
  })
})

describe('accountability partner sharing', () => {
  const goals: YearlyGoal[] = [{ id: 'g', category: 'study', title: 'Boards', weeklySteps: 4, startDate: '2026-10-01', createdAt: 0, answers: { currentLevel: 'some', hoursPerWeek: 5, pastAttempts: 'never' } }]
  const steps: DailyGoal[] = [
    { id: '1', date: '2026-11-30', yearlyGoalId: 'g', title: 'SECRET step detail', order: 0, source: 'user', completedAt: 1 },
    { id: '2', date: '2026-12-01', yearlyGoalId: 'g', title: 'x', order: 0, source: 'user' },
    { id: '3', date: '2026-11-20', yearlyGoalId: 'g', title: 'old', order: 0, source: 'user', completedAt: 1 },
  ]
  it('shares only goal titles, this week’s counts and the streak', () => {
    const share = buildPartnerShare('Aarav', goals, steps, 9, '2026-12-02')
    expect(share).toEqual({ name: 'Aarav', streak: 9, goals: [{ title: 'Boards', weekDone: 1, weekPlanned: 2 }] })
    expect(JSON.stringify(share)).not.toContain('SECRET')
  })
  it('makes and checks invite codes', () => {
    const c = newInviteCode()
    expect(isInviteCode(c)).toBe(true)
    expect(isInviteCode('STR-0O1I')).toBe(false) // ambiguous characters are never used
  })
})
