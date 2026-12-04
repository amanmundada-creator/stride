import { useEffect, useId, useState } from 'react'

/**
 * The day as a sunrise. The ring's arc fills from orange to violet, and a sun
 * rises over a horizon inside it as today's steps are done. On first paint the
 * sun climbs from below the horizon to today's height: the app's one load
 * sequence. Every later change animates only in answer to a tap.
 */
export function SunriseRing({ done, total = 3, size = 168, label, decorative }: { done: number; total?: number; size?: number; label?: string; decorative?: boolean }) {
  const id = useId().replace(/:/g, '')
  const p = total ? Math.max(0, Math.min(1, done / total)) : 0
  // Start below the horizon, then rise on the next frame (skipped under reduced motion via CSS).
  const [risen, setRisen] = useState(false)
  useEffect(() => {
    const r = requestAnimationFrame(() => setRisen(true))
    return () => cancelAnimationFrame(r)
  }, [])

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

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': label ?? `${done} of ${total} steps done today` })}>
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

        {/* Sky, sun and horizon inside the ring. */}
        <circle cx={cx} cy={cx} r={inner} fill={`url(#sky-${id})`} />
        <g clipPath={`url(#above-${id})`}>
          <g className="sun-disc" style={{ transform: `translateY(${y}px)` }}>
            <circle cx={cx} cy={0} r={sunR} fill="var(--sun)" />
          </g>
        </g>
        <line x1={cx - inner * 0.82} x2={cx + inner * 0.82} y1={horizon} y2={horizon} stroke="var(--horizon)" strokeWidth={Math.max(1.5, size * 0.01)} strokeLinecap="round" />
      </svg>
      {!decorative && <div className="pointer-events-none absolute inset-x-0 text-center" style={{ top: horizon + size * 0.035 }}>
        <span className="tnum font-display font-semibold leading-none text-[var(--ring-ink)]" style={{ fontSize: size * 0.15 }}>
          {done}
          <span className="text-[var(--ring-muted)]" style={{ fontSize: size * 0.09 }}>/{total}</span>
        </span>
      </div>}
    </div>
  )
}
