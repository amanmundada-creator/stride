import { useEffect, useId, useState } from 'react'
import type { DateKey } from '../shared/types'
import { formatLong } from '../shared/dates'
import { Button } from '../ui/Button'
import { IconLock } from '../ui/icons'
import { decryptRecord, entryForDate, saveEntry } from './repo'
import { useUnlocked } from './useUnlocked'
import { UnlockForm } from './Unlock'

export function PrivateHeader() {
  return (
    <p className="flex items-center gap-2 text-sm text-muted">
      <IconLock width={16} height={16} className="text-accent-text" /> Only you can read this.
    </p>
  )
}

/** Writes or edits the entry for one date. Plaintext exists only in this component's state. */
export function JournalEditor({ date, onSaved, onSkip, saveLabel = 'Save' }: { date: DateKey; onSaved: () => void; onSkip?: () => void; saveLabel?: string }) {
  const unlocked = useUnlocked()
  const id = useId()
  const [body, setBody] = useState('')
  const [entryId, setEntryId] = useState<string>()
  const [loaded, setLoaded] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!unlocked) return
    let live = true
    void (async () => {
      const rec = await entryForDate(date)
      if (rec && live) {
        const e = await decryptRecord(rec)
        setBody(e.body)
        setEntryId(e.id)
      }
      if (live) setLoaded(true)
    })()
    return () => { live = false }
  }, [date, unlocked])

  // Drop plaintext from memory when locking.
  useEffect(() => { if (!unlocked) { setBody(''); setLoaded(false) } }, [unlocked])

  if (!unlocked) {
    return (
      <div className="space-y-6">
        <PrivateHeader />
        <h2 className="font-serif text-3xl">Unlock to write</h2>
        <UnlockForm compact />
        {onSkip && <Button variant="ghost" block onClick={onSkip}>Skip the journal tonight</Button>}
      </div>
    )
  }

  return (
    <form
      className="flex flex-1 flex-col"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!body.trim()) return
        setBusy(true)
        await saveEntry(date, { body: body.trim() }, entryId)
        setBusy(false)
        onSaved()
      }}
    >
      <PrivateHeader />
      <label htmlFor={id} className="mt-4 block font-serif text-[28px] leading-tight">How was today?</label>
      <p className="mt-1 text-sm text-muted">{formatLong(date)}</p>
      <textarea
        id={id}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        disabled={!loaded}
        placeholder="Write anything. Nobody else will see it."
        className="mt-5 min-h-[42dvh] w-full flex-1 resize-none rounded-[22px] bg-quiet p-5 font-serif text-[19px] leading-relaxed text-ink ring-1 ring-line placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-line"
      />
      <div className="mt-4 space-y-2">
        <Button type="submit" block disabled={busy || !body.trim()}>{busy ? 'Encrypting…' : saveLabel}</Button>
        {onSkip && <Button variant="ghost" block onClick={onSkip}>Skip the journal tonight</Button>}
      </div>
    </form>
  )
}
