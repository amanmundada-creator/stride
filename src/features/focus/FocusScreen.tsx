import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { db } from '../../db/schema'
import { useDailyGoals } from '../../db/hooks'
import { newId } from '../../shared/id'
import { todayKey } from '../../shared/dates'
import { Button } from '../../ui/Button'
import { ProgressRing } from '../../ui/ProgressRing'
import { IconClose } from '../../ui/icons'
import { cx } from '../../ui/cx'
import { QuietBackdrop } from '../../ui/QuietBackdrop'
import { useToast } from '../../ui/Toast'
import { toggleDailyGoal } from '../daily/dailyRepo'
import { mmss, remaining } from '../routines/routines'

type Phase = 'setup' | 'focus' | 'break' | 'done'
const LENGTHS = [15, 25, 45]
const BREAK_MIN = 5

/** Keeps the screen awake while a session runs, where the browser supports it. */
function useWakeLock(active: boolean) {
  const lock = useRef<WakeLockSentinel | null>(null)
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let cancelled = false
    void navigator.wakeLock.request('screen').then((l) => { if (cancelled) void l.release(); else lock.current = l }).catch(() => {})
    return () => { cancelled = true; void lock.current?.release(); lock.current = null }
  }, [active])
}

export function FocusScreen() {
  const nav = useNavigate()
  const toast = useToast()
  const today = todayKey()
  const goals = useDailyGoals(today)
  const [len, setLen] = useState(25)
  const [goalId, setGoalId] = useState<string | null>(null)
  const [phase, setPhase] = useState<Phase>('setup')
  const [endsAt, setEndsAt] = useState<number | null>(null)
  const [paused, setPaused] = useState<number | null>(null)
  const [total, setTotal] = useState(len * 60_000)
  const [, tick] = useState(0)
  useWakeLock(phase === 'focus' && !paused)

  // Re-render while running; when time is up, log the session (focus) or return to setup (break).
  useEffect(() => {
    if (!endsAt) return
    const t = setInterval(() => {
      if (remaining(endsAt) > 0) return tick((x) => x + 1)
      navigator.vibrate?.([200, 100, 200])
      setEndsAt(null)
      if (phase === 'focus') {
        void db.focusSessions.add({ id: newId(), date: today, minutes: len, dailyGoalId: goalId ?? undefined, at: Date.now() })
        setPhase('done')
      } else setPhase('setup')
    }, 250)
    return () => clearInterval(t)
  }, [endsAt, phase, today, len, goalId])

  const start = (p: 'focus' | 'break', minutes: number) => { setPhase(p); setTotal(minutes * 60_000); setEndsAt(Date.now() + minutes * 60_000); setPaused(null) }
  const left = paused ?? (endsAt ? remaining(endsAt) : total)
  const goal = goals?.find((g) => g.id === goalId)
  const open = goals?.filter((g) => !g.completedAt) ?? []

  return (
    <div className="flex min-h-dvh flex-col pb-10" style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      <QuietBackdrop />
      <div className="flex h-14 items-center justify-end">
        <button aria-label="Leave focus mode" onClick={() => nav(-1)} className="grid size-12 place-items-center rounded-full text-muted hoverable"><IconClose /></button>
      </div>

      {phase === 'setup' && (
        <div className="fade-in flex flex-1 flex-col">
          <h1 className="font-display text-3xl font-semibold">Focus</h1>
          <p className="mt-1 text-muted">One thing, one block of time. Put your phone face down after you press start.</p>
          <fieldset className="mt-8">
            <legend className="mb-3 text-sm font-medium">How long?</legend>
            <div className="grid grid-cols-3 gap-2">
              {LENGTHS.map((m) => (
                <label key={m} className={cx('flex h-16 cursor-pointer flex-col items-center justify-center rounded-2xl ring-1 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent-text', len === m ? 'bg-accent text-accent-ink ring-accent' : 'bg-surface ring-line')}>
                  <input type="radio" name="len" className="sr-only" checked={len === m} onChange={() => setLen(m)} />
                  <span className="tnum font-display text-xl font-semibold">{m}</span><span className="text-xs">min</span>
                </label>
              ))}
            </div>
          </fieldset>
          {open.length > 0 && (
            <fieldset className="mt-6">
              <legend className="mb-3 text-sm font-medium">Working on (optional)</legend>
              <div className="space-y-2">
                {open.map((g) => (
                  <label key={g.id} className={cx('flex min-h-13 cursor-pointer items-center rounded-2xl px-4 ring-1', goalId === g.id ? 'bg-accent-soft ring-accent' : 'bg-surface ring-line')}>
                    <input type="radio" name="goal" className="sr-only" checked={goalId === g.id} onChange={() => setGoalId(goalId === g.id ? null : g.id)} onClick={() => goalId === g.id && setGoalId(null)} />
                    {g.title}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <span className="flex-1" />
          <Button block className="mt-8" onClick={() => start('focus', len)}>Start {len} minutes</Button>
        </div>
      )}

      {(phase === 'focus' || phase === 'break') && (
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <p className="text-sm font-medium tracking-wide text-muted uppercase">{phase === 'focus' ? 'Focusing' : 'Break'}</p>
          {goal && phase === 'focus' && <p className="mt-2 max-w-72 text-lg">{goal.title}</p>}
          <div className="mt-8">
            <ProgressRing value={1 - left / total} size={260} stroke={6} label={`${mmss(left)} left`}>
              <span className="tnum font-display text-6xl font-semibold" aria-live="off">{mmss(left)}</span>
            </ProgressRing>
          </div>
          <div className="mt-10 flex w-full gap-2">
            <Button variant="secondary" block onClick={() => { setEndsAt(null); setPaused(null); setPhase('setup') }}>Stop</Button>
            <Button block onClick={() => {
              if (paused != null) { setEndsAt(Date.now() + paused); setPaused(null) }
              else if (endsAt) { setPaused(remaining(endsAt)); setEndsAt(null) }
            }}>{paused != null ? 'Resume' : 'Pause'}</Button>
          </div>
        </div>
      )}

      {phase === 'done' && (
        <div className="fade-in flex flex-1 flex-col justify-center text-center">
          <h1 className="font-display text-3xl font-semibold">{len} minutes, done.</h1>
          <p className="mt-2 text-muted">That counts. Take a short break before the next one.</p>
          <div className="mt-8 space-y-2">
            {goal && !goal.completedAt && (
              <Button block onClick={async () => { await toggleDailyGoal(goal.id); toast('Step marked done', goal.title); setGoalId(null) }}>Mark &ldquo;{goal.title}&rdquo; done</Button>
            )}
            <Button variant={goal && !goal.completedAt ? 'secondary' : 'primary'} block onClick={() => start('break', BREAK_MIN)}>Take a {BREAK_MIN}-minute break</Button>
            <Button variant="ghost" block onClick={() => setPhase('setup')}>Another session</Button>
          </div>
        </div>
      )}
    </div>
  )
}
