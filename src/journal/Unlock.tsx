import { useState } from 'react'
import { useProfile } from '../db/hooks'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { IllustrationJournal } from '../ui/Illustrations'
import { unlockWith } from './crypto'
import { keyStore } from './keyStore'

export function UnlockForm({ compact }: { compact?: boolean }) {
  const profile = useProfile()
  const [pass, setPass] = useState('')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  return (
    <form
      className={compact ? 'space-y-4' : 'mx-auto max-w-[400px] space-y-4 pb-10'}
      onSubmit={async (e) => {
        e.preventDefault()
        if (!profile || !pass) return
        setBusy(true)
        setError(undefined)
        const key = await unlockWith(pass, profile.cryptoMeta)
        setBusy(false)
        if (key) { setPass(''); keyStore.set(key) }
        else setError('That’s not it. Take a breath and try again.')
      }}
    >
      {!compact && (
        <div className="flex flex-col items-center pt-10 pb-2 text-center md:pt-16">
          <IllustrationJournal className="h-32 w-48" />
          <h1 className="mt-4 font-sans text-2xl font-semibold">Your journal is locked</h1>
          <p className="mt-1.5 max-w-[30ch] text-muted">Only you can read it. Enter your passphrase to open it on this device.</p>
        </div>
      )}
      <Field label="Passphrase" type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} error={error} autoFocus />
      {profile?.demo && <p className="text-sm text-muted">Demo passphrase: <code className="rounded bg-surface-2 px-1.5 py-0.5 text-ink">demo-stride</code></p>}
      <Button type="submit" block disabled={busy || !pass}>{busy ? 'Unlocking…' : 'Unlock'}</Button>
    </form>
  )
}
