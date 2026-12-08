import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { decryptRecord, loadEntry } from '../../journal/repo'
import { keyStore } from '../../journal/keyStore'
import { useUnlocked } from '../../journal/useUnlocked'
import { UnlockForm } from '../../journal/Unlock'
import { JournalEditor, PrivateHeader } from '../../journal/JournalEditor'
import type { JournalEntry } from '../../journal/types'
import { highlightParts, searchEntries, snippet } from '../../journal/search'
import { formatLong, formatShort, todayKey } from '../../shared/dates'
import { TopBar } from '../../ui/TopBar'
import { QuietBackdrop } from '../../ui/QuietBackdrop'
import { IconClose, IconLock, IconPlus } from '../../ui/icons'
import { IllustrationJournal } from '../../ui/Illustrations'

function QuietShell({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh lg:max-w-[720px]"><QuietBackdrop />{children}</div>
}

export function JournalHome() {
  const unlocked = useUnlocked()
  const records = useLiveQuery(() => db.journalEntries.orderBy('date').toArray().then((r) => r.reverse()), [])
  const [entries, setEntries] = useState<JournalEntry[]>([])
  const [query, setQuery] = useState('')
  const results = useMemo(() => searchEntries(entries, query), [entries, query])

  useEffect(() => {
    if (!unlocked || !records) { setEntries([]); setQuery(''); return }
    let live = true
    void Promise.all(records.map((r) => decryptRecord(r))).then((e) => live && setEntries(e))
    return () => { live = false }
  }, [unlocked, records])

  if (!unlocked) return <QuietShell><UnlockForm /></QuietShell>

  const hasToday = records?.some((r) => r.date === todayKey())
  return (
    <QuietShell>
      <header className="flex items-end justify-between pt-8 pb-2 md:pt-10 lg:pt-12">
        <h1 className="font-sans text-3xl font-semibold">Journal</h1>
        <button onClick={() => keyStore.lock()} className="flex h-12 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted hoverable" aria-label="Lock journal now">
          <IconLock width={18} height={18} /> Lock
        </button>
      </header>
      <PrivateHeader />
      <Link to={`/journal/write?date=${todayKey()}`} className="mt-6 flex items-center gap-3 rounded-card bg-surface p-5 ring-1 ring-line hoverable">
        <IconPlus className="text-accent-text" />
        <span className="text-lg font-medium">{hasToday ? 'Keep writing today’s entry' : 'Write today’s entry'}</span>
      </Link>
      {entries.length > 0 && (
        <div className="relative mt-6">
          <label htmlFor="journal-search" className="sr-only">Search your journal</label>
          <input
            id="journal-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your entries"
            autoComplete="off"
            className="h-12 w-full rounded-control bg-surface pr-12 pl-4 text-ink ring-1 ring-line placeholder:text-muted/70 focus:ring-2 focus:ring-accent focus:outline-none [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button aria-label="Clear search" onClick={() => setQuery('')} className="absolute top-0 right-0 grid size-12 place-items-center text-muted">
              <IconClose width={18} height={18} />
            </button>
          )}
          <p className="mt-2 text-xs text-muted">Search happens on this device, on unlocked entries only.</p>
        </div>
      )}
      {query && <p className="mt-4 text-sm text-muted" aria-live="polite">{results.length} {results.length === 1 ? 'entry' : 'entries'}</p>}
      <ul className="mt-2 divide-y divide-line">
        {results.map((e) => {
          const text = [e.body, e.prompts?.wentWell, e.prompts?.drained].filter(Boolean).join(' · ')
          return (
            <li key={e.id}>
              <Link to={`/journal/${e.id}`} className="block py-4">
                <p className="text-sm text-muted">{formatShort(e.date)}</p>
                <p className="line-clamp-2 font-journal text-lg leading-snug">
                  {highlightParts(query ? snippet(text, query) : text, query).map((p, i) =>
                    p.match ? <mark key={i} className="rounded bg-accent-soft px-0.5 text-ink">{p.text}</mark> : <span key={i}>{p.text}</span>,
                  )}
                </p>
              </Link>
            </li>
          )
        })}
      </ul>
      {query && results.length === 0 && <p className="mt-6 text-center text-muted">Nothing matches &ldquo;{query}&rdquo;.</p>}
      {records && records.length === 0 && (
        <div className="mt-10 flex flex-col items-center text-center">
          <IllustrationJournal className="h-28 w-44" />
          <p className="mt-3 font-medium">Your first entry will show up here</p>
          <p className="mt-1 max-w-[32ch] text-sm text-muted">A few lines a night is plenty. Only you can read them.</p>
        </div>
      )}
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
          <h1 className="mt-4 font-sans text-2xl font-semibold">{formatLong(entry.date)}</h1>
          {entry.body && <p className="mt-6 font-journal text-lg leading-relaxed whitespace-pre-wrap">{entry.body}</p>}
          {entry.prompts?.wentWell && (
            <section className="mt-8">
              <h2 className="text-sm font-medium text-muted">What went well</h2>
              <p className="mt-1 font-journal text-lg leading-relaxed whitespace-pre-wrap">{entry.prompts.wentWell}</p>
            </section>
          )}
          {entry.prompts?.drained && (
            <section className="mt-6">
              <h2 className="text-sm font-medium text-muted">What drained you</h2>
              <p className="mt-1 font-journal text-lg leading-relaxed whitespace-pre-wrap">{entry.prompts.drained}</p>
            </section>
          )}
        </article>
      )}
    </QuietShell>
  )
}
