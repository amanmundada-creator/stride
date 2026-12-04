import { useState } from 'react'
import { useProfile } from '../db/hooks'
import { Button } from '../ui/Button'
import { Field } from '../ui/Field'
import { IconLock } from '../ui/icons'
import { unlockWith } from './crypto'
import { keyStore } from './keyStore'

export function UnlockForm({ compact }: { compact?: boolean }) {
  const profile = useProfile()
  const [pass, setPass] = useState('')
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  return (
    <form
      className="space-y-4"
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
        <div className="flex flex-col items-center pt-10 pb-4 text-center">
          <div className="grid size-16 place-items-center rounded-full bg-surface-2 text-accent-text"><IconLock width={30} height={30} /></div>
          <h1 className="mt-5 font-journal text-3xl">Your journal is locked</h1>
          <p className="mt-2 text-muted">Only you can read this.</p>
        </div>
      )}
      <Field label="Passphrase" type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} error={error} autoFocus />
      {profile?.demo && <p className="text-sm text-muted">Demo passphrase: <code className="rounded bg-surface-2 px-1.5 py-0.5 text-ink">demo-stride</code></p>}
      <Button type="submit" block disabled={busy || !pass}>{busy ? 'Unlocking…' : 'Unlock'}</Button>
    </form>
  )
}
