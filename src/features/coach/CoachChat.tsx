import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { db } from '../../db/schema'
import { useProfile } from '../../db/hooks'
import { MAX_USER_CHARS } from '../../ai/coachChat'
import { TopBar } from '../../ui/TopBar'
import { Button } from '../../ui/Button'
import { cx } from '../../ui/cx'
import { IconArrow } from '../../ui/icons'
import { SunMark } from '../../ui/SunMark'
import { recordCoachQuestion } from '../testmode/testStats'
import { askCoach, clearChat, loadChat, saveChat, type ChatMessage } from './chatClient'

const STARTERS = [
  'How do I keep going on days I feel lazy?',
  'Which of my goals needs the most attention?',
  'Help me plan a lighter week before exams',
  'What’s a good small step for my study goal?',
]

/** "Ask your coach": a chat with Claude about goals, using only goals and step counts (never journal or mood). */
export function CoachChat() {
  const profile = useProfile()
  const [messages, setMessages] = useState<ChatMessage[]>(loadChat)
  const [draft, setDraft] = useState('')
  const [streaming, setStreaming] = useState<string | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const abort = useRef<AbortController | null>(null)
  useEffect(() => () => abort.current?.abort(), [])
  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }) }, [messages.length, streaming])

  if (profile === undefined) return null
  if (profile?.aiCoach === false) {
    return (
      <div>
        <TopBar title="Your coach" />
        <p className="mt-4 text-muted">The AI coach is switched off. Your plan, weekly review and tomorrow&rsquo;s ideas still come from the built-in coach.</p>
        <Button className="mt-6" onClick={() => db.profile.update('me', { aiCoach: true })}>Switch the AI coach on</Button>
      </div>
    )
  }

  const send = async (text: string) => {
    const t = text.trim().slice(0, MAX_USER_CHARS)
    if (!t || streaming !== null) return
    const history = [...messages, { role: 'user' as const, text: t, at: Date.now() }]
    setMessages(history)
    saveChat(history)
    setDraft('')
    setStreaming('')
    void recordCoachQuestion()
    abort.current = new AbortController()
    const reply = await askCoach(history, (partial) => setStreaming(partial), abort.current.signal)
    if (abort.current.signal.aborted) return
    const next = [...history, { role: 'assistant' as const, text: reply.text, source: reply.source, at: Date.now() }]
    setMessages(next)
    saveChat(next)
    setStreaming(null)
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar
        title="Your coach"
        right={messages.length > 0 && streaming === null && (
          <button type="button" onClick={() => { clearChat(); setMessages([]) }} className="mr-1 inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium text-muted hoverable">Clear</button>
        )}
      />

      <div className="flex-1 pb-4" aria-live="polite">
        {messages.length === 0 && (
          <div className="pt-2">
            <p className="text-lg text-muted">Ask about your goals, your plan, studying, or keeping going on hard days.</p>
            <ul className="mt-5 grid gap-2 md:grid-cols-2">
              {STARTERS.map((s) => (
                <li key={s}>
                  <button type="button" onClick={() => void send(s)} className="flex min-h-14 w-full items-center justify-between gap-3 rounded-control bg-surface px-4 py-3 text-left ring-1 ring-line hoverable">
                    <span>{s}</span>
                    <IconArrow width={18} height={18} className="shrink-0 text-accent-text" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <ol className="space-y-3">
          {messages.map((m, i) => <Bubble key={i} m={m} />)}
          {streaming !== null && <Bubble m={{ role: 'assistant', text: streaming, at: 0 }} pending />}
        </ol>
        <div ref={endRef} />
      </div>

      <form
        className="sticky bottom-0 -mx-5 border-t border-line bg-bg/95 px-5 pt-3 backdrop-blur-md md:-mx-8 md:px-8 lg:-mx-10 lg:px-10"
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
        onSubmit={(e) => { e.preventDefault(); void send(draft) }}
      >
        <div className="flex items-end gap-2">
          <label htmlFor="coach-input" className="sr-only">Message your coach</label>
          <textarea
            id="coach-input"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(draft) } }}
            rows={1}
            maxLength={MAX_USER_CHARS}
            placeholder="Ask your coach"
            enterKeyHint="send"
            className="max-h-36 min-h-12 flex-1 resize-none rounded-control bg-surface px-4 py-3 text-base text-ink ring-1 ring-line placeholder:text-muted/70 focus:ring-2 focus:ring-accent focus:outline-none [field-sizing:content]"
          />
          <Button type="submit" disabled={!draft.trim() || streaming !== null} className="min-h-12 px-4">Send</Button>
        </div>
        <p className="mt-2 text-xs text-muted">
          The coach sees your goals, step counts and what you type here. Never your journal or mood. Don&rsquo;t share names, numbers or other personal details.
        </p>
      </form>
    </div>
  )
}

function Bubble({ m, pending }: { m: ChatMessage; pending?: boolean }) {
  const mine = m.role === 'user'
  return (
    <li className={cx('flex gap-2', mine ? 'justify-end' : 'justify-start')}>
      {!mine && <SunMark className="mt-1 size-6 shrink-0 text-ink" />}
      <div className={cx('max-w-[85%] rounded-card px-4 py-3 text-base leading-relaxed whitespace-pre-wrap md:max-w-[75%]', mine ? 'bg-accent text-accent-ink' : 'bg-surface ring-1 ring-line')}>
        {m.text || (pending && <span className="text-muted">Thinking&hellip;</span>)}
        {m.source === 'crisis' && (
          <Link to="/support" className="mt-3 flex min-h-11 items-center justify-between rounded-control bg-accent-soft px-3 font-medium text-accent-text">
            People you can talk to <IconArrow width={18} height={18} />
          </Link>
        )}
        {m.source === 'offline' && <span className="mt-1 block text-xs text-muted">Not from the AI coach: it&rsquo;s offline.</span>}
      </div>
    </li>
  )
}

/** Small entry card on Today. Hidden when the AI coach is switched off. */
export function AskCoachCard() {
  const profile = useProfile()
  if (!profile || profile.aiCoach === false) return null
  return (
    <Link to="/coach/chat" className="mt-3 flex items-center gap-4 rounded-card bg-surface p-5 ring-1 ring-line hoverable md:mt-3">
      <SunMark className="size-8 shrink-0 text-ink" />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">Ask your coach</span>
        <span className="block text-sm text-muted">Stuck, or not sure what to do next? Ask.</span>
      </span>
      <IconArrow className="shrink-0 text-accent-text" />
    </Link>
  )
}
