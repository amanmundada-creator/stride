import { useEffect, useId, useRef, useState } from 'react'

export type TimeSky = 'dawn' | 'day' | 'dusk' | 'night'
/** Skies unlocked with photo streaks (see features/rewards). */
export type RewardSky = 'monsoon' | 'golden' | 'aurora' | 'midnight-sun'
export type Sky = TimeSky | RewardSky

/** Which sky to paint for an hour of the day (local time). */
export function skyFor(hour: number): TimeSky {
  if (hour >= 5 && hour < 10) return 'dawn'
  if (hour >= 10 && hour < 17) return 'day'
  if (hour >= 17 && hour < 20) return 'dusk'
  return 'night'
}

// Sky colours for the ring on the dawn band. The arc and sun keep the brand colours;
// only the sky inside the ring follows the time of day.
const SKIES: Record<Sky, { top: string; bottom: string }> = {
  dawn: { top: '#3b2496', bottom: '#e0707a' },
  day: { top: '#5b45d9', bottom: '#d8664f' },
  dusk: { top: '#2a1670', bottom: '#f0603f' },
  night: { top: '#0f0930', bottom: '#33207f' },
  // Reward skies. Each keeps the count under the ring at 4.5:1 or better and the sun at 3:1.
  monsoon: { top: '#1f3a6b', bottom: '#3f7f8c' },
  golden: { top: '#6b2440', bottom: '#b5602a' },
  aurora: { top: '#0d2b3a', bottom: '#1f8a6e' },
  'midnight-sun': { top: '#141a4a', bottom: '#b8475a' },
}

// Star positions (fractions of the sky disc), fixed so they never jump between renders.
const STARS = [[0.28, 0.3, 1], [0.4, 0.18, 0.7], [0.62, 0.24, 0.9], [0.74, 0.38, 0.6], [0.2, 0.46, 0.6], [0.52, 0.36, 0.5], [0.82, 0.5, 0.8]] as const

// The sun climbs from below the horizon once per browser session: the app's one load
// entrance. Coming back to Today later shows it already in place.
const ENTRANCE_KEY = 'stride.ring.risen'
function hasRisen() {
  try { return sessionStorage.getItem(ENTRANCE_KEY) === '1' } catch { return false }
}

/**
 * The day as a sunrise. The ring's arc fills from orange to violet, and a sun rises
 * over a horizon inside it as today's steps are done. Every later change answers a tap
 * in about 400ms.
 */
export function SunriseRing({ done, total = 3, size = 168, label, decorative, sky }: { done: number; total?: number; size?: number; label?: string; decorative?: boolean; sky?: Sky }) {
  const id = useId().replace(/:/g, '')
  const p = total ? Math.max(0, Math.min(1, done / total)) : 0
  // Decorative rings (Welcome) never play or use up the session's one entrance: that belongs to Today.
  const [entrance] = useState(() => !decorative && !hasRisen())
  const [risen, setRisen] = useState(!entrance)
  useEffect(() => {
    if (!entrance) return
    const r = requestAnimationFrame(() => {
      setRisen(true)
      try { sessionStorage.setItem(ENTRANCE_KEY, '1') } catch { /* private mode: replays, harmless */ }
    })
    return () => cancelAnimationFrame(r)
  }, [entrance])
  // After the entrance finishes, switch to the quick tap timing.
  const [settled, setSettled] = useState(!entrance)
  useEffect(() => {
    if (settled || !risen) return
    const t = setTimeout(() => setSettled(true), 1200)
    return () => clearTimeout(t)
  }, [risen, settled])

  // Count of changes since mount: the number under the ring ticks only when it changes.
  const [ticks, setTicks] = useState(0)
  const prevDone = useRef(done)
  useEffect(() => {
    if (prevDone.current !== done) { prevDone.current = done; setTicks((t) => t + 1) }
  }, [done])

  const stroke = Math.max(6, size * 0.045)
  const r = size / 2 - stroke / 2
  const c = 2 * Math.PI * r
  const inner = r - stroke / 2 - size * 0.04 // the sky disc inside the ring
  const cx = size / 2
  const horizon = size * 0.6
  const sunR = size * 0.13
  // 0 steps: a sliver peeks over the horizon. All steps: the sun clears it with room to spare.
  const sunY = (q: number) => horizon + sunR * 0.55 - q * (sunR * 1.55 + size * 0.1)
  const y = risen ? sunY(p) : horizon + sunR * 1.4
  const arc = risen ? c * (1 - p) : c
  const skyVars = sky ? ({ '--sky-top': SKIES[sky].top, '--sky-bottom': SKIES[sky].bottom } as React.CSSProperties) : undefined

  return (
    <div
      className="relative shrink-0"
      data-entrance={!settled}
      style={{ width: size, height: size, ...skyVars }}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label ?? `${done} of ${total} steps done today` })}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <defs>
          {/* Screen frame, undoing the arc's rotate(135): orange where the sun rises (bottom-left), violet at the top-right. */}
          <linearGradient id={`arc-${id}`} gradientUnits="userSpaceOnUse" x1={0} y1={size} x2={size} y2={0} gradientTransform={`rotate(-135 ${cx} ${cx})`}>
            <stop offset="0" stopColor="var(--ring-arc-start)" />
            <stop offset="1" stopColor="var(--ring-arc-end)" />
          </linearGradient>
          <linearGradient id={`sky-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--sky-top)" />
            <stop offset="1" stopColor="var(--sky-bottom)" />
          </linearGradient>
          <clipPath id={`above-${id}`}>
            <rect x="0" y="0" width={size} height={horizon} />
          </clipPath>
        </defs>

        {/* Track and progress arc. The arc starts at the bottom-left, where the sun comes up. */}
        <circle cx={cx} cy={cx} r={r} fill="none" stroke="var(--ring-track)" strokeWidth={stroke} />
        <circle
          className="sun-arc"
          cx={cx}
          cy={cx}
          r={r}
          fill="none"
          stroke={`url(#arc-${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={arc}
          transform={`rotate(135 ${cx} ${cx})`}
          opacity={p === 0 ? 0 : 1}
        />

        {/* Sky, stars (night only), sun and horizon inside the ring. */}
        <circle cx={cx} cy={cx} r={inner} fill={`url(#sky-${id})`} />
        {(sky === 'night' || sky === 'aurora' || sky === 'midnight-sun') && STARS.map(([fx, fy, o], i) => (
          <circle key={i} cx={cx - inner + fx * inner * 2} cy={cx - inner + fy * inner * 2} r={Math.max(0.8, size * 0.007)} fill="#fff6ec" opacity={o} />
        ))}
        <g clipPath={`url(#above-${id})`}>
          <g className="sun-disc" style={{ transform: `translateY(${y}px)` }}>
            <circle cx={cx} cy={0} r={sunR} fill="var(--sun)" />
          </g>
        </g>
        <line x1={cx - inner * 0.82} x2={cx + inner * 0.82} y1={horizon} y2={horizon} stroke="var(--horizon)" strokeWidth={Math.max(1.5, size * 0.01)} strokeLinecap="round" />
      </svg>
      {!decorative && (
        <div className="pointer-events-none absolute inset-x-0 text-center" style={{ top: horizon + size * 0.035 }} aria-hidden>
          <span className="tnum font-display font-semibold leading-none text-[var(--ring-ink)]" style={{ fontSize: size * 0.15 }}>
            {/* Re-keyed so the number ticks up from below when it changes (not on first paint). */}
            <span key={ticks} className={ticks ? 'count-tick' : undefined}>{done}</span>
            <span className="text-[var(--ring-muted)]" style={{ fontSize: size * 0.09 }}>/{total}</span>
          </span>
        </div>
      )}
    </div>
  )
}
