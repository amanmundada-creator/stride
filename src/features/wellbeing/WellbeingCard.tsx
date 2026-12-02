import { useState } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { useProfile } from '../../db/hooks'
import { todayKey } from '../../shared/dates'
import { Button } from '../../ui/Button'
import { checkWellbeing, isWellbeingSnoozed, snoozeWellbeing } from './wellbeing'

export function WellbeingCard() {
  const profile = useProfile()
  const moods = useLiveQuery(() => db.moods.toArray(), [])
  const [hidden, setHidden] = useState(isWellbeingSnoozed())
  if (!moods || !profile || hidden) return null
  const forced = profile.demo && localStorage.getItem('stride.demoWellbeing') === '1'
  if (!forced && !checkWellbeing(moods, todayKey()).show) return null
  return (
    <section aria-labelledby="wb-title" className="fade-in rounded-[22px] bg-surface p-5 ring-1 ring-line">
      <h2 id="wb-title" className="font-display text-lg leading-snug font-semibold">Things seem heavy lately</h2>
      <p className="mt-2 text-[15px] leading-relaxed text-muted">
        You&rsquo;ve checked in low on most days for the past two weeks. That&rsquo;s worth paying attention to, and you don&rsquo;t have to sort it out alone. Talking to someone can help, even when it doesn&rsquo;t feel like a big deal.
      </p>
      <div className="mt-4 flex gap-2">
        <Link to="/support" className="inline-flex min-h-12 flex-1 items-center justify-center rounded-2xl bg-accent px-4 font-semibold text-accent-ink">Who I can talk to</Link>
        <Button variant="ghost" onClick={() => { snoozeWellbeing(); localStorage.removeItem('stride.demoWellbeing'); setHidden(true) }}>Not now</Button>
      </div>
    </section>
  )
}
