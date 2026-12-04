// Streams the coach note from our own server (POST /api/coach), which holds the
// Claude API key. Any failure (offline, no key, rate limit, refusal, a reply
// that breaks the safety rules) falls back to the rule-based note.
import { ruleBasedNote, type CoachSummary } from '../../ai/coachNote'

export type NoteSource = 'claude' | 'rules'
export interface CoachNoteResult { text: string; source: NoteSource }

const cacheKey = (s: CoachSummary) => {
  const json = JSON.stringify(s)
  let h = 0
  for (let i = 0; i < json.length; i++) h = (h * 31 + json.charCodeAt(i)) | 0
  return `stride.coachNote.${s.purpose}.${h}`
}

export async function streamCoachNote(summary: CoachSummary, onText: (partial: string) => void, signal?: AbortSignal): Promise<CoachNoteResult> {
  const cached = localStorage.getItem(cacheKey(summary))
  if (cached) return { text: cached, source: 'claude' }
  const fallback = (): CoachNoteResult => ({ text: ruleBasedNote(summary), source: 'rules' })
  try {
    const res = await fetch('/api/coach', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(summary), signal })
    if (!res.ok || !res.body) return fallback()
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
        const e = JSON.parse(line) as { t: string; text?: string; code?: string }
        if (e.t === 'delta' && e.text) {
          shown += e.text
          // Hide the model's own "Based on:" line while streaming; the finished note adds it back.
          onText(shown.replace(/\n?\s*based on:[\s\S]*$/i, ''))
        } else if (e.t === 'done' && e.text) {
          localStorage.setItem(cacheKey(summary), e.text)
          return { text: e.text, source: 'claude' }
        } else if (e.t === 'error') {
          return fallback()
        }
      }
    }
    return fallback()
  } catch {
    if (signal?.aborted) return { text: '', source: 'rules' }
    return fallback()
  }
}
