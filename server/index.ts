// Starts the Stride server. In production it also serves the built app from dist/.
//   ANTHROPIC_API_KEY  required for the Claude coach (without it the app uses the rule-based coach)
//   PORT               default 8787
//   HOST               default 127.0.0.1 (set 0.0.0.0 to listen on all interfaces, e.g. in a container)
//   TRUST_PROXY        set to 1 only behind a proxy you control, so rate limiting uses X-Forwarded-For
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { existsSync, readFileSync } from 'node:fs'
import { createApp } from './app'

const app = createApp()

if (existsSync('dist/index.html')) {
  const index = readFileSync('dist/index.html', 'utf8')
  app.use('/*', serveStatic({ root: './dist' }))
  app.get('*', (c) => c.html(index)) // SPA fallback for client routes
}

const port = Number(process.env.PORT ?? 8787)
const hostname = process.env.HOST ?? '127.0.0.1'
serve({ fetch: app.fetch, port, hostname }, () => {
  console.log(`Stride server on http://${hostname}:${port} (coach: ${process.env.ANTHROPIC_API_KEY ? 'Claude API' : 'rule-based only, no ANTHROPIC_API_KEY'})`)
})
