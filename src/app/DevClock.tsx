import { lazy, Suspense } from 'react'

// Developer fast-forward. Only exists in `npm run dev`: in a production build
// import.meta.env.DEV is false, so this is null and the panel's code isn't bundled.
const Panel = import.meta.env.DEV ? lazy(() => import('./DevClockPanel')) : null

export const DevClock = Panel ? () => <Suspense fallback={null}><Panel /></Suspense> : null
