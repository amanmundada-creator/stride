// Proves the journal can never reach the AI layer.
//  1. Import graph: nothing reachable from src/ai imports src/journal or src/db.
//  2. Canary: real encrypted journal entries containing a unique string are in
//     the database. Building coach input and running every coach method, mock
//     and LLM adapter, never produces that string anywhere.
//  3. Mood: scores reach the coach only when the user switched sharing on.
//  4. Types: CoachInput has no place to put journal data (checked by tsc).
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { db } from '../src/db/schema'
import { seedDemo } from '../src/db/demo'
import { keyStore } from '../src/journal/keyStore'
import { saveEntry } from '../src/journal/repo'
import { buildCoachInput } from '../src/features/coach/buildCoachInput'
import { MockCoach } from '../src/ai/mockCoach'
import { LlmCoach } from '../src/ai/llmCoach'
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

describe('no journal text can reach the coach', () => {
  const CANARY = 'CANARY-JOURNAL-9f3c2a'
  const CANARY_PROMPT = 'CANARY-PROMPT-71bd04'

  beforeEach(async () => {
    await seedDemo(1_000) // 60 days of data, journal unlocked
    await saveEntry(todayKey(), { body: `Today ${CANARY} happened`, prompts: { wentWell: CANARY_PROMPT, drained: CANARY } })
    await saveEntry(addDays(todayKey(), -1), { body: CANARY })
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

  it('nothing sent to the LLM endpoint contains journal content', async () => {
    const bodies: string[] = []
    const spy = (async (_url: unknown, init?: RequestInit) => {
      bodies.push(String(init?.body))
      return new Response('[]', { status: 200 })
    }) as typeof fetch
    const input = await buildCoachInput()
    const llm = new LlmCoach({ endpoint: 'https://proxy.example/coach', fetchImpl: spy })
    await llm.weekly(input, todayKey())
    await llm.daily(input, addDays(todayKey(), 1))
    await llm.plan(input, input.goals[0]!.id, todayKey())
    expect(bodies).toHaveLength(3)
    for (const b of bodies) {
      expect(b).not.toContain(CANARY)
      expect(b).not.toContain(CANARY_PROMPT)
      expect(b).not.toContain('ciphertext')
      expect(JSON.parse(b).input.moods).toBeUndefined()
    }
  })

  it('extra fields smuggled onto coach input are stripped before it can leave', () => {
    const goalWithLeak = { id: 'g', category: 'study', title: 't', weeklySteps: 3, startDate: '2026-01-01', createdAt: 0,
      answers: { currentLevel: 'some', hoursPerWeek: 3, pastAttempts: 'never', note: CANARY }, journal: CANARY }
    const dirty = { goals: [goalWithLeak], milestones: [], completions: [], journal: [CANARY] } as unknown as CoachInput
    expect(leaks(minimizeInput(dirty))).toBe(false)
  })
})

describe('mood sharing', () => {
  beforeEach(async () => { await seedDemo(1_000) })
  afterEach(() => keyStore.lock())

  it('mood scores are left out by default', async () => {
    expect((await db.profile.get('me'))!.aiMayReadMood).toBe(false)
    expect((await buildCoachInput()).moods).toBeUndefined()
  })

  it('mood scores (only the score and date) are included once the user allows it', async () => {
    await db.profile.update('me', { aiMayReadMood: true })
    const input = await buildCoachInput()
    expect(input.moods!.length).toBeGreaterThan(30)
    expect(Object.keys(input.moods![0]!).sort()).toEqual(['at', 'date', 'id', 'level'])
  })
})

// Type-level check, enforced by `npm run typecheck` (tsconfig includes tests/).
export const typeCheck: CoachInput = {
  goals: [], milestones: [], completions: [],
  // @ts-expect-error CoachInput has no field for journal data.
  journal: [],
}
