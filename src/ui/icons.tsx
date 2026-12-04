import type { SVGProps } from 'react'

const base = (p: SVGProps<SVGSVGElement>) => ({
  width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true, ...p,
})

export const IconToday = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><circle cx="12" cy="12" r="4.2" /><path d="M12 2.8v2M12 19.2v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.8 12h2M19.2 12h2M4.6 19.4 6 18M18 6l1.4-1.4" /></svg>)
export const IconGoals = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M5 20V9M12 20V4M19 20v-7" /></svg>)
export const IconJournal = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M6 3.5h10.5A1.5 1.5 0 0 1 18 5v15.5H6.5A1.5 1.5 0 0 1 5 19V4.5a1 1 0 0 1 1-1Z" /><path d="M5 18.5A1.5 1.5 0 0 1 6.5 17H18" /><rect x="9" y="9" width="5" height="4" rx="1" /><path d="M10 9V8a1.5 1.5 0 0 1 3 0v1" /></svg>)
export const IconYou = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><circle cx="12" cy="8.5" r="3.7" /><path d="M4.8 20c1.1-3.6 4-5.2 7.2-5.2s6.1 1.6 7.2 5.2" /></svg>)
export const IconLock = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></svg>)
export const IconBack = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M15 5l-7 7 7 7" /></svg>)
export const IconPlus = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M12 5v14M5 12h14" /></svg>)
export const IconClose = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M6 6l12 12M18 6 6 18" /></svg>)
export const IconMoon = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M19.5 14.6A7.6 7.6 0 0 1 9.4 4.5a7.6 7.6 0 1 0 10.1 10.1Z" /></svg>)
export const IconSnow = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 6l2.5-1.5M9.5 19.5 12 18l2.5 1.5" /></svg>)
export const IconFlame = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M12 21c3.6 0 6-2.4 6-5.8 0-3.6-2.6-5.4-3.6-8.7-.3-1-.4-2.1-.4-3-2.7 1.4-4.2 4-4.2 6.3-1-.6-1.6-1.6-1.8-2.6C6.8 8.8 6 10.9 6 13.2 6 18.6 8.4 21 12 21Z" /></svg>)
export const IconBell = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 2h-15L6 16.5Z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></svg>)
export const IconMinus = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M5 12h14" /></svg>)
export const IconChevron = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M9 6l6 6-6 6" /></svg>)
export const IconArrow = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M5 12h14M13 6l6 6-6 6" /></svg>)
export const IconTogether = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><circle cx="8.5" cy="9" r="3" /><circle cx="16" cy="9.5" r="2.5" /><path d="M3 19c.8-3 3-4.5 5.5-4.5S13.2 16 14 19M14.5 14.6c.5-.1 1-.1 1.5-.1 2.2 0 4 1.3 5 4.5" /></svg>)
export const IconCheck = (p: SVGProps<SVGSVGElement>) => (<svg {...base(p)}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>)
