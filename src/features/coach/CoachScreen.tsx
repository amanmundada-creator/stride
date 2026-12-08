import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type StoredSuggestion } from '../../db/schema'
import { todayKey, weekKey } from '../../shared/dates'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import { IconCheck, IconChevron } from '../../ui/icons'
import { decide, refreshWeekly } from './suggestionsRepo'
import { recordCoachQuestion } from '../testmode/testStats'

const ORDER: StoredSuggestion['kind'][] = ['lighter_week', 'ease', 'raise', 'avoid_day', 'move_reminder', 'add_step']

const DONE_COPY: Record<StoredSuggestion['kind'], string> = {
  raise: 'Done. This month’s target is updated.',
  ease: 'Done. This month is a little lighter.',
  add_step: 'Done. Look for it in tomorrow’s ideas.',
  move_reminder: 'Done. Your morning reminder has moved.',
  avoid_day: 'Done. The coach won’t suggest it on that day.',
  lighter_week: 'Done. Smaller steps until next week.',
}

function SuggestionCard({ s }: { s: StoredSuggestion }) {
  const [busy, setBusy] = useState(false)
  const decided = s.status !== 'pending'
  return (
    <li>
      <Card className={decided ? 'opacity-75' : undefined}>
        <p className="font-display text-lg leading-snug font-semibold text-balance">{s.title}</p>
        {s.detail && <p className="mt-1.5 text-base text-muted">{s.detail}</p>}

        <details className="group mt-3" onToggle={(e) => { if ((e.currentTarget as HTMLDetailsElement).open) void recordCoachQuestion() }}>
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-accent-text [&::-webkit-details-marker]:hidden">
            <IconChevron width={16} height={16} className="transition-transform duration-150 group-open:rotate-90" />
            Why am I seeing this?
          </summary>
          <div className="mt-1 rounded-control bg-surface-2 p-4 text-base leading-relaxed">
            <p>{s.why}</p>
            {s.evidence.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm text-muted">
                {s.evidence.map((e) => <li key={e} className="tnum">· {e}</li>)}
              </ul>
            )}
          </div>
        </details>

        {decided ? (
          <p className="mt-3 flex items-center gap-2 text-sm text-muted" role="status">
            {s.status === 'approved' ? <><IconCheck width={18} height={18} className="text-accent-text" /> {DONE_COPY[s.kind]}</> : 'Skipped. Nothing changed.'}
          </p>
        ) : (
          <div className="mt-4 flex gap-2">
            <Button variant="secondary" block disabled={busy} onClick={async () => { setBusy(true); await decide(s.id, false) }}>Not now</Button>
            <Button block disabled={busy} onClick={async () => { setBusy(true); await decide(s.id, true) }}>Approve</Button>
          </div>
        )}
      </Card>
    </li>
  )
}

/** Coach adjustments for this week: approve or reject, each with "Why am I seeing this?". Lives in the Sunday review. */
export function WeeklyAdjustments() {
  const today = todayKey()
  const wk = weekKey(today)
  const [ready, setReady] = useState(false)
  useEffect(() => { void refreshWeekly(today).finally(() => setReady(true)) }, [today])
  const list = useLiveQuery(() => db.suggestions.where('weekKey').equals(wk).toArray(), [wk])
  // Arriving from a link to #adjustments (Today's card, the old /coach URL): scroll here once loaded.
  useEffect(() => {
    if (ready && list && window.location.hash === '#adjustments') document.getElementById('adjustments')?.scrollIntoView({ block: 'start' })
  }, [ready, list])

  if (!ready || !list) return <p className="mt-4 text-muted" aria-live="polite">Looking at your week&hellip;</p>
  if (list.length === 0) {
    return (
      <Card className="mt-4">
        <p className="font-display text-lg font-semibold">Nothing to change this week</p>
        <p className="mt-1 text-muted">Your plan fits how things are going. Keep going.</p>
      </Card>
    )
  }
  return (
    <ul className="mt-4 space-y-3">
      {[...list].sort((a, b) => Number(a.status !== 'pending') - Number(b.status !== 'pending') || ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind)).map((s) => <SuggestionCard key={s.id} s={s} />)}
    </ul>
  )
}

/** Small card on Today when there are undecided suggestions this week. */
export function CoachTeaser() {
  return <CoachTeaserInner />
}

function CoachTeaserInner() {
  const today = todayKey()
  useEffect(() => { void refreshWeekly(today) }, [today])
  const pending = useLiveQuery(() => db.suggestions.where('weekKey').equals(weekKey(today)).toArray().then((l) => l.filter((s) => s.status === 'pending').length), [today])
  if (!pending) return null
  return (
    <Link to="/weekly#adjustments" onClick={() => void recordCoachQuestion()} className="fade-in mt-8 flex items-center justify-between gap-4 rounded-card bg-surface p-5 md:mt-0 ring-1 ring-line hoverable">
      <span>
        <span className="block font-medium">Your weekly review</span>
        <span className="block text-sm text-balance text-muted">{pending} adjustment{pending === 1 ? '' : 's'} from your coach to look at</span>
      </span>
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-ink tnum">{pending}</span>
    </Link>
  )
}
