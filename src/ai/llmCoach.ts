// ─────────────────────────────────────────────────────────────────────────────
//  REAL LLM ADAPTER (swappable).
//
//  Sends the minimised CoachInput to YOUR OWN proxy endpoint, which adds the API
//  key and calls the model. Never put a provider API key in this client app:
//  anything shipped to the browser can be read by anyone.
//
//  The adapter treats the model as untrusted: every response is shape-checked,
//  run through the safety guardrails, and clamped to the same limits as the
//  rule-based coach. On any error or timeout it falls back to the MockCoach.
// ─────────────────────────────────────────────────────────────────────────────
import { isSafeCoachText } from './guardrails'
import { minimizeInput } from './minimize'
import { MockCoach } from './mockCoach'
import { formatMetric, stepOf, unitOf } from './patterns'
import type { AiCoach, CoachInput, DailySuggestion, DayDraft, GoalPlan, Suggestion, SuggestionPayload } from './types'
import { weekKey } from '../shared/dates'

export interface LlmCoachOptions {
  endpoint: string
  fetchImpl?: typeof fetch
  timeoutMs?: number
  fallback?: AiCoach
}

type Task = 'plan' | 'weekly' | 'daily'

export const COACH_INSTRUCTIONS = `You are a kind, practical goal coach for 16 to 18 year olds in India.
You only see goals, which daily steps were completed (with times), and sometimes 1-5 mood scores. You never see journal text.
Rules: never shame. Never suggest more than a 10% increase at a time. Never mention calories, weight targets, fasting or skipping meals.
For health matters, point to a doctor, trainer or dietitian. Every suggestion must include a short "why" that cites the user's own numbers.
Reply with JSON only, matching the schema for the task.`

const isStr = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length < 600

export class LlmCoach implements AiCoach {
  readonly id = 'llm'
  readonly label = 'AI coach'
  private fallback: AiCoach
  private fetchImpl: typeof fetch
  private opts: LlmCoachOptions

  constructor(opts: LlmCoachOptions) {
    this.opts = opts
    this.fallback = opts.fallback ?? new MockCoach()
    this.fetchImpl = opts.fetchImpl ?? ((...a) => fetch(...a))
  }

  /** The exact request body sent to the proxy. Exposed so tests can inspect it. */
  buildRequest(task: Task, input: CoachInput, extra: Record<string, string>) {
    return JSON.stringify({ task, instructions: COACH_INSTRUCTIONS, input: minimizeInput(input), ...extra })
  }

  private async call(task: Task, input: CoachInput, extra: Record<string, string>): Promise<unknown> {
    const ctl = new AbortController()
    const t = setTimeout(() => ctl.abort(), this.opts.timeoutMs ?? 12_000)
    try {
      const res = await this.fetchImpl(this.opts.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: this.buildRequest(task, input, extra),
        signal: ctl.signal,
      })
      if (!res.ok) throw new Error(`Coach endpoint ${res.status}`)
      return await res.json()
    } finally {
      clearTimeout(t)
    }
  }

  async plan(input: CoachInput, goalId: string, today: string): Promise<GoalPlan> {
    const base = await this.fallback.plan(input, goalId, today)
    try {
      const r = (await this.call('plan', input, { goalId, today })) as { tips?: unknown; headline?: unknown }
      const tips = Array.isArray(r.tips) ? r.tips.filter(isStr).filter(isSafeCoachText).slice(0, 4) : []
      // Numbers (steps, minutes, milestones) always come from the rule-based plan; the model only adds wording.
      return { ...base, tips: tips.length ? tips : base.tips }
    } catch {
      return base
    }
  }

  async weekly(input: CoachInput, today: string): Promise<Suggestion[]> {
    try {
      const r = await this.call('weekly', input, { today })
      if (!Array.isArray(r)) throw new Error('bad shape')
      const wk = weekKey(today)
      const out = r.map((x) => this.validateSuggestion(x, input, wk)).filter((x): x is Suggestion => !!x)
      return out.slice(0, 4)
    } catch {
      return this.fallback.weekly(input, today)
    }
  }

  async daily(input: CoachInput, forDate: string): Promise<DailySuggestion[]> {
    try {
      const r = await this.call('daily', input, { forDate })
      if (!Array.isArray(r)) throw new Error('bad shape')
      const ids = new Set(input.goals.map((g) => g.id))
      const out = r
        .filter((x): x is DailySuggestion => !!x && isStr(x.title) && isStr(x.why) && ids.has(x.yearlyGoalId))
        .filter((x) => isSafeCoachText(x.title + ' ' + x.why))
        .map((x) => ({ yearlyGoalId: x.yearlyGoalId, title: x.title.slice(0, 70), why: x.why }))
        .slice(0, 3)
      if (out.length < 3) throw new Error('not enough')
      return out
    } catch {
      return this.fallback.daily(input, forDate)
    }
  }

  /** Week drafts use the rule-based schedule; the model isn't needed to spread steps across days. */
  async weekDraft(input: CoachInput, weekStart: string): Promise<DayDraft[]> {
    return this.fallback.weekDraft(input, weekStart)
  }

  /** Accepts a model suggestion only if it is well-formed, safe, and within the coach's limits. */
  private validateSuggestion(x: unknown, input: CoachInput, wk: string): Suggestion | null {
    const s = x as Partial<Suggestion> & { payload?: SuggestionPayload }
    if (!s || !isStr(s.title) || !isStr(s.why) || !s.payload) return null
    if (!isSafeCoachText(`${s.title} ${s.detail ?? ''} ${s.why}`)) return null
    const p = s.payload
    const goalOk = (id: string) => input.goals.some((g) => g.id === id)
    switch (p.kind) {
      case 'raise':
      case 'ease': {
        if (!goalOk(p.goalId)) return null
        const m = input.milestones.find((mm) => mm.goalId === p.goalId && mm.monthIndex === p.monthIndex)
        if (!m || m.metricValue !== p.from) return null
        const step = stepOf(unitOf(m.metricLabel))
        const maxUp = Math.max(m.metricValue * 1.1, m.metricValue + step)
        if (p.kind === 'raise' && (p.to <= p.from || p.to > maxUp)) return null
        if (p.kind === 'ease' && (p.to >= p.from || p.to < step)) return null
        break
      }
      case 'add_step': if (!goalOk(p.goalId)) return null; break
      case 'avoid_day': if (!goalOk(p.goalId) || p.weekday < 0 || p.weekday > 6) return null; break
      case 'move_reminder': if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(p.time)) return null; break
      case 'lighter_week': if (!input.moods) return null; break // only possible if mood sharing is on
      default: return null
    }
    const goalId = 'goalId' in p ? p.goalId : undefined
    return {
      id: `${wk}:${p.kind}:${goalId ?? ('time' in p ? p.time : '')}`,
      weekKey: wk,
      kind: p.kind,
      goalId,
      title: s.title,
      detail: isStr(s.detail) ? s.detail : p.kind === 'raise' || p.kind === 'ease' ? formatMetric(p.metricLabel, p.to) : '',
      why: s.why,
      evidence: Array.isArray(s.evidence) ? s.evidence.filter(isStr).slice(0, 4) : [],
      payload: p,
    }
  }
}
