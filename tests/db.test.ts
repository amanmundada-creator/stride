import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db } from '../src/db/schema'
import { seedDemo, DEMO_DAYS, DEMO_PASSPHRASE } from '../src/db/demo'
import { setDailyGoals, toggleDailyGoal } from '../src/features/daily/dailyRepo'
import { createGoal } from '../src/features/goals/goalsRepo'
import { streakFromGoals } from '../src/features/streaks/useStreak'
import { decryptRecord } from '../src/journal/repo'
import { unlockWith } from '../src/journal/crypto'
import { keyStore } from '../src/journal/keyStore'
import { addDays, todayKey } from '../src/shared/dates'

beforeEach(async () => { await Promise.all(db.tables.map((t) => t.clear())) })
afterEach(() => keyStore.lock())

describe('daily goals', () => {
  it('requires exactly three goals, each linked to a yearly goal', async () => {
    const g = await createGoal('study', 'Boards', { currentLevel: 'some', hoursPerWeek: 8, pastAttempts: 'never' })
    const d = todayKey()
    await expect(setDailyGoals(d, [{ title: 'a', yearlyGoalId: g.id }])).rejects.toThrow()
    await expect(setDailyGoals(d, [{ title: 'a', yearlyGoalId: g.id }, { title: 'b', yearlyGoalId: g.id }, { title: ' ', yearlyGoalId: g.id }])).rejects.toThrow()
    await setDailyGoals(d, ['a', 'b', 'c'].map((title) => ({ title, yearlyGoalId: g.id })))
    expect(await db.dailyGoals.where('date').equals(d).count()).toBe(3)
  })

  it('editing a day keeps completion on unchanged goals', async () => {
    const g = await createGoal('skill', 'Guitar', { currentLevel: 'beginner', hoursPerWeek: 3, pastAttempts: 'never' })
    const d = todayKey()
    await setDailyGoals(d, ['a', 'b', 'c'].map((title) => ({ title, yearlyGoalId: g.id })))
    const [first] = await db.dailyGoals.where('date').equals(d).sortBy('order')
    expect(await toggleDailyGoal(first!.id)).toBe(true)
    await setDailyGoals(d, ['a', 'b', 'changed'].map((title) => ({ title, yearlyGoalId: g.id })))
    const rows = await db.dailyGoals.where('date').equals(d).sortBy('order')
    expect(rows[0]!.completedAt).toBeDefined()
    expect(rows[2]!.title).toBe('changed')
    expect(rows).toHaveLength(3)
  })

  it('creating a goal stores 12 milestones', async () => {
    const g = await createGoal('fitness', 'Run', { currentLevel: 'beginner', hoursPerWeek: 3, pastAttempts: 'never' })
    expect(await db.milestones.where('goalId').equals(g.id).count()).toBe(12)
  })
})

describe('demo seed', () => {
  it('creates 60 days of goals, moods, and encrypted journal entries', async () => {
    await seedDemo(1_000)
    const goals = await db.dailyGoals.toArray()
    const dates = new Set(goals.map((g) => g.date))
    expect(dates.size).toBe(DEMO_DAYS)
    expect(dates.has(todayKey())).toBe(true)
    expect(dates.has(addDays(todayKey(), 1))).toBe(false)
    expect(await db.yearlyGoals.count()).toBeGreaterThanOrEqual(3)
    expect(await db.moods.count()).toBeGreaterThan(40)

    const journal = await db.journalEntries.toArray()
    expect(journal.length).toBeGreaterThan(30)
    // Stored records contain no readable text.
    for (const r of journal) expect(Object.keys(r).sort()).toEqual(['ciphertext', 'createdAt', 'date', 'id', 'iv', 'updatedAt'])
    expect(new TextDecoder().decode(journal[0]!.ciphertext)).not.toMatch(/the|and|today/i)

    // The demo passphrase unlocks them.
    const profile = (await db.profile.get('me'))!
    const key = await unlockWith(DEMO_PASSPHRASE, profile.cryptoMeta)
    expect(key).not.toBeNull()
    expect((await decryptRecord(journal[0]!, key!)).body.length).toBeGreaterThan(10)
  })

  it('has a realistic streak history with a freeze and a reset', async () => {
    await seedDemo(1_000)
    const s = streakFromGoals(await db.dailyGoals.toArray())
    expect(s.totalKept).toBeGreaterThan(40)
    expect(s.frozenDays.length).toBeGreaterThan(0)
    expect(s.lastReset).not.toBeNull()
  })

  it('is repeatable', async () => {
    await seedDemo(1_000)
    const a = (await db.dailyGoals.toArray()).map((g) => [g.title, !!g.completedAt])
    await seedDemo(1_000)
    const b = (await db.dailyGoals.toArray()).map((g) => [g.title, !!g.completedAt])
    expect(a).toEqual(b)
  })
})

describe('mood', () => {
  it('keeps one mood per day, separate from the journal', async () => {
    const { setMood } = await import('../src/features/mood/moodRepo')
    await setMood(todayKey(), 2)
    await setMood(todayKey(), 4)
    const all = await db.moods.toArray()
    expect(all).toHaveLength(1)
    expect(all[0]!.level).toBe(4)
    expect(await db.journalEntries.count()).toBe(0)
  })

  it('journal entries with prompts round-trip through the repo', async () => {
    const { createCryptoMeta } = await import('../src/journal/crypto')
    const { saveEntry, loadEntry } = await import('../src/journal/repo')
    const { key } = await createCryptoMeta('pw-123456', 1000)
    keyStore.set(key)
    const id = await saveEntry(todayKey(), { body: 'hello', prompts: { wentWell: 'run', drained: 'exams' } })
    const id2 = await saveEntry(todayKey(), { body: 'hello, edited' }, id)
    expect(id2).toBe(id)
    expect(await loadEntry(id)).toMatchObject({ body: 'hello, edited' })
    expect(await db.journalEntries.count()).toBe(1)
  })
})
