// Stride's illustration set. All original, all built from the same three shapes as the
// brand: a horizon line, a sun, and soft rounded hills. Colours come from the theme
// tokens, so every drawing works in light and dark. Decorative: hidden from screen readers.
import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement>
const frame = (p: P) => ({ viewBox: '0 0 240 160', fill: 'none', 'aria-hidden': true, focusable: false, ...p })

function Horizon({ y = 118 }: { y?: number }) {
  return <path d={`M28 ${y}h184`} stroke="var(--ink)" strokeOpacity="0.22" strokeWidth="3" strokeLinecap="round" />
}

/** Journal, empty: a closed notebook, a small padlock, the sun just up behind it. */
export function IllustrationJournal(p: P) {
  return (
    <svg {...frame(p)}>
      <clipPath id="ill-journal-clip"><rect width="240" height="117" /></clipPath>
      <g clipPath="url(#ill-journal-clip)">
        <circle cx="160" cy="110" r="30" fill="var(--sun-soft)" />
        <circle cx="160" cy="114" r="18" fill="var(--sun)" />
      </g>
      <rect x="70" y="40" width="74" height="78" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="3" />
      <path d="M84 40v78" stroke="var(--accent)" strokeWidth="3" />
      <rect x="98" y="70" width="28" height="22" rx="5" fill="var(--accent)" />
      <path d="M104 70v-5a8 8 0 0 1 16 0v5" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
      <circle cx="112" cy="81" r="3" fill="var(--accent-ink)" />
      <Horizon />
    </svg>
  )
}

/** Goals, empty: three hills of rising height, a flag on the tallest, the sun waiting. */
export function IllustrationGoals(p: P) {
  return (
    <svg {...frame(p)}>
      <circle cx="176" cy="52" r="16" fill="var(--sun)" />
      <path d="M28 118c14-18 26-26 40-26s24 10 34 26" fill="var(--sun-soft)" />
      <path d="M72 118c18-30 34-44 52-44s32 16 44 44" fill="var(--accent-soft)" />
      <path d="M122 118c16-40 30-60 46-60s26 22 44 60" fill="var(--accent)" fillOpacity="0.85" />
      <path d="M168 58V34" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
      <path d="M168 35h18l-5 6 5 6h-18" fill="var(--sun)" />
      <Horizon />
    </svg>
  )
}

/** Nothing planned: the sun only just showing, with a dotted path to where it will be. */
export function IllustrationPlan(p: P) {
  return (
    <svg {...frame(p)}>
      <path d="M120 112c0-34 18-62 52-74" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" strokeDasharray="2 10" />
      <circle cx="176" cy="36" r="9" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="3" />
      <clipPath id="ill-plan-clip"><rect width="240" height="118" /></clipPath>
      <circle cx="120" cy="130" r="24" fill="var(--sun)" clipPath="url(#ill-plan-clip)" />
      <Horizon />
    </svg>
  )
}

/** Consent: the phone keeps everything; the sun sits safely inside it, with a lock badge. */
export function IllustrationConsent(p: P) {
  return (
    <svg {...frame(p)}>
      <circle cx="120" cy="80" r="62" fill="var(--accent-soft)" />
      <rect x="88" y="26" width="64" height="112" rx="14" fill="var(--surface)" stroke="var(--ink)" strokeOpacity="0.8" strokeWidth="3" />
      <rect x="110" y="33" width="20" height="4" rx="2" fill="var(--ink)" fillOpacity="0.25" />
      <clipPath id="ill-consent-clip"><rect x="88" y="26" width="64" height="70" /></clipPath>
      <circle cx="120" cy="98" r="18" fill="var(--sun)" clipPath="url(#ill-consent-clip)" />
      <path d="M100 96h40" stroke="var(--ink)" strokeOpacity="0.3" strokeWidth="3" strokeLinecap="round" />
      <path d="M102 110h36M102 120h24" stroke="var(--line)" strokeWidth="4" strokeLinecap="round" />
      <circle cx="154" cy="122" r="18" fill="var(--accent)" />
      <rect x="146" y="120" width="16" height="12" rx="3" fill="var(--accent-ink)" />
      <path d="M149.5 120v-3a4.5 4.5 0 0 1 9 0v3" stroke="var(--accent-ink)" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

/** Day 7: seven suns along the week's arc, the last one fully risen. */
export function IllustrationDay7(p: P) {
  const pts = Array.from({ length: 7 }, (_, i) => {
    const t = i / 6
    const a = Math.PI * (1 - t)
    return { x: 120 + Math.cos(a) * 82, y: 118 - Math.sin(a) * 70 * (0.35 + 0.65 * t), r: 5 + i * 1.6 }
  })
  return (
    <svg {...frame(p)}>
      <path d={`M${pts.map((q) => `${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(' L')}`} stroke="var(--accent)" strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 8" />
      {pts.map((q, i) => (
        <circle key={i} cx={q.x} cy={q.y} r={q.r} fill={i === 6 ? 'var(--sun)' : 'var(--sun-soft)'} stroke={i === 6 ? 'none' : 'var(--sun-arc)'} strokeWidth="2.5" />
      ))}
      <circle cx={pts[6]!.x} cy={pts[6]!.y} r={pts[6]!.r + 9} stroke="var(--sun)" strokeOpacity="0.35" strokeWidth="3" />
      <Horizon />
    </svg>
  )
}

/** Survey finished: the sun well clear of the horizon, rays out, a few sparks. */
export function IllustrationThanks(p: P) {
  const rays = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 7)
  return (
    <svg {...frame(p)}>
      <circle cx="120" cy="74" r="44" fill="var(--sun-soft)" />
      {rays.map((a, i) => (
        <path key={i} d={`M${120 + Math.cos(Math.PI + a) * 38} ${74 + Math.sin(Math.PI + a) * 38}L${120 + Math.cos(Math.PI + a) * 54} ${74 + Math.sin(Math.PI + a) * 54}`} stroke="var(--sun-arc)" strokeWidth="3.5" strokeLinecap="round" />
      ))}
      <circle cx="120" cy="74" r="26" fill="var(--sun)" />
      <path d="M108 74l8 8 16-16" stroke="var(--accent-ink)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="48" cy="52" r="4" fill="var(--accent)" />
      <circle cx="196" cy="40" r="5" fill="var(--accent)" fillOpacity="0.6" />
      <path d="M190 96l4 4m0-4l-4 4" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" />
      <path d="M40 92h8m-4-4v8" stroke="var(--sun-arc)" strokeWidth="3" strokeLinecap="round" />
      <Horizon y={128} />
    </svg>
  )
}
