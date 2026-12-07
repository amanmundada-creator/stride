import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Routine, type RoutineItem } from '../../db/schema'
import { newId } from '../../shared/id'
import { todayKey } from '../../shared/dates'
import { Button } from '../../ui/Button'
import { TopBar } from '../../ui/TopBar'
import { ProgressRing } from '../../ui/ProgressRing'
import { IconClose, IconPlus } from '../../ui/icons'
import { cx } from '../../ui/cx'
import { getRoutine, mmss, remaining, runId, toggleItem } from './routines'

interface Timer { itemId: string; endsAt: number | null; pausedMs: number | null }

function Editor({ routine, onDone }: { routine: Routine; onDone: () => void }) {
  const [items, setItems] = useState<RoutineItem[]>(routine.items)
  const move = (i: number, d: -1 | 1) => setItems((xs) => { const ys = [...xs]; const [x] = ys.splice(i, 1); ys.splice(i + d, 0, x!); return ys })
  return (
    <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); await db.routines.put({ ...routine, items: items.filter((x) => x.label.trim()).map((x) => ({ ...x, label: x.label.trim() })) }); onDone() }}>
      {items.map((it, i) => (
        <div key={it.id} className="rounded-control bg-surface p-3 ring-1 ring-line">
          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor={`it-${it.id}`}>Step {i + 1}</label>
            <input id={`it-${it.id}`} value={it.label} maxLength={50} onChange={(e) => setItems((xs) => xs.map((x) => (x.id === it.id ? { ...x, label: e.target.value } : x)))}
              className="h-11 min-w-0 flex-1 bg-transparent font-medium focus:outline-none" />
            <button type="button" aria-label={`Remove ${it.label}`} onClick={() => setItems((xs) => xs.filter((x) => x.id !== it.id))} className="grid size-11 place-items-center rounded-full text-muted hoverable"><IconClose width={18} height={18} /></button>
          </div>
          <div className="mt-1 flex items-center gap-2">
            <label className="flex items-center gap-2 text-sm text-muted">Timer
              <select value={it.minutes} onChange={(e) => setItems((xs) => xs.map((x) => (x.id === it.id ? { ...x, minutes: Number(e.target.value) } : x)))}
                className="h-10 rounded-control bg-surface-2 px-2 text-ink">
                {[0, 1, 2, 3, 5, 10, 15, 20, 30].map((m) => <option key={m} value={m}>{m ? `${m} min` : 'None'}</option>)}
              </select>
            </label>
            <span className="flex-1" />
            <button type="button" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="grid size-10 place-items-center rounded-control bg-surface-2 disabled:opacity-30">↑</button>
            <button type="button" aria-label="Move down" disabled={i === items.length - 1} onClick={() => move(i, 1)} className="grid size-10 place-items-center rounded-control bg-surface-2 disabled:opacity-30">↓</button>
          </div>
        </div>
      ))}
      <Button variant="secondary" block onClick={() => setItems((xs) => [...xs, { id: newId(), label: '', minutes: 0 }])}><IconPlus width={20} height={20} /> Add a step</Button>
      <div className="flex gap-2">
        <Button variant="ghost" block onClick={onDone}>Cancel</Button>
        <Button type="submit" block>Save routine</Button>
      </div>
    </form>
  )
}

export function RoutineScreen() {
  const { kind: raw } = useParams()
  const kind: Routine['id'] = raw === 'evening' ? 'evening' : 'morning'
  const date = todayKey()
  const [routine, setRoutine] = useState<Routine | null>(null)
  const [editing, setEditing] = useState(false)
  const [timer, setTimer] = useState<Timer | null>(null)
  const run = useLiveQuery(() => db.routineRuns.get(runId(kind, date)), [kind, date])
  const live = useLiveQuery(() => db.routines.get(kind), [kind])
  useEffect(() => { void getRoutine(kind).then(setRoutine) }, [kind])
  useEffect(() => { if (live) setRoutine(live) }, [live])
  const [, tick] = useState(0)

  // Re-render while a timer runs; finish it when it reaches zero.
  useEffect(() => {
    const endsAt = timer?.endsAt
    if (!endsAt || !routine) return
    const t = setInterval(() => {
      if (remaining(endsAt) > 0) return tick((x) => x + 1)
      void toggleItem(kind, date, timer.itemId, routine.items.map((i) => i.id), true)
      navigator.vibrate?.(200)
      setTimer(null)
    }, 250)
    return () => clearInterval(t)
  }, [timer, routine, kind, date])

  if (!routine) return <TopBar />
  const done = new Set(run?.doneItemIds ?? [])
  const count = routine.items.filter((i) => done.has(i.id)).length
  const title = kind === 'morning' ? 'Morning routine' : 'Evening routine'

  return (
    <div className="pb-10">
      <TopBar title={title} right={!editing && <button onClick={() => { setTimer(null); setEditing(true) }} className="h-12 px-4 font-medium text-accent-text">Edit</button>} />
      {editing ? <Editor routine={routine} onDone={() => setEditing(false)} /> : (
        <>
          <div className="flex items-center gap-4">
            <ProgressRing value={routine.items.length ? count / routine.items.length : 0} size={72} stroke={8} label={`${count} of ${routine.items.length} done`}>
              <span className="tnum text-sm font-semibold">{count}/{routine.items.length}</span>
            </ProgressRing>
            <p className="text-muted">{run?.completedAt ? (kind === 'morning' ? 'All done. Nice start.' : 'All done. Nice way to end the day.') : kind === 'morning' ? 'Small things, in order. No rush.' : 'Wind down, one thing at a time.'}</p>
          </div>
          <ul data-list className="mt-5 divide-y divide-line overflow-hidden rounded-card bg-surface ring-1 ring-line">
            {routine.items.map((it) => {
              const on = done.has(it.id)
              const running = timer?.itemId === it.id
              const left = running ? (timer!.endsAt ? remaining(timer!.endsAt) : timer!.pausedMs!) : it.minutes * 60_000
              return (
                <li key={it.id} data-done={on} className="flex items-center gap-2 py-2 pr-2 pl-4">
                  <button onClick={() => toggleItem(kind, date, it.id, routine.items.map((i) => i.id))} aria-pressed={on} className="goal-row flex min-h-14 flex-1 items-center gap-3 text-left">
                    <span className={cx('check-box grid size-8 shrink-0 place-items-center rounded-full border-2', on ? 'border-accent bg-accent' : 'border-line')}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden><path className="check-path" d="M5 12.5l4.5 4.5L19 7.5" stroke="var(--accent-ink)" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </span>
                    <span className={cx('font-medium', on && 'text-muted line-through decoration-muted/50')}>{it.label}</span>
                  </button>
                  {it.minutes > 0 && !on && (
                    <button
                      onClick={() => {
                        if (!running) setTimer({ itemId: it.id, endsAt: Date.now() + it.minutes * 60_000, pausedMs: null })
                        else if (timer!.endsAt) setTimer({ ...timer!, endsAt: null, pausedMs: remaining(timer!.endsAt) })
                        else setTimer({ ...timer!, endsAt: Date.now() + timer!.pausedMs!, pausedMs: null })
                      }}
                      aria-label={running ? (timer!.endsAt ? `Pause timer, ${mmss(left)} left` : 'Resume timer') : `Start ${it.minutes} minute timer`}
                      className={cx('tnum h-12 min-w-20 shrink-0 rounded-control px-3 text-sm font-semibold', running ? 'bg-accent text-accent-ink' : 'bg-surface-2')}
                    >
                      {running ? `${timer!.endsAt ? '❚❚' : '▶'} ${mmss(left)}` : `▶ ${it.minutes} min`}
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}
