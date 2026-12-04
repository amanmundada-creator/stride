// Stride's only server route: POST /api/coach streams a short coach note from
// the Claude API. The API key lives only in this process's environment.
//
// The request body is a CoachSummary (goals, 14-day completion stats, streak).
// It is size-capped, rebuilt field by field from an allow-list, and rate-limited.
// The response is newline-delimited JSON events:
//   {"t":"delta","text":"..."}           text as it streams
//   {"t":"done","text":"<final note>"}   the finished note after the safety rules
//   {"t":"error","code":"..."}           the client shows the rule-based note instead
import Anthropic from '@anthropic-ai/sdk'
import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { secureHeaders } from 'hono/secure-headers'
import { stream } from 'hono/streaming'
import type { Context } from 'hono'
import { getConnInfo } from '@hono/node-server/conninfo'
import { COACH_SYSTEM_PROMPT, MAX_SUMMARY_BYTES, buildCoachUserMessage, finalizeCoachNote, validateSummary } from '../src/ai/coachNote'

export const COACH_MODEL = 'claude-opus-5-5'

/** The slice of the SDK the route uses, so tests can pass a fake. */
export type CoachClient = Pick<Anthropic, 'beta'>

export interface CoachAppOptions {
  /** Defaults to a client built from ANTHROPIC_API_KEY. null means no key: the route answers 503. */
  client?: CoachClient | null
  /** Requests per IP per window. */
  limit?: { max: number; windowMs: number }
  /**
   * Trust X-Forwarded-For for rate limiting. Only enable behind a proxy you
   * control (env TRUST_PROXY=1); otherwise callers could fake the header.
   */
  trustProxy?: boolean
  now?: () => number
}

/** Fixed-window, in-memory limiter. Enough for one small server; use a shared store if you scale out. */
export function createLimiter(max: number, windowMs: number, now: () => number) {
  const hits = new Map<string, { count: number; resetAt: number }>()
  return (key: string): { ok: boolean; retryAfter: number } => {
    const t = now()
    const h = hits.get(key)
    if (!h || h.resetAt <= t) {
      hits.set(key, { count: 1, resetAt: t + windowMs })
      if (hits.size > 10_000) for (const [k, v] of hits) if (v.resetAt <= t) hits.delete(k)
      return { ok: true, retryAfter: 0 }
    }
    h.count++
    return h.count <= max ? { ok: true, retryAfter: 0 } : { ok: false, retryAfter: Math.ceil((h.resetAt - t) / 1000) }
  }
}

export function createApp(opts: CoachAppOptions = {}) {
  const key = process.env.ANTHROPIC_API_KEY
  const client = opts.client !== undefined ? opts.client : key ? new Anthropic({ apiKey: key }) : null
  const now = opts.now ?? Date.now
  const { max, windowMs } = opts.limit ?? { max: 8, windowMs: 60_000 }
  const limited = createLimiter(max, windowMs, now)
  const trustProxy = opts.trustProxy ?? process.env.TRUST_PROXY === '1'
  const clientKey = (c: Context): string => {
    if (trustProxy) {
      const fwd = c.req.header('x-forwarded-for')?.split(',')[0]?.trim()
      if (fwd) return fwd
    }
    try {
      return getConnInfo(c).remote.address ?? 'unknown'
    } catch {
      return 'unknown' // e.g. in-process test requests with no socket
    }
  }

  const app = new Hono()
  app.use('/api/*', secureHeaders())
  app.use('/api/*', async (c, next) => {
    c.header('Cache-Control', 'no-store')
    await next()
  })

  app.post(
    '/api/coach',
    bodyLimit({ maxSize: MAX_SUMMARY_BYTES, onError: (c) => c.json({ error: 'too_large' }, 413) }),
    async (c) => {
      const rl = limited(clientKey(c))
      if (!rl.ok) {
        c.header('Retry-After', String(rl.retryAfter))
        return c.json({ error: 'rate_limited' }, 429)
      }
      if (!(c.req.header('content-type') ?? '').includes('application/json')) return c.json({ error: 'bad_request' }, 415)
      let raw: unknown
      try {
        raw = await c.req.json()
      } catch {
        return c.json({ error: 'bad_request' }, 400)
      }
      const summary = validateSummary(raw)
      if (!summary) return c.json({ error: 'bad_request' }, 400)
      if (!client) return c.json({ error: 'coach_unavailable' }, 503)

      c.header('Content-Type', 'application/x-ndjson; charset=utf-8')
      return stream(c, async (out) => {
        const send = (e: object) => out.write(JSON.stringify(e) + '\n')
        let text = ''
        try {
          const s = client.beta.messages.stream({
            model: COACH_MODEL,
            // A short note on purpose: 3 to 5 sentences plus the "Based on:" line.
            max_tokens: 2000,
            output_config: { effort: 'low' },
            // If the model declines, the API retries on a fallback model on the same stream.
            betas: ['server-side-fallback-2026-07-01'],
            fallbacks: 'default',
            system: COACH_SYSTEM_PROMPT,
            messages: [{ role: 'user', content: buildCoachUserMessage(summary) }],
          })
          out.onAbort(() => s.abort())
          for await (const event of s) {
            if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
              text += event.delta.text
              await send({ t: 'delta', text: event.delta.text })
            }
          }
          const final = await s.finalMessage()
          if (final.stop_reason === 'refusal') return void (await send({ t: 'error', code: 'refused' }))
          const done = finalizeCoachNote(text, summary)
          await send(done.ok ? { t: 'done', text: done.text } : { t: 'error', code: 'unsafe' })
        } catch (err) {
          const code = err instanceof Anthropic.RateLimitError ? 'upstream_busy' : err instanceof Anthropic.APIError ? 'upstream_error' : 'stream_failed'
          // Never log the request body; it contains goal titles.
          console.error(`[coach] ${code}${err instanceof Anthropic.APIError ? ` ${err.status}` : ''}`)
          await send({ t: 'error', code })
        }
      })
    },
  )

  app.get('/api/health', (c) => c.json({ ok: true, coach: client ? 'claude' : 'rules-only' }))
  return app
}
