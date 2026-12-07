// The app's clock. In a normal build this is just the real time.
//
// Developer fast-forward: only in `npm run dev` (Vite's DEV flag), a day offset stored
// in localStorage shifts "today" so the day-7 survey and streaks can be tested without
// waiting a week. In a production build DEV is false, so the offset is never read and
// the dev clock panel isn't even bundled (see app/DevClock.tsx).
const env = (import.meta as unknown as { env?: { DEV?: boolean; MODE?: string } }).env
const DEV = !!env?.DEV && env?.MODE !== 'test'
const KEY = 'stride.dev.dayOffset'

export function devDayOffset(): number {
  if (!DEV || typeof localStorage === 'undefined') return 0
  const n = Number(localStorage.getItem(KEY))
  return Number.isInteger(n) ? n : 0
}

export function setDevDayOffset(days: number): void {
  if (!DEV) return
  if (days) localStorage.setItem(KEY, String(days))
  else localStorage.removeItem(KEY)
}

/** The current time, shifted by the dev offset in development only. */
export function now(): Date {
  const d = new Date()
  const off = devDayOffset()
  if (off) d.setDate(d.getDate() + off)
  return d
}
