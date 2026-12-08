// The coach note: one short, streamed message from the Claude API, used on the
// Sunday review and when planning tomorrow. Shared by the browser and the
// server, so it may import only from src/ai and src/shared.
//
// The coach sees ONLY a CoachSummary: goal titles and categories, 14-day
// completion counts, and the streak. Never journal text, never mood.
import { isSafeCoachText } from './guardrails'

/** 'chat' is the coach chat: same summary, used as background for the student's questions. */
export type CoachPurpose = 'weekly_review' | 'plan_tomorrow' | 'chat'

export interface CoachSummary {
  purpose: CoachPurpose
  goals: { title: string; category: string; weeklySteps: number; planned14: number; done14: number }[]
  last14: {
    planned: number
    done: number
    /** Previous 14 days, to spot a drop. */
    prevPlanned: number
    prevDone: number
    /** Monday first. */
    byWeekday: { day: string; planned: number; done: number }[]
  }
  streak: { current: number; longest: number; restDayUsedThisWeek: boolean }
}

export const MAX_SUMMARY_BYTES = 8 * 1024
const CATEGORIES = new Set(['fitness', 'study', 'sleep', 'diet', 'skill', 'custom'])
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const HEALTH = new Set(['fitness', 'sleep', 'diet'])

const int = (v: unknown, max = 10_000) => (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max ? v : null)
// Control characters become spaces (built from char codes to keep the regex readable).
const stripControl = (t: string) => Array.from(t, (ch) => (ch.charCodeAt(0) < 32 ? ' ' : ch)).join('')
const str = (v: unknown, max: number) => (typeof v === 'string' ? stripControl(v).trim().slice(0, max) : null)

/**
 * Rebuilds a CoachSummary from untrusted input, field by field. Anything not on
 * the allow-list is dropped. Returns null if the shape is wrong.
 */
export function validateSummary(input: unknown): CoachSummary | null {
  if (!input || typeof input !== 'object') return null
  const o = input as Record<string, unknown>
  const purpose = o.purpose === 'weekly_review' || o.purpose === 'plan_tomorrow' || o.purpose === 'chat' ? o.purpose : null
  if (!purpose || !Array.isArray(o.goals) || o.goals.length < 1 || o.goals.length > 12) return null
  const goals: CoachSummary['goals'] = []
  for (const g of o.goals as unknown[]) {
    if (!g || typeof g !== 'object') return null
    const r = g as Record<string, unknown>
    const title = str(r.title, 80)
    const category = typeof r.category === 'string' && CATEGORIES.has(r.category) ? r.category : null
    const weeklySteps = int(r.weeklySteps, 21)
    const planned14 = int(r.planned14, 100)
    const done14 = int(r.done14, 100)
    if (!title || !category || weeklySteps == null || planned14 == null || done14 == null || done14 > planned14) return null
    goals.push({ title, category, weeklySteps, planned14, done14 })
  }
  const l = o.last14 as Record<string, unknown> | undefined
  const s = o.streak as Record<string, unknown> | undefined
  if (!l || !s || !Array.isArray(l.byWeekday) || l.byWeekday.length !== 7) return null
  const byWeekday: CoachSummary['last14']['byWeekday'] = []
  for (let i = 0; i < 7; i++) {
    const d = l.byWeekday[i] as Record<string, unknown> | undefined
    const planned = int(d?.planned, 100)
    const done = int(d?.done, 100)
    if (planned == null || done == null || done > planned) return null
    byWeekday.push({ day: DAYS[i]!, planned, done })
  }
  const nums = [int(l.planned, 500), int(l.done, 500), int(l.prevPlanned, 500), int(l.prevDone, 500), int(s.current, 5000), int(s.longest, 5000)]
  if (nums.some((n) => n == null)) return null
  const [planned, done, prevPlanned, prevDone, current, longest] = nums as number[]
  if (done! > planned! || prevDone! > prevPlanned!) return null
  return {
    purpose,
    goals,
    last14: { planned: planned!, done: done!, prevPlanned: prevPlanned!, prevDone: prevDone!, byWeekday },
    streak: { current: current!, longest: longest!, restDayUsedThisWeek: s.restDayUsedThisWeek === true },
  }
}

const rate = (done: number, planned: number) => (planned ? done / planned : 0)

/** "Seems low", inferred only from completion data (mood is never sent). */
export function isStruggling(s: CoachSummary): boolean {
  const now = rate(s.last14.done, s.last14.planned)
  const before = rate(s.last14.prevDone, s.last14.prevPlanned)
  if (s.last14.planned < 6) return false
  return now < 0.3 || (s.last14.prevPlanned >= 6 && before - now >= 0.35)
}

export const SUPPORT_LINE = 'If things feel heavy right now, talking helps: Tele-MANAS is free and confidential, any time, on 14416.'

export function basedOnLine(s: CoachSummary): string {
  return `Based on: your ${s.goals.length} goals, ${s.last14.done} of ${s.last14.planned} steps done in the last 14 days, and a ${s.streak.current}-day streak.`
}

export const COACH_SYSTEM_PROMPT = `You are Stride's coach: warm, practical and brief, writing to a 16 to 18 year old student in India.

You only know what is in the JSON summary: goal titles and categories, how many daily steps were planned and done in the last 14 days (overall, per goal, per weekday, and the 14 days before that), and their streak. You never see their journal or mood, so never claim to know how they feel.

Write 3 to 5 short sentences in plain text. No headings, lists, markdown or emoji.
- weekly_review: one thing that went well, one pattern worth changing (for example a weekday that rarely works), and one small concrete adjustment for next week.
- plan_tomorrow: one encouraging, specific suggestion for tomorrow's three steps, tied to a goal that needs attention.

Rules you must always follow:
- Never shame, blame or use guilt. Missed steps mean the plan is too big, not that the student is.
- Never suggest more than about a 10% increase at a time.
- Never give calorie targets, fasting, skipping meals, weight-loss targets or diet pills. For fitness, sleep or food goals, say a doctor or qualified trainer can help with anything health-related.
- If completion has dropped sharply or is very low, gently mention that Tele-MANAS (14416) is free and confidential to talk to, without being alarming.
- End with one final line that starts exactly with "Based on:" and names the numbers you used.`

export function buildCoachUserMessage(s: CoachSummary): string {
  return `Task: ${s.purpose}\n\nSummary (JSON):\n${JSON.stringify({ goals: s.goals, last14: s.last14, streak: s.streak })}`
}

/**
 * Enforces the coach's rules on a finished reply:
 * - an unsafe reply (calorie targets, fasting and so on) is rejected so the caller uses the rule-based note;
 * - health goals get a doctor/trainer pointer if the model left it out;
 * - a struggling student gets the Tele-MANAS line if the model left it out;
 * - the reply always ends with exactly one "Based on:" line.
 */
export function finalizeCoachNote(raw: string, s: CoachSummary): { ok: boolean; text: string } {
  const lines = raw.replace(/\r/g, '').split('\n')
  const body = lines.filter((l) => !/^\s*based on:/i.test(l)).join('\n').trim()
  const modelBasedOn = lines.find((l) => /^\s*based on:/i.test(l))?.trim()
  if (!body || !isSafeCoachText(body)) {
    return { ok: false, text: '' }
  }
  const extra: string[] = []
  if (s.goals.some((g) => HEALTH.has(g.category)) && !/\b(doctor|trainer|dietitian|physio)/i.test(body)) {
    extra.push('For anything health-related, a doctor or qualified trainer can help.')
  }
  if (isStruggling(s) && !body.includes('14416')) extra.push(SUPPORT_LINE)
  const based = modelBasedOn && /\d/.test(modelBasedOn) ? modelBasedOn : basedOnLine(s)
  return { ok: true, text: [body, ...extra, based].join('\n\n') }
}

/** The fallback when the server, the key or the model is unavailable. Same rules, no model. */
export function ruleBasedNote(s: CoachSummary): string {
  const r = rate(s.last14.done, s.last14.planned)
  const goals = [...s.goals].map((g) => ({ ...g, r: rate(g.done14, g.planned14), gap: g.weeklySteps * 2 - g.planned14 }))
  const best = goals.filter((g) => g.planned14 > 0).sort((a, b) => b.r - a.r)[0]
  const needs = goals.sort((a, b) => b.gap - a.gap || a.r - b.r)[0]
  const days = s.last14.byWeekday.filter((d) => d.planned >= 2)
  const worstDay = days.sort((a, b) => rate(a.done, a.planned) - rate(b.done, b.planned))[0]
  const parts: string[] = []
  if (s.purpose === 'weekly_review') {
    parts.push(s.last14.planned
      ? `You finished ${s.last14.done} of ${s.last14.planned} steps in the last two weeks${best && best.r >= 0.6 ? `, and "${best.title}" is going especially well` : ''}.`
      : 'A fresh week is a good time to start small.')
    if (worstDay && rate(worstDay.done, worstDay.planned) < 0.4) parts.push(`${worstDay.day} is your hardest day, so plan lighter steps for it next week.`)
    if (needs && needs.gap > 0) parts.push(`"${needs.title}" could use one more small step next week.`)
    else if (r >= 0.8) parts.push('You could raise one goal by about 10% next week, or keep things as they are.')
  } else {
    parts.push(needs ? `For tomorrow, give "${needs.title}" one small step, small enough for a tired day.` : 'Pick three small steps for tomorrow, each tied to a goal.')
    if (s.streak.current > 0) parts.push(`You're on a ${s.streak.current}-day streak; one step keeps it going.`)
  }
  return finalizeCoachNote(parts.join(' '), s).text
}
