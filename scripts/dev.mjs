// Runs the coach server and the Vite dev server together. Ctrl+C stops both.
import { spawn } from 'node:child_process'
const procs = [
  // The coach server always uses 8787 in dev (vite.config.ts proxies /api there), even if PORT is set for Vite.
  spawn('npx', ['tsx', 'watch', '--env-file-if-exists=.env', 'server/index.ts'], { stdio: 'inherit', env: { ...process.env, PORT: '8787' } }),
  spawn('npx', ['vite'], { stdio: 'inherit' }),
]
const stop = () => { for (const p of procs) p.kill('SIGTERM'); process.exit(0) }
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
for (const p of procs) p.on('exit', (code) => { if (code) stop() })
