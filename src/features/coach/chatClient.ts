// The coach chat client. Sends the student's messages and the coach summary to our own
// server (POST /api/coach/chat), which holds the Claude API key. Nothing from the journal
// or mood is included. The conversation is kept on this device only.
import { CHAT_OFFLINE_REPLY, MAX_CHAT_TURNS, type ChatTurn } from '../../ai/coachChat'
import { CRISIS_REPLY, isCrisis } from '../../ai/crisis'
import { buildCoachSummary } from './buildCoachSummary'

export type ChatSource = 'claude' | 'offline' | 'crisis'
export interface ChatMessage extends ChatTurn { source?: ChatSource; at: number }

const KEY = 'stride.coachChat'
export const loadChat = (): ChatMessage[] => {
  try { return (JSON.parse(localStorage.getItem(KEY) ?? '[]') as ChatMessage[]).slice(-40) } catch { return [] }
}
export const saveChat = (m: ChatMessage[]) => localStorage.setItem(KEY, JSON.stringify(m.slice(-40)))
export const clearChat = () => localStorage.removeItem(KEY)

export async function askCoach(history: ChatMessage[], onText: (partial: string) => void, signal?: AbortSignal): Promise<{ text: string; source: ChatSource }> {
  const last = history.at(-1)
  // A crisis message is answered on the device, straight away, and never sent anywhere.
  if (last && isCrisis(last.text)) return { text: CRISIS_REPLY, source: 'crisis' }
  const offline = { text: CHAT_OFFLINE_REPLY, source: 'offline' as const }
  const summary = await buildCoachSummary('chat')
  if (!summary) return offline
  // Earlier offline or crisis replies weren't written by the coach, so they aren't sent back.
  const turns: ChatTurn[] = history.filter((m) => m.role === 'user' || m.source === 'claude').slice(-MAX_CHAT_TURNS).map(({ role, text }) => ({ role, text }))
  try {
    const res = await fetch('/api/coach/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ summary, turns }), signal })
    if (!res.ok || !res.body) return offline
    const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
    let buf = ''
    let shown = ''
    for (;;) {
      const { value, done } = await reader.read()
      if (done) break
      buf += value
      let nl: number
      while ((nl = buf.indexOf('\n')) >= 0) {
        const line = buf.slice(0, nl)
        buf = buf.slice(nl + 1)
        if (!line.trim()) continue
        const e = JSON.parse(line) as { t: string; text?: string; crisis?: boolean }
        if (e.t === 'delta' && e.text) onText((shown += e.text))
        else if (e.t === 'done' && e.text) return { text: e.text, source: e.crisis ? 'crisis' : 'claude' }
        else if (e.t === 'error') return offline
      }
    }
    return offline
  } catch {
    if (signal?.aborted) return { text: '', source: 'offline' }
    return offline
  }
}
