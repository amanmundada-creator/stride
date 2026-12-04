import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { useGoals } from '../../db/hooks'
import { addDays, formatLong, formatShort, fromKey, todayKey, weekKey } from '../../shared/dates'
import type { DayDraft } from '../../ai/types'
import { loadReview, saveReview } from '../../journal/reviewRepo'
import { useUnlocked } from '../../journal/useUnlocked'
import { UnlockForm } from '../../journal/Unlock'
import { PrivateHeader } from '../../journal/JournalEditor'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import { TopBar } from '../../ui/TopBar'
import { useToast } from '../../ui/Toast'
import { IconClose } from '../../ui/icons'
import { buildCoachInput } from '../coach/buildCoachInput'
import { getCoach } from '../coach/coach'
import { setDailyGoals } from '../daily/dailyRepo'
import { CoachNote } from '../coach/CoachNote'

export const mondayOf = (d: string) => addDays(d, -((fromKey(d).getDay() + 6) % 7))

function Reflection({ wk }: { wk: string }) {
  const unlocked = useUnlocked()
  const toast = useToast()
  const [worked, setWorked] = useState('')
  const [change, setChange] = useState('')
  const [saved, setSaved] = useState(false)
  useEffect(() => {
    if (!unlocked) { setWorked(''); setChange(''); return }
    void loadReview(wk).then((r) => { if (r) { setWorked(r.worked); setChange(r.change); setSaved(true) } })
  }, [wk, unlocked])
  if (!unlocked) return <div className="space-y-4"><PrivateHeader /><p className="text-muted">Your reflections are encrypted like your journal. Unlock to write.</p><UnlockForm compact /></div>
  const area = 'w-full resize-none rounded-[20px] bg-quiet p-4 font-journal text-[18px] leading-relaxed ring-1 ring-line focus:outline-none focus:ring-2 focus:ring-line'
  return (
    <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); await saveReview(wk, { worked: worked.trim(), change: change.trim() }); setSaved(true); toast('Review saved', 'Encrypted on this device') }}>
      <PrivateHeader />
      <div><label htmlFor="worked" className="mb-2 block font-journal text-xl">What worked this week?</label>
        <textarea id="worked" rows={3} className={area} value={worked} onChange={(e) => { setWorked(e.target.value); setSaved(false) }} /></div>
      <div><label htmlFor="change" className="mb-2 block font-journal text-xl">What do you want to change?</label>
        <textarea id="change" rows={3} className={area} value={change} onChange={(e) => { setChange(e.target.value); setSaved(false) }} /></div>
      <Button type="submit" variant="secondary" block disabled={!(worked.trim() || change.trim()) || saved}>{saved ? 'Saved' : 'Save reflection'}</Button>
    </form>
  )
}

export function WeeklyReview() {
  const nav = useNavigate()
  const toast = useToast()
  const today = todayKey()
  const wk = weekKey(today)
  const monday = mondayOf(today)
  const nextMonday = addDays(monday, 7)
  const goals = useGoals()
  const steps = useLiveQuery(() => db.dailyGoals.where('date').between(monday, addDays(monday, 6), true, true).toArray(), [monday])
  const [draft, setDraft] = useState<DayDraft[] | null>(null)
  const [drafting, setDrafting] = useState(false)

  const stats = useMemo(() => {
    if (!steps || !goals) return null
    const past = steps.filter((s) => s.date <= today)
    const done = past.filter((s) => s.completedAt)
    const byDay = new Map<string, number>()
    done.forEach((s) => byDay.set(s.date, (byDay.get(s.date) ?? 0) + 1))
    const best = [...byDay.entries()].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))[0]
    const perGoal = goals.map((g) => ({ g, done: done.filter((s) => s.yearlyGoalId === g.id).length, planned: past.filter((s) => s.yearlyGoalId === g.id).length }))
    return { done: done.length, planned: past.length, best, perGoal }
  }, [steps, goals, today])

  return (
    <div className="pb-10">
      <TopBar title="Weekly review" />
      <p className="text-muted">Week of {formatShort(monday)}. Ten quiet minutes to look back and set up next week.</p>

      {stats && (
        <Card className="mt-5">
          <p className="tnum font-display text-3xl font-semibold">{stats.done}<span className="text-lg text-muted"> of {stats.planned} steps</span></p>
          <p className="mt-1 text-sm text-muted">{stats.best ? `Best day: ${formatLong(stats.best[0])}, with ${stats.best[1]} done.` : 'No steps finished yet this week, and that’s okay. Next week is a fresh start.'}</p>
          <ul className="mt-4 space-y-2 border-t border-line pt-4">
            {stats.perGoal.map(({ g, done, planned }) => (
              <li key={g.id} className="flex justify-between gap-3 text-[15px]"><span className="min-w-0 truncate">{g.title}</span><span className="tnum shrink-0 text-muted">{done} of {planned}</span></li>
            ))}
          </ul>
        </Card>
      )}

      <section className="mt-8"><Reflection wk={wk} /></section>

      <section className="mt-10">
        <h2 className="font-display text-xl font-semibold">Next week</h2>
        <div className="mt-3"><CoachNote purpose="weekly_review" /></div>
        <p className="mt-1 text-muted">Your coach drafts three steps for each day, based on your best days. Change anything later, day by day.</p>
        {!draft ? (
          <Button block className="mt-4" disabled={drafting} onClick={async () => {
            setDrafting(true)
            setDraft(await getCoach().weekDraft(await buildCoachInput(), nextMonday))
            setDrafting(false)
          }}>{drafting ? 'Drafting…' : `Draft the week of ${formatShort(nextMonday)}`}</Button>
        ) : (
          <>
            <ul className="mt-4 space-y-3">
              {draft.map((d) => (
                <li key={d.date} className="rounded-[20px] bg-surface p-4 ring-1 ring-line">
                  <p className="text-sm font-medium text-muted">{formatLong(d.date)}</p>
                  <ul className="mt-2 space-y-1">
                    {d.items.map((it, j) => (
                      <li key={j} className="flex items-center gap-2">
                        <span className="min-w-0 flex-1">
                          <span className="block leading-snug">{it.title}</span>
                          <span className="block truncate text-xs text-muted">{goals?.find((g) => g.id === it.yearlyGoalId)?.title}</span>
                        </span>
                        <button aria-label={`Remove ${it.title}`} onClick={() => setDraft((ds) => ds!.map((x) => (x.date === d.date ? { ...x, items: x.items.filter((_, k) => k !== j) } : x)))}
                          className="grid size-10 shrink-0 place-items-center rounded-full text-muted hoverable"><IconClose width={16} height={16} /></button>
                      </li>
                    ))}
                  </ul>
                  {d.items.length < 3 && <p className="mt-1 text-xs text-muted">Days with fewer than 3 steps are left for you to fill in.</p>}
                </li>
              ))}
            </ul>
            <Button block className="mt-4" onClick={async () => {
              let added = 0
              for (const d of draft) {
                if (d.items.length !== 3) continue
                if (await db.dailyGoals.where('date').equals(d.date).count()) continue // never overwrite days you planned
                await setDailyGoals(d.date, d.items.map((it) => ({ title: it.title, yearlyGoalId: it.yearlyGoalId, source: 'ai' as const })))
                added++
              }
              toast(added ? `${added} day${added === 1 ? '' : 's'} planned` : 'Nothing added', added ? 'Days you’d already planned were left alone' : 'Those days were already planned')
              nav('/', { replace: true })
            }}>Use this draft</Button>
            <Button variant="ghost" block className="mt-2" onClick={() => setDraft(null)}>Start over</Button>
          </>
        )}
      </section>
    </div>
  )
}

/** Shown on Today on Sundays until this week's review is saved. */
export function SundayCard() {
  const today = todayKey()
  const reviewed = useLiveQuery(() => db.weeklyReviews.get(weekKey(today)), [today])
  if (fromKey(today).getDay() !== 0 || reviewed) return null
  return (
    <Link to="/weekly" className="mt-3 flex items-center justify-between rounded-[20px] bg-accent-soft p-5 hoverable">
      <span><span className="block font-medium">It&rsquo;s Sunday: weekly review</span><span className="text-sm text-muted">Look back, then draft next week</span></span>
    </Link>
  )
}
