// The coach chat: a student asks, Claude answers. Shared by the browser and the server,
// so it may import only from src/ai and src/shared.
//
// What reaches Claude: the student's own typed messages and replies so far, plus the
// same CoachSummary the coach note uses (goal titles and categories, step counts, streak).
// Never the journal, weekly reflections or mood.
import { validateSummary, type CoachSummary } from './coachNote'
import { isSafeCoachText } from './guardrails'

export interface ChatTurn { role: 'user' | 'assistant'; text: string }
export interface ChatRequest { summary: CoachSummary; turns: ChatTurn[] }

export const MAX_CHAT_TURNS = 12
export const MAX_USER_CHARS = 600
export const MAX_ASSISTANT_CHARS = 1500
export const MAX_CHAT_BYTES = 24 * 1024

const stripControl = (t: string) => Array.from(t, (ch) => (ch.charCodeAt(0) < 32 && ch !== '\n' ? ' ' : ch)).join('')

/** Rebuilds a chat request from untrusted input. Null if anything is off. */
export function validateChatRequest(input: unknown): ChatRequest | null {
  if (!input || typeof input !== 'object') return null
  const o = input as Record<string, unknown>
  const summary = validateSummary(o.summary)
  if (!summary || summary.purpose !== 'chat' || !Array.isArray(o.turns)) return null
  const raw = o.turns.slice(-MAX_CHAT_TURNS)
  const turns: ChatTurn[] = []
  for (const t of raw as unknown[]) {
    if (!t || typeof t !== 'object') return null
    const r = t as Record<string, unknown>
    if (r.role !== 'user' && r.role !== 'assistant') return null
    if (typeof r.text !== 'string') return null
    const text = stripControl(r.text).trim().slice(0, r.role === 'user' ? MAX_USER_CHARS : MAX_ASSISTANT_CHARS)
    if (!text) return null
    turns.push({ role: r.role, text })
  }
  // The API needs the conversation to start with the student and end with their question.
  while (turns.length && turns[0]!.role !== 'user') turns.shift()
  if (!turns.length || turns.at(-1)!.role !== 'user') return null
  return { summary, turns }
}

export const COACH_CHAT_PROMPT = `You are Stride's coach, chatting with a 16 to 18 year old student in India about their goals, daily steps, study, habits and motivation.

You can see a JSON summary of their yearly goals (titles and categories), how many daily steps they planned and finished in the last 14 days, and their streak. You cannot see their journal or their mood, so never claim to know how they feel; ask instead.

How to answer:
- Warm, practical and short: usually 2 to 5 sentences, never more than about 120 words. Plain text, no markdown, no emoji.
- Be specific to their goals and numbers when it helps. Suggest one small, concrete next step.
- Never shame or guilt. Missed steps mean the plan is too big, not that the student is.
- Never suggest raising a goal by more than about 10% at a time.
- Stay on goals, study, habits, routines and motivation. For anything else, say briefly that you are their goals coach and steer back.
- Never ask for or repeat names, phone numbers, emails, addresses or other personal details.

Safety rules you must always follow:
- Never give calorie targets, fasting, skipping meals, weight-loss targets, diet pills or extreme exercise. For fitness, sleep, food or health questions, give general habit advice and say a doctor or qualified trainer can help with anything health-related.
- If the student seems very low, overwhelmed, or mentions self-harm, respond with care, say this matters more than goals, and point them to Tele-MANAS, free and confidential on 14416 (112 if they are in danger) and to a trusted adult.
- You are not a doctor or a therapist and never diagnose.`

/** The summary goes in the system prompt, after the fixed rules, so the rules stay a stable prefix. */
export const chatContext = (s: CoachSummary) =>
  `Student summary (JSON):\n${JSON.stringify({ goals: s.goals, last14: s.last14, streak: s.streak })}`

/** A finished reply must pass the same safety check as coach notes. Null means "use the fallback". */
export function finalizeChatReply(raw: string): string | null {
  const text = raw.replace(/\r/g, '').trim()
  if (!text || !isSafeCoachText(text)) return null
  return text.slice(0, MAX_ASSISTANT_CHARS)
}

export const CHAT_OFFLINE_REPLY =
  'I can’t reach the AI coach right now, so I can’t answer properly. Your plan, weekly review and tomorrow’s ideas still work offline. Try me again in a bit.'
