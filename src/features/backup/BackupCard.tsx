import { useState } from 'react'
import { downloadText } from '../../db/exportData'
import { keyStore } from '../../journal/keyStore'
import { todayKey } from '../../shared/dates'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import { Field } from '../../ui/Field'
import { useToast } from '../../ui/Toast'
import { createBackup, restoreBackup } from './backup'

export function BackupCard() {
  const toast = useToast()
  const [mode, setMode] = useState<'idle' | 'backup' | 'restore'>('idle')
  const [pass, setPass] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string>()
  const [busy, setBusy] = useState(false)
  const [understood, setUnderstood] = useState(false)
  const reset = () => { setMode('idle'); setPass(''); setFile(null); setError(undefined); setUnderstood(false) }

  return (
    <Card>
      <p className="font-medium">Back up and restore</p>
      <p className="mt-1 text-sm text-muted">New phone, or clearing your browser? A backup keeps your goals, steps, journal and test progress in one file, locked with your journal passphrase.</p>
      {mode === 'idle' && (
        <div className="mt-4 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={() => setMode('backup')}>Back up</Button>
          <Button variant="secondary" onClick={() => setMode('restore')}>Restore</Button>
        </div>
      )}
      {mode !== 'idle' && (
        <form className="mt-4 space-y-3" onSubmit={async (e) => {
          e.preventDefault()
          setBusy(true); setError(undefined)
          try {
            if (mode === 'backup') {
              downloadText(`stride-backup-${todayKey()}.json`, await createBackup(pass))
              toast('Backup saved', 'Encrypted with your passphrase')
            } else {
              if (!file) return
              await restoreBackup(await file.text(), pass)
              keyStore.lock()
              toast('Backup restored', 'Unlock your journal with the same passphrase')
            }
            reset()
          } catch (err) {
            setError((err as Error).message === 'not-a-backup' ? 'That file isn’t a Stride backup.' : 'That passphrase doesn’t match.')
          } finally { setBusy(false) }
        }}>
          {mode === 'backup' && (
            <p className="rounded-control bg-surface-2 p-3 text-sm"><strong>This is not your test summary.</strong> It holds everything, including your journal (encrypted). Don&rsquo;t send it to anyone. Keep it somewhere only you can reach, like your own cloud drive.</p>
          )}
          {mode === 'restore' && (
            <>
              <div role="alert" className="rounded-control p-3 text-sm text-danger ring-1 ring-danger/40">
                <p><strong>Restoring replaces everything on this device</strong> with the backup: goals, steps, journal and test progress. Anything added since the backup was made will be lost.</p>
                <p className="mt-1.5">You&rsquo;ll need the passphrase you used when you made the backup.</p>
              </div>
              <label className="block text-sm font-medium">Backup file
                <input type="file" accept="application/json,.json" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-2 block w-full text-sm text-muted file:mr-3 file:h-11 file:rounded-control file:border-0 file:bg-surface-2 file:px-4 file:text-ink" />
              </label>
            </>
          )}
          <Field label="Journal passphrase" type="password" autoComplete="current-password" value={pass} onChange={(e) => setPass(e.target.value)} error={error} />
          {mode === 'restore' && (
            <label className="flex min-h-11 items-start gap-3 text-sm">
              <input type="checkbox" checked={understood} onChange={(e) => setUnderstood(e.target.checked)} className="mt-0.5 size-5 shrink-0" />
              <span>I understand this replaces everything on this device.</span>
            </label>
          )}
          <div className="flex gap-2">
            <Button variant="ghost" block onClick={reset}>Cancel</Button>
            <Button type="submit" block disabled={busy || !pass || (mode === 'restore' && (!file || !understood))}>{busy ? 'Working…' : mode === 'backup' ? 'Download backup' : 'Replace and restore'}</Button>
          </div>
        </form>
      )}
    </Card>
  )
}
