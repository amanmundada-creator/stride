import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { decryptRecord, loadEntry } from '../../journal/repo'
import { keyStore } from '../../journal/keyStore'
import { useUnlocked } from '../../journal/useUnlocked'
import { UnlockForm } from '../../journal/Unlock'
import { JournalEditor, PrivateHeader } from '../../journal/JournalEditor'
import type { JournalEntry } from '../../journal/types'
import { formatLong, formatShort, todayKey } from '../../shared/dates'
import { TopBar } from '../../ui/TopBar'
import { IconLock, IconPlus } from '../../ui/icons'

function QuietShell({ children }: { children: React.ReactNode }) {
  return <div className="-mx-5 min-h-dvh bg-quiet px-5">{children}</div>
}

export function JournalHome() {
  const unlocked = useUnlocked()
  const records = useLiveQuery(() => db.journalEntries.orderBy('date').reverse().toArray(), [])
  const [entries, setEntries] = useState<JournalEntry[]>([])

  useEffect(() => {
    if (!unlocked || !records) { setEntries([]); return }
    let live = true
    void Promise.all(records.map((r) => decryptRecord(r))).then((e) => live && setEntries(e))
    return () => { live = false }
  }, [unlocked, records])

  if (!unlocked) return <QuietShell><UnlockForm /></QuietShell>

  const hasToday = records?.some((r) => r.date === todayKey())
  return (
    <QuietShell>
      <header className="flex items-end justify-between pt-8 pb-2">
        <h1 className="font-serif text-4xl">Journal</h1>
        <button onClick={() => keyStore.lock()} className="flex h-12 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted hoverable" aria-label="Lock journal now">
          <IconLock width={18} height={18} /> Lock
        </button>
      </header>
      <PrivateHeader />
      <Link to={`/journal/write?date=${todayKey()}`} className="mt-6 flex items-center gap-3 rounded-[20px] bg-surface p-5 ring-1 ring-line hoverable">
        <IconPlus className="text-accent-text" />
        <span className="font-serif text-xl">{hasToday ? 'Keep writing today’s entry' : 'Write today’s entry'}</span>
      </Link>
      <ul className="mt-6 divide-y divide-line">
        {entries.map((e) => (
          <li key={e.id}>
            <Link to={`/journal/${e.id}`} className="block py-4">
              <p className="text-sm text-muted">{formatShort(e.date)}</p>
              <p className="line-clamp-2 font-serif text-[18px] leading-snug">{e.body}</p>
            </Link>
          </li>
        ))}
      </ul>
      {records && records.length === 0 && <p className="mt-8 text-center text-muted">Your first entry will show up here.</p>}
    </QuietShell>
  )
}

export function JournalWrite() {
  const [params] = useSearchParams()
  const nav = useNavigate()
  const date = params.get('date') ?? todayKey()
  return (
    <QuietShell>
      <div className="flex min-h-dvh flex-col pb-8">
        <TopBar quiet />
        <JournalEditor date={date} onSaved={() => nav('/journal', { replace: true })} />
      </div>
    </QuietShell>
  )
}

export function JournalRead() {
  const { id } = useParams()
  const unlocked = useUnlocked()
  const [entry, setEntry] = useState<JournalEntry | null>(null)
  useEffect(() => {
    if (!unlocked || !id) { setEntry(null); return }
    void loadEntry(id).then(setEntry)
  }, [id, unlocked])
  if (!unlocked) return <QuietShell><TopBar quiet /><UnlockForm /></QuietShell>
  return (
    <QuietShell>
      <TopBar quiet right={entry && <Link to={`/journal/write?date=${entry.date}`} className="flex h-12 items-center px-4 font-medium text-accent-text">Edit</Link>} />
      <PrivateHeader />
      {entry && (
        <article className="fade-in pb-16">
          <h1 className="mt-4 font-serif text-3xl">{formatLong(entry.date)}</h1>
          <p className="mt-6 font-serif text-[19px] leading-relaxed whitespace-pre-wrap">{entry.body}</p>
        </article>
      )}
    </QuietShell>
  )
}
