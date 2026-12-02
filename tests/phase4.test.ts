import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db } from '../src/db/schema'
import { seedDemo, DEMO_PASSPHRASE } from '../src/db/demo'
import { keyStore } from '../src/journal/keyStore'
import { createBackup, restoreBackup } from '../src/features/backup/backup'
import { loadReview, saveReview } from '../src/journal/reviewRepo'
import { buildCoachInput } from '../src/features/coach/buildCoachInput'
import { MockCoach } from '../src/ai/mockCoach'
import { HABITS, metTarget, mockHealthSync } from '../src/features/habits/habits'
import { getRoutine, toggleItem } from '../src/features/routines/routines'
import { addDays, fromKey, todayKey } from '../src/shared/dates'

beforeEach(async () => { await seedDemo(1_000) })
afterEach(() => keyStore.lock())

describe('encrypted backup', () => {
  it('round-trips the whole database with the journal passphrase', async () => {
    const before = { goals: await db.yearlyGoals.count(), journal: await db.journalEntries.count(), habits: await db.habitLogs.count() }
    const file = await createBackup(DEMO_PASSPHRASE, 1_000)
    expect(file).not.toContain('Aarav') // nothing readable in the file
    expect(file).not.toContain('Run 5K')
    await Promise.all(db.tables.map((t) => t.clear()))
    await restoreBackup(file, DEMO_PASSPHRASE)
    expect({ goals: await db.yearlyGoals.count(), journal: await db.journalEntries.count(), habits: await db.habitLogs.count() }).toEqual(before)
    // Journal entries restored as real binary and still decrypt.
    const { unlockWith } = await import('../src/journal/crypto')
    const { decryptRecord } = await import('../src/journal/repo')
    const key = await unlockWith(DEMO_PASSPHRASE, (await db.profile.get('me'))!.cryptoMeta)
    const rec = (await db.journalEntries.toArray())[0]!
    expect((await decryptRecord(rec, key!)).body.length).toBeGreaterThan(5)
  })

  it('refuses a wrong passphrase, both ways', async () => {
    await expect(createBackup('nope-nope', 1_000)).rejects.toThrow('wrong-passphrase')
    const file = await createBackup(DEMO_PASSPHRASE, 1_000)
    await expect(restoreBackup(file, 'nope-nope')).rejects.toThrow('wrong-passphrase')
    await expect(restoreBackup('{"hello":1}', DEMO_PASSPHRASE)).rejects.toThrow('not-a-backup')
  })
})

describe('weekly review', () => {
  it('stores reflections encrypted', async () => {
    await saveReview('2026-W49', { worked: 'CANARY-REVIEW mornings', change: 'less scrolling' })
    const rec = (await db.weeklyReviews.get('2026-W49'))!
    expect(new TextDecoder().decode(rec.ciphertext)).not.toContain('CANARY')
    expect(await loadReview('2026-W49')).toEqual({ worked: 'CANARY-REVIEW mornings', change: 'less scrolling' })
    // and never reaches the coach
    expect(JSON.stringify(await buildCoachInput())).not.toContain('CANARY-REVIEW')
  })

  it('drafts three steps for each day of next week, respecting avoided days', async () => {
    const today = todayKey()
    const nextMonday = addDays(today, 7 - ((fromKey(today).getDay() + 6) % 7))
    const input = await buildCoachInput()
    input.preferences = { avoidDays: [{ goalId: 'demo-boards', weekday: 5 }], focusGoalIds: [], lighter: false }
    const draft = await new MockCoach().weekDraft(input, nextMonday)
    expect(draft).toHaveLength(7)
    expect(draft[0]!.date).toBe(nextMonday)
    for (const d of draft) {
      expect(d.items).toHaveLength(3)
      for (const it of d.items) expect(it.why).toBeTruthy()
    }
    expect(draft[5]!.items.some((i) => i.yearlyGoalId === 'demo-boards')).toBe(false) // Saturday
    const counts = new Map<string, number>()
    draft.flatMap((d) => d.items).forEach((i) => counts.set(i.yearlyGoalId, (counts.get(i.yearlyGoalId) ?? 0) + 1))
    expect(counts.size).toBeGreaterThanOrEqual(3) // spread across goals
  })
})

describe('habits and routines', () => {
  it('screen time counts as met when under target', () => {
    const screen = HABITS.find((h) => h.id === 'screen')!
    expect(metTarget(screen, 2)).toBe(true)
    expect(metTarget(screen, 5)).toBe(false)
    expect(metTarget(HABITS.find((h) => h.id === 'water')!, 8)).toBe(true)
  })

  it('mock health sync only fills steps and sleep, marked as simulated', async () => {
    await db.habitLogs.clear()
    await mockHealthSync(todayKey(), 42)
    const logs = await db.habitLogs.toArray()
    expect(new Set(logs.map((l) => l.habit))).toEqual(new Set(['steps', 'sleep']))
    expect(logs.every((l) => l.source === 'health_mock')).toBe(true)
  })

  it('a routine run completes when every item is ticked', async () => {
    await db.routineRuns.clear()
    const r = await getRoutine('morning')
    const ids = r.items.map((i) => i.id)
    for (const id of ids.slice(0, -1)) await toggleItem('morning', todayKey(), id, ids)
    expect((await db.routineRuns.get(`morning:${todayKey()}`))!.completedAt).toBeUndefined()
    await toggleItem('morning', todayKey(), ids.at(-1)!, ids)
    expect((await db.routineRuns.get(`morning:${todayKey()}`))!.completedAt).toBeDefined()
  })
})
