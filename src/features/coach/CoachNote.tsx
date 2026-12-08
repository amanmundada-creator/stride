import { useEffect, useState } from 'react'
import type { CoachPurpose } from '../../ai/coachNote'
import { buildCoachSummary } from './buildCoachSummary'
import { streamCoachNote, type NoteSource } from './coachClient'
import { ruleBasedNote } from '../../ai/coachNote'
import { db } from '../../db/schema'

/** A short note from the coach, streamed from the Claude API through our server, with a rule-based fallback. */
export function CoachNote({ purpose, title = 'A note from your coach' }: { purpose: CoachPurpose; title?: string }) {
  const [text, setText] = useState('')
  const [source, setSource] = useState<NoteSource | null>(null)
  const [state, setState] = useState<'loading' | 'streaming' | 'done' | 'empty'>('loading')

  useEffect(() => {
    const ctl = new AbortController()
    void (async () => {
      const summary = await buildCoachSummary(purpose)
      if (!summary) return setState('empty')
      // AI coach switched off in Settings: the built-in coach writes the note, nothing is sent.
      if ((await db.profile.get('me'))?.aiCoach === false) {
        setText(ruleBasedNote(summary)); setSource('rules'); return setState('done')
      }
      const r = await streamCoachNote(summary, (partial) => { setState('streaming'); setText(partial) }, ctl.signal)
      if (ctl.signal.aborted) return
      setText(r.text)
      setSource(r.source)
      setState('done')
    })()
    return () => ctl.abort()
  }, [purpose])

  if (state === 'empty') return null
  const paragraphs = text.split(/\n{2,}/)
  const basedOn = state === 'done' && /^based on:/i.test(paragraphs.at(-1) ?? '') ? paragraphs.pop() : null

  return (
    <section aria-labelledby={`note-${purpose}`} className="rounded-card bg-surface p-5 ring-1 ring-line">
      <h2 id={`note-${purpose}`} className="font-display text-lg font-semibold">{title}</h2>
      <div className="mt-2 space-y-2 text-base leading-relaxed" aria-live="polite" aria-busy={state !== 'done'}>
        {state === 'loading' ? (
          <div className="space-y-2" aria-label="Your coach is writing">
            <div className="h-3.5 w-11/12 animate-pulse rounded-full bg-surface-2 motion-reduce:animate-none" />
            <div className="h-3.5 w-9/12 animate-pulse rounded-full bg-surface-2 motion-reduce:animate-none" />
          </div>
        ) : (
          paragraphs.map((p, i) => <p key={i}>{p}</p>)
        )}
      </div>
      {basedOn && <p className="mt-3 border-t border-line pt-3 text-sm text-muted">{basedOn}</p>}
      {source && (
        <p className="mt-2 text-xs text-muted">
          {source === 'claude' ? 'Written by Claude from your goals, step counts and streak.' : 'Written by Stride’s built-in coach.'} Never your journal or mood.
        </p>
      )}
    </section>
  )
}
