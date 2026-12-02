import { describe, expect, it } from 'vitest'
import { checkGoalSafety, isSafeCoachText } from './guardrails'

describe('extreme-goal guardrail', () => {
  it.each([
    'Eat 800 calories a day',
    'Only 1200 kcal daily',
    'Stop eating after lunch',
    'Water fast for 3 days',
    'Fast for 48 hours every week',
    'Do OMAD',
    'One meal a day',
    'Skip breakfast and dinner',
    'Skipping meals to lose weight',
    'Lose 10 kg in 4 weeks',
    'Lose 5kg in 2 weeks',
    'Lose weight fast',
    'Take diet pills',
    'Use laxatives',
    'Juice cleanse',
    'Try steroids for size',
  ])('blocks "%s"', (t) => {
    const r = checkGoalSafety(t)
    expect(r.level).toBe('block')
    expect(r.message).toMatch(/doctor|dietitian/i)
  })

  it.each([
    'Lose weight',
    'Lose 4 kg in 6 months',
    'Get thinner',
    'Count calories',
    'Go low carb',
    'Try intermittent fasting',
    'Weight loss',
    'Start a diet',
  ])('softens "%s" towards habits', (t) => {
    const r = checkGoalSafety(t)
    expect(r.level).toBe('soften')
    expect(r.alternative).toBeTruthy()
    expect(r.message).toMatch(/habits/i)
  })

  it.each([
    'Run 5K without stopping',
    'Run fast enough for a 30 min 5K',
    'Eat breakfast every day',
    'Fruit with breakfast',
    'No sugar after 8 pm',
    'In bed by 11 pm',
    'Score 90% in boards',
    'Play 5 songs on guitar',
    'Drink 8 glasses of water',
    'Cook dinner with family once a week',
  ])('allows "%s"', (t) => {
    expect(checkGoalSafety(t).level).toBe('ok')
  })

  it('messages are kind and never shaming', () => {
    for (const t of ['Eat 500 calories', 'Lose weight']) {
      expect(checkGoalSafety(t).message).not.toMatch(/fat|lazy|wrong|bad person|shame|ugly/i)
    }
  })

  it('never lets a calorie target through in coach text', () => {
    expect(isSafeCoachText('Try 1500 kcal today')).toBe(false)
    expect(isSafeCoachText('Count your calories')).toBe(false)
    expect(isSafeCoachText('20 min easy run')).toBe(true)
  })
})
