import { useState } from 'react'
import { devDayOffset, setDevDayOffset } from '../shared/clock'
import { todayKey } from '../shared/dates'
import { testDay, useTestStats } from '../features/testmode/testStats'

/** Development only (see DevClock.tsx). Shifts "today" to test the day-7 survey. */
export default function DevClockPanel() {
  const [open, setOpen] = useState(false)
  const stats = useTestStats()
  const off = devDayOffset()
  const go = (n: number) => { setDevDayOffset(n); window.location.reload() }
  return (
    <div className="fixed right-3 bottom-24 z-50 text-xs lg:bottom-4" data-dev-clock>
      {open ? (
        <div className="w-56 space-y-2 rounded-control bg-[#111] p-3 text-white shadow-[var(--shadow-float)]">
          <p className="font-semibold">Dev clock (not in production)</p>
          <p className="opacity-75">Today: {todayKey()} · offset {off >= 0 ? '+' : ''}{off}d{stats?.status === 'active' ? ` · test day ${testDay(stats)}` : ''}</p>
          <div className="grid grid-cols-3 gap-1">
            <button className="h-9 rounded-lg bg-white/15" onClick={() => go(off + 1)}>+1 day</button>
            <button className="h-9 rounded-lg bg-white/15" onClick={() => go(off + 6)}>+6 days</button>
            <button className="h-9 rounded-lg bg-white/15" onClick={() => go(0)}>Reset</button>
          </div>
          <button className="h-8 w-full rounded-lg opacity-75" onClick={() => setOpen(false)}>Close</button>
        </div>
      ) : (
        <button onClick={() => setOpen(true)} className="h-8 rounded-full bg-[#111] px-3 font-semibold text-white opacity-60 hover:opacity-100">
          DEV {off ? `${off >= 0 ? '+' : ''}${off}d` : 'clock'}
        </button>
      )}
    </div>
  )
}
