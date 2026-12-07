import { useEffect, useId, useState, type ReactNode } from 'react'
import type { DateKey } from '../shared/types'
import { formatLong } from '../shared/dates'
import { Button } from '../ui/Button'
import { IconLock } from '../ui/icons'
import { decryptRecord, entryForDate, saveEntry } from './repo'
import type { JournalContent } from './types'
import { useUnlocked } from './useUnlocked'
import { UnlockForm } from './Unlock'

export function PrivateHeader() {
  return (
    <p className="flex items-center gap-2 text-sm text-muted">
      <IconLock width={16} height={16} className="text-accent-text" /> Only you can read this.
    </p>
  )
}

const quietArea = 'w-full resize-none rounded-card bg-quiet p-5 font-journal text-lg leading-relaxed text-ink ring-1 ring-line placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-line'

function PromptField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-2 block font-journal text-lg">{label}</label>
      <textarea id={id} rows={3} value={value} onChange={(e) => onChange(e.target.value)} className={quietArea} />
    </div>
  )
}

/**
 * Writes or edits the entry for one date. Plaintext only ever exists in this
 * component's state and is dropped when the journal locks.
 */
export function JournalEditor({ date, onSaved, onSkip, saveLabel = 'Save', above }: {
  date: DateKey; onSaved: () => void; onSkip?: () => void; saveLabel?: string; above?: ReactNode
}) {
  const unlocked = useUnlocked()
  const id = useId()
  const [body, setBody] = useState('')
  const [wentWell, setWentWell] = useState('')
  const [drained, setDrained] = useState('')
  const [showPrompts, setShowPrompts] = useState(false)
  const [entryId, setEntryId] = useState<string>()
  const [loaded, setLoaded] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!unlocked) {
      setBody(''); setWentWell(''); setDrained(''); setLoaded(false)
      return
    }
    let live = true
    void (async () => {
      const rec = await entryForDate(date)
      if (rec && live) {
        const e = await decryptRecord(rec)
        setBody(e.body)
        setWentWell(e.prompts?.wentWell ?? '')
        setDrained(e.prompts?.drained ?? '')
        setShowPrompts(!!(e.prompts?.wentWell || e.prompts?.drained))
        setEntryId(e.id)
      }
      if (live) setLoaded(true)
    })()
    return () => { live = false }
  }, [date, unlocked])

  if (!unlocked) {
    return (
      <div className="space-y-6">
        <PrivateHeader />
        <h2 className="font-sans text-2xl font-semibold">Unlock to write</h2>
        <UnlockForm compact />
        {onSkip && <Button variant="ghost" block onClick={onSkip}>Skip the journal tonight</Button>}
      </div>
    )
  }

  const hasText = !!(body.trim() || wentWell.trim() || drained.trim())

  return (
    <form
      className="flex flex-1 flex-col"
      onSubmit={async (e) => {
        e.preventDefault()
        if (!hasText) return
        setBusy(true)
        const content: JournalContent = { body: body.trim() }
        if (wentWell.trim() || drained.trim()) content.prompts = { wentWell: wentWell.trim() || undefined, drained: drained.trim() || undefined }
        await saveEntry(date, content, entryId)
        setBusy(false)
        onSaved()
      }}
    >
      <PrivateHeader />
      {above && <div className="mt-5">{above}</div>}
      <label htmlFor={id} className="mt-6 block font-journal text-2xl leading-tight">How was today?</label>
      <p className="mt-1 text-sm text-muted">{formatLong(date)}</p>
      <textarea
        id={id}
        value={body}
        onChange={(e) => setBody(e.target.value)}
        disabled={!loaded}
        placeholder="Write anything. Nobody else will see it."
        className={`mt-5 min-h-[34dvh] flex-1 ${quietArea}`}
      />
      {showPrompts ? (
        <div className="fade-in mt-5 space-y-5">
          <PromptField label="What went well?" value={wentWell} onChange={setWentWell} />
          <PromptField label="What drained you?" value={drained} onChange={setDrained} />
        </div>
      ) : (
        <button type="button" onClick={() => setShowPrompts(true)} className="mt-3 self-start rounded-full px-1 py-2 text-sm font-medium text-accent-text">
          Stuck? Try a prompt
        </button>
      )}
      <div className="mt-5 space-y-2">
        <Button type="submit" block disabled={busy || !hasText}>{busy ? 'Encrypting…' : saveLabel}</Button>
        {onSkip && <Button variant="ghost" block onClick={onSkip}>Skip the journal tonight</Button>}
      </div>
    </form>
  )
}
