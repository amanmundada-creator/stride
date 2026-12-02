import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type StoredSuggestion } from '../../db/schema'
import { useProfile } from '../../db/hooks'
import { addDays, formatShort, fromKey, todayKey, weekKey } from '../../shared/dates'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import { TopBar } from '../../ui/TopBar'
import { IconCheck } from '../../ui/icons'
import { getCoach } from './coach'
import { PremiumGate, usePremium } from '../pricing/PremiumGate'
import { decide, refreshWeekly } from './suggestionsRepo'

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
        {s.detail && <p className="mt-1.5 text-[15px] text-muted">{s.detail}</p>}

        <details className="group mt-3">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-sm font-medium text-accent-text [&::-webkit-details-marker]:hidden">
            <span aria-hidden className="inline-block transition-transform duration-150 group-open:rotate-90">›</span>
            Why am I seeing this?
          </summary>
          <div className="mt-1 rounded-2xl bg-surface-2 p-4 text-[15px] leading-relaxed">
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

export function CoachScreen() {
  return (
    <div className="pb-10">
      <TopBar title="This week’s check-in" />
      <PremiumGate feature="weekly_checkin"><CoachBody /></PremiumGate>
    </div>
  )
}

function CoachBody() {
  const today = todayKey()
  const wk = weekKey(today)
  const profile = useProfile()
  const [ready, setReady] = useState(false)
  useEffect(() => { void refreshWeekly(today).finally(() => setReady(true)) }, [today])
  const list = useLiveQuery(() => db.suggestions.where('weekKey').equals(wk).toArray(), [wk])
  const monday = addDays(today, -((fromKey(today).getDay() + 6) % 7))

  return (
    <div>
      <p className="text-muted">Week of {formatShort(monday)}. Ideas based on the last 7 days. Approve what fits; skip what doesn&rsquo;t.</p>
      <p className="mt-2 text-xs text-muted">
        {getCoach().label}. Sees your goals and which steps you completed{profile?.aiMayReadMood ? ', plus mood scores' : ''}. Never your journal.{' '}
        <Link to="/you#mood" className="underline underline-offset-2">Settings</Link>
      </p>

      {!ready || !list ? (
        <p className="mt-8 text-muted" aria-live="polite">Looking at your week&hellip;</p>
      ) : list.length === 0 ? (
        <Card className="mt-6">
          <p className="font-display text-lg font-semibold">Nothing to change this week</p>
          <p className="mt-1 text-muted">Your plan fits how things are going. Keep going.</p>
        </Card>
      ) : (
        <ul className="mt-6 space-y-3">
          {[...list].sort((a, b) => Number(a.status !== 'pending') - Number(b.status !== 'pending') || ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind)).map((s) => <SuggestionCard key={s.id} s={s} />)}
        </ul>
      )}
    </div>
  )
}

/** Small card on Today when there are undecided suggestions this week. */
export function CoachTeaser() {
  const premium = usePremium()
  return premium ? <CoachTeaserInner /> : null
}

function CoachTeaserInner() {
  const today = todayKey()
  useEffect(() => { void refreshWeekly(today) }, [today])
  const pending = useLiveQuery(() => db.suggestions.where('weekKey').equals(weekKey(today)).filter((s) => s.status === 'pending').count(), [today])
  if (!pending) return null
  return (
    <Link to="/coach" className="fade-in mt-3 flex items-center justify-between rounded-[20px] bg-surface p-5 ring-1 ring-line hoverable">
      <span>
        <span className="block font-medium">Your weekly check-in</span>
        <span className="text-sm text-muted">{pending} idea{pending === 1 ? '' : 's'} from your coach, based on last week</span>
      </span>
      <span className="grid size-8 place-items-center rounded-full bg-accent text-sm font-semibold text-accent-ink tnum">{pending}</span>
    </Link>
  )
}
