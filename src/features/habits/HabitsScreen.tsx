import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { addDays, fromKey, todayKey } from '../../shared/dates'
import { Button } from '../../ui/Button'
import { TopBar } from '../../ui/TopBar'
import { Toggle } from '../../ui/Toggle'
import { IconMinus, IconPlus } from '../../ui/icons'
import { cx } from '../../ui/cx'
import { useToast } from '../../ui/Toast'
import { HABITS, logId, metTarget, mockHealthSync, setHabit, type HabitDef } from './habits'

const fmt = (v: number, def: HabitDef) => (def.id === 'steps' ? v.toLocaleString('en-IN') : v % 1 === 0 ? String(v) : v.toFixed(1))

function HabitCard({ def, value, week, today }: { def: HabitDef; value: number | undefined; week: (number | undefined)[]; today: string }) {
  const v = value ?? 0
  const met = metTarget(def, value)
  return (
    <li className="rounded-card bg-surface p-4 ring-1 ring-line">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-medium">{def.label}</p>
          <p className="text-sm text-muted">{def.kind === 'toggle' ? 'Today' : `${def.lowerIsBetter ? 'Aim for under' : 'Aim for'} ${fmt(def.target, def)} ${def.unit}`}</p>
        </div>
        {def.kind === 'toggle' ? (
          <Toggle checked={v === 1} onChange={(on) => setHabit(def.id, today, on ? 1 : 0)} label={`${def.label} today`} />
        ) : (
          <div className="flex items-center gap-2">
            <button aria-label={`Less ${def.label}`} onClick={() => setHabit(def.id, today, Math.max(0, v - def.step))} className="grid size-11 place-items-center rounded-control bg-surface-2"><IconMinus width={20} height={20} /></button>
            <output aria-live="polite" aria-label={`${def.label}: ${fmt(v, def)} ${def.unit}`} className={cx('tnum min-w-16 text-center font-display text-xl font-semibold', met && 'text-accent-text')}>{fmt(v, def)}</output>
            <button aria-label={`More ${def.label}`} onClick={() => setHabit(def.id, today, Math.min(def.max, v + def.step))} className="grid size-11 place-items-center rounded-control bg-surface-2"><IconPlus width={20} height={20} /></button>
          </div>
        )}
      </div>
      <div className="mt-3 flex gap-1.5" aria-label={`Last 7 days: target met on ${week.filter((w) => metTarget(def, w)).length} days`}>
        {week.map((w, i) => (
          <span key={i} aria-hidden className={cx('h-1.5 flex-1 rounded-full', metTarget(def, w) ? 'bg-sun-arc' : w != null ? 'bg-line' : 'bg-surface-2')} />
        ))}
      </div>
    </li>
  )
}

export function HabitsScreen() {
  const today = todayKey()
  const toast = useToast()
  const [syncing, setSyncing] = useState(false)
  const from = addDays(today, -6)
  const logs = useLiveQuery(() => db.habitLogs.where('date').aboveOrEqual(from).toArray(), [from])
  const map = new Map(logs?.map((l) => [l.id, l.value]))
  const days = [...Array(7).keys()].map((i) => addDays(from, i))
  const synced = logs?.some((l) => l.source === 'health_mock' && l.date === today)
  return (
    <div className="pb-10">
      <TopBar title="Habits" />
      <p className="text-muted">Quick taps, no pressure. Bars show the last 7 days, today on the right.</p>
      <ul className="mt-4 space-y-2">
        {HABITS.map((def) => <HabitCard key={def.id} def={def} today={today} value={map.get(logId(def.id, today))} week={days.map((d) => map.get(logId(def.id, d)))} />)}
      </ul>
      <div className="mt-6 rounded-card border border-dashed border-line p-4">
        <p className="font-medium">Health sync</p>
        <p className="mt-1 text-sm text-muted">Demo only: fills in steps and sleep with simulated numbers. No health app or device is connected.</p>
        <Button variant="secondary" block className="mt-3" disabled={syncing} onClick={async () => {
          setSyncing(true)
          const n = await mockHealthSync(today)
          setSyncing(false)
          toast('Synced (simulated)', `${n} values added for the last 7 days`)
        }}>{syncing ? 'Syncing…' : synced ? 'Sync again' : 'Sync steps and sleep'}</Button>
      </div>
      <p className="mt-4 text-xs text-muted">Today is {fromKey(today).toLocaleDateString('en-IN', { weekday: 'long' })}. Habits are separate from your three daily steps and don&rsquo;t affect your streak.</p>
    </div>
  )
}
