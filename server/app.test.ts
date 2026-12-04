import { describe, expect, it } from 'vitest'
import { createApp, COACH_MODEL, type CoachClient } from './app'

const summary = {
  purpose: 'plan_tomorrow',
  goals: [{ title: 'Play 5 songs on guitar', category: 'skill', weeklySteps: 3, planned14: 6, done14: 5 }],
  last14: { planned: 12, done: 9, prevPlanned: 12, prevDone: 8, byWeekday: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => ({ day, planned: 2, done: 1 })) },
  streak: { current: 5, longest: 12, restDayUsedThisWeek: false },
}

/** A fake of client.beta.messages.stream that records the request and replays text. */
function fakeClient(chunks: string[], stop = 'end_turn') {
  const calls: Record<string, unknown>[] = []
  const client = {
    beta: {
      messages: {
        stream(params: Record<string, unknown>) {
          calls.push(params)
          return {
            abort() {},
            async *[Symbol.asyncIterator]() {
              for (const text of chunks) yield { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } }
            },
            finalMessage: async () => ({ stop_reason: stop }),
          }
        },
      },
    },
  } as unknown as CoachClient
  return { client, calls }
}

const post = (app: ReturnType<typeof createApp>, body: unknown, headers: Record<string, string> = {}) =>
  app.request('/api/coach', { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) })

const events = async (res: Response) => (await res.text()).trim().split('\n').map((l) => JSON.parse(l) as { t: string; text?: string; code?: string })

describe('POST /api/coach', () => {
  it('streams deltas, then a finished note that ends with Based on', async () => {
    const { client, calls } = fakeClient(['Give guitar ', 'one short session tomorrow.'])
    const res = await post(createApp({ client }), summary)
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toMatch(/ndjson/)
    expect(res.headers.get('cache-control')).toBe('no-store')
    const ev = await events(res)
    expect(ev.filter((e) => e.t === 'delta').map((e) => e.text).join('')).toBe('Give guitar one short session tomorrow.')
    const done = ev.at(-1)!
    expect(done.t).toBe('done')
    expect(done.text!.split('\n').at(-1)).toMatch(/^Based on:/)
    // The request to Claude: the right model, fallbacks on, and only the summary.
    const call = calls[0]!
    expect(call.model).toBe(COACH_MODEL)
    expect(call.fallbacks).toBe('default')
    expect(call.betas).toEqual(['server-side-fallback-2026-07-01'])
    expect(JSON.stringify(call.messages)).toContain('Play 5 songs on guitar')
  })

  it('turns a refusal into an error so the client uses the rule-based note', async () => {
    const { client } = fakeClient(['Partial'], 'refusal')
    const ev = await events(await post(createApp({ client }), summary))
    expect(ev.at(-1)).toEqual({ t: 'error', code: 'refused' })
  })

  it('rejects an unsafe finished reply', async () => {
    const { client } = fakeClient(['Eat 1200 kcal a day.'])
    const ev = await events(await post(createApp({ client }), summary))
    expect(ev.at(-1)).toEqual({ t: 'error', code: 'unsafe' })
  })

  it('answers 503 when there is no API key, so the app falls back', async () => {
    const res = await post(createApp({ client: null }), summary)
    expect(res.status).toBe(503)
  })

  it('caps the body size', async () => {
    const big = { ...summary, padding: 'x'.repeat(9000) }
    expect((await post(createApp({ client: null }), big)).status).toBe(413)
  })

  it('rejects malformed or unexpected input', async () => {
    const app = createApp({ client: null })
    expect((await post(app, '{not json')).status).toBe(400)
    expect((await post(app, { ...summary, goals: [] })).status).toBe(400)
    expect((await app.request('/api/coach', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: 'hi' })).status).toBe(415)
  })

  it('rate-limits each caller', async () => {
    const { client } = fakeClient(['ok'])
    let t = 0
    const app = createApp({ client, limit: { max: 2, windowMs: 60_000 }, now: () => t, trustProxy: true })
    expect((await post(app, summary, { 'x-forwarded-for': '1.1.1.1' })).status).toBe(200)
    expect((await post(app, summary, { 'x-forwarded-for': '1.1.1.1' })).status).toBe(200)
    const third = await post(app, summary, { 'x-forwarded-for': '1.1.1.1' })
    expect(third.status).toBe(429)
    expect(third.headers.get('retry-after')).toBe('60')
    expect((await post(app, summary, { 'x-forwarded-for': '2.2.2.2' })).status).toBe(200)
    // Without a trusted proxy, a faked X-Forwarded-For header doesn't buy a fresh limit.
    const strict = createApp({ client, limit: { max: 1, windowMs: 60_000 }, now: () => t })
    expect((await post(strict, summary, { 'x-forwarded-for': '9.9.9.1' })).status).toBe(200)
    expect((await post(strict, summary, { 'x-forwarded-for': '9.9.9.2' })).status).toBe(429)
    t = 61_000
    expect((await post(app, summary, { 'x-forwarded-for': '1.1.1.1' })).status).toBe(200)
  })
})
