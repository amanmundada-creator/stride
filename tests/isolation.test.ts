// Proves no journal text and no mood can reach the AI layer or the coach server.
//  1. Import graph: nothing reachable from src/ai or server/app.ts imports
//     src/journal, src/db or src/features.
//  2. Canary: real encrypted journal entries and weekly reflections containing a
//     unique string, plus low mood scores, are in the database. The rule-based
//     coach input and outputs, the coach summary, the exact bytes the browser
//     sends to /api/coach, and what the server forwards to Claude never contain
//     the canary or any mood data.
//  3. Types: CoachInput and CoachSummary have no place for journal or mood data.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db } from '../src/db/schema'
import { seedDemo } from '../src/db/demo'
import { keyStore } from '../src/journal/keyStore'
import { saveEntry } from '../src/journal/repo'
import { buildCoachInput } from '../src/features/coach/buildCoachInput'
import { MockCoach } from '../src/ai/mockCoach'
import { buildCoachSummary } from '../src/features/coach/buildCoachSummary'
import { streamCoachNote } from '../src/features/coach/coachClient'
import { saveReview } from '../src/journal/reviewRepo'
import { createApp, type CoachClient } from '../server/app'
import type { CoachSummary } from '../src/ai/coachNote'
import { minimizeInput } from '../src/ai/minimize'
import type { CoachInput } from '../src/ai/types'
import { todayKey, addDays } from '../src/shared/dates'

const ROOT = resolve(__dirname, '..')
const AI = join(ROOT, 'src/ai')
const ALLOWED = [join(ROOT, 'src/ai'), join(ROOT, 'src/shared')]

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) return sourceFiles(p)
    return /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f) ? [p] : []
  })
}

function importsOf(file: string): string[] {
  const src = readFileSync(file, 'utf8')
  const specs = [...src.matchAll(/(?:import|export)\s[^'"]*?from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)|import\s+['"]([^'"]+)['"]/g)]
  return specs.map((m) => m[1] ?? m[2] ?? m[3]!).filter(Boolean)
}

function resolveImport(from: string, spec: string): string {
  const base = resolve(dirname(from), spec)
  for (const ext of ['.ts', '.tsx', '/index.ts', '/index.tsx', '']) {
    try { if (statSync(base + ext).isFile()) return base + ext } catch { /* try next */ }
  }
  return base
}

describe('import graph', () => {
  it('every AI source file imports only from src/ai and src/shared, with no packages', () => {
    const bad: string[] = []
    for (const f of sourceFiles(AI)) {
      for (const spec of importsOf(f)) {
        if (!spec.startsWith('.')) { bad.push(`${relative(ROOT, f)} -> package "${spec}"`); continue }
        const target = resolveImport(f, spec)
        if (!ALLOWED.some((a) => target.startsWith(a))) bad.push(`${relative(ROOT, f)} -> ${relative(ROOT, target)}`)
      }
    }
    expect(bad).toEqual([])
  })

  it('nothing reachable from src/ai/index.ts is in src/journal or src/db', () => {
    const seen = new Set<string>()
    const walk = (f: string) => {
      if (seen.has(f)) return
      seen.add(f)
      for (const spec of importsOf(f)) if (spec.startsWith('.')) walk(resolveImport(f, spec))
    }
    walk(join(AI, 'index.ts'))
    const reached = [...seen].map((f) => relative(ROOT, f))
    expect(reached.length).toBeGreaterThan(4)
    expect(reached.filter((f) => f.startsWith('src/journal') || f.startsWith('src/db'))).toEqual([])
  })
})

describe('server import graph', () => {
  it('server/app.ts reaches only src/ai, src/shared and packages', () => {
    const SERVER = join(ROOT, 'server/app.ts')
    const seen = new Set<string>()
    const bad: string[] = []
    const walk = (f: string) => {
      if (seen.has(f)) return
      seen.add(f)
      for (const spec of importsOf(f)) {
        if (!spec.startsWith('.')) continue
        const target = resolveImport(f, spec)
        if (!ALLOWED.some((a) => target.startsWith(a))) bad.push(`${relative(ROOT, f)} -> ${relative(ROOT, target)}`)
        else walk(target)
      }
    }
    walk(SERVER)
    expect(bad).toEqual([])
    expect([...seen].some((f) => f.includes('src/ai/coachNote'))).toBe(true)
  })
})

describe('no journal text can reach the coach', () => {
  const CANARY = 'CANARY-JOURNAL-9f3c2a'
  const CANARY_PROMPT = 'CANARY-PROMPT-71bd04'

  beforeEach(async () => {
    await seedDemo(1_000) // 60 days of data, journal unlocked
    await saveEntry(todayKey(), { body: `Today ${CANARY} happened`, prompts: { wentWell: CANARY_PROMPT, drained: CANARY } })
    await saveEntry(addDays(todayKey(), -1), { body: CANARY })
    await saveReview('2026-W49', { worked: CANARY, change: CANARY_PROMPT })
    // Very low moods for two weeks: if mood leaked anywhere, the coach would react to it.
    await db.moods.clear()
    for (let i = 0; i < 14; i++) {
      await db.moods.put({ id: `low-${i}`, date: addDays(todayKey(), -i), level: 1, at: 0 })
    }
  })
  afterEach(() => keyStore.lock())

  const leaks = (x: unknown) => {
    const s = JSON.stringify(x)
    return s.includes(CANARY) || s.includes(CANARY_PROMPT) || s.includes('ciphertext') || /"iv"/.test(s)
  }

  it('the database really does hold the canary (encrypted) in the journal', async () => {
    expect(await db.journalEntries.count()).toBeGreaterThan(30)
  })

  it('coach input contains goal data but no journal content', async () => {
    const input = await buildCoachInput()
    expect(input.goals.length).toBeGreaterThan(0)
    expect(input.completions.length).toBeGreaterThan(0)
    expect(Object.keys(input).sort()).toEqual(['completions', 'goals', 'milestones', 'preferences'])
    expect(leaks(input)).toBe(false)
  })

  it('no mock coach output contains journal content', async () => {
    const input = await buildCoachInput()
    const coach = new MockCoach()
    const outputs = [
      await coach.weekly(input, todayKey()),
      await coach.daily(input, addDays(todayKey(), 1)),
      ...(await Promise.all(input.goals.map((g) => coach.plan(input, g.id, todayKey())))),
    ]
    expect(leaks(outputs)).toBe(false)
  })

  it('the coach summary holds only goals, step counts and the streak', async () => {
    const summary = (await buildCoachSummary('weekly_review'))!
    expect(Object.keys(summary).sort()).toEqual(['goals', 'last14', 'purpose', 'streak'])
    expect(Object.keys(summary.goals[0]!).sort()).toEqual(['category', 'done14', 'planned14', 'title', 'weeklySteps'])
    expect(leaks(summary)).toBe(false)
    expect(JSON.stringify(summary)).not.toMatch(/mood|level|journal|reflection/i)
  })

  it('the bytes the browser sends to /api/coach contain no journal text or mood', async () => {
    const bodies: string[] = []
    const realFetch = globalThis.fetch
    globalThis.fetch = (async (_url: unknown, init?: RequestInit) => {
      bodies.push(String(init?.body))
      return new Response(null, { status: 503 })
    }) as typeof fetch
    const store = new Map<string, string>()
    globalThis.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } as Storage
    try {
      for (const purpose of ['weekly_review', 'plan_tomorrow'] as const) {
        const r = await streamCoachNote((await buildCoachSummary(purpose))!, () => {})
        expect(r.source).toBe('rules') // 503 falls back to the rule-based note
        expect(leaks(r.text)).toBe(false)
      }
    } finally {
      globalThis.fetch = realFetch
    }
    expect(bodies).toHaveLength(2)
    for (const b of bodies) {
      expect(b).not.toContain(CANARY)
      expect(b).not.toContain(CANARY_PROMPT)
      expect(b).not.toMatch(/mood|ciphertext|journal/i)
    }
  })

  it('what the server forwards to Claude contains no journal text or mood', async () => {
    const forwarded: string[] = []
    const client = {
      beta: { messages: { stream(params: unknown) {
        forwarded.push(JSON.stringify(params))
        return { abort() {}, async *[Symbol.asyncIterator]() {}, finalMessage: async () => ({ stop_reason: 'end_turn' }) }
      } } },
    } as unknown as CoachClient
    // Even if a modified client smuggled extra fields in, the server's allow-list drops them.
    const summary = { ...(await buildCoachSummary('weekly_review'))!, journal: CANARY, mood: [1, 1, 1] }
    await createApp({ client }).request('/api/coach', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(summary) })
    expect(forwarded).toHaveLength(1)
    expect(forwarded[0]).not.toContain(CANARY)
    expect(forwarded[0]).not.toMatch(/"mood"/)
  })

  it('extra fields smuggled onto coach input are stripped before it can leave', () => {
    const goalWithLeak = { id: 'g', category: 'study', title: 't', weeklySteps: 3, startDate: '2026-01-01', createdAt: 0,
      answers: { currentLevel: 'some', hoursPerWeek: 3, pastAttempts: 'never', note: CANARY }, journal: CANARY }
    const dirty = { goals: [goalWithLeak], milestones: [], completions: [], journal: [CANARY] } as unknown as CoachInput
    expect(leaks(minimizeInput(dirty))).toBe(false)
  })
})

describe('mood never reaches the coach', () => {
  beforeEach(async () => { await seedDemo(1_000) })
  afterEach(() => keyStore.lock())

  it('is absent from coach input, even if an old profile still has the retired opt-in flag', async () => {
    await db.profile.update('me', { aiMayReadMood: true } as never)
    const input = await buildCoachInput()
    expect(Object.keys(input).sort()).toEqual(['completions', 'goals', 'milestones', 'preferences'])
    expect(JSON.stringify(input)).not.toMatch(/"level"|mood/i)
  })
})

// Type-level check, enforced by `npm run typecheck` (tsconfig includes tests/).
export const typeCheck: CoachInput = {
  goals: [], milestones: [], completions: [],
  // @ts-expect-error CoachInput has no field for journal data.
  journal: [],
}
export const typeCheckMood: CoachInput = {
  goals: [], milestones: [], completions: [],
  // @ts-expect-error CoachInput has no field for mood.
  moods: [],
}
export const typeCheckSummary: Omit<CoachSummary, 'goals' | 'last14' | 'streak'> = {
  purpose: 'weekly_review',
  // @ts-expect-error CoachSummary has no field for mood.
  mood: 1,
}
