import { db } from './schema'
import { toBase64 } from '../journal/crypto'
import { keyStore } from '../journal/keyStore'

/** Everything we store, as JSON. Journal entries stay encrypted in the export. */
export async function exportAll(): Promise<string> {
  const binary = (_k: string, v: unknown) => (v instanceof ArrayBuffer || v instanceof Uint8Array ? { base64: toBase64(v) } : v)
  const data = {
    exportedAt: new Date().toISOString(),
    app: 'Stride',
    note: 'Journal entries are encrypted with your passphrase (AES-GCM, PBKDF2-SHA256). The passphrase is not included.',
    profile: await db.profile.toArray(),
    yearlyGoals: await db.yearlyGoals.toArray(),
    milestones: await db.milestones.toArray(),
    dailyGoals: await db.dailyGoals.toArray(),
    moods: await db.moods.toArray(),
    journalEntries: await db.journalEntries.toArray(),
  }
  return JSON.stringify(data, binary, 2)
}

export function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function deleteEverything() {
  keyStore.lock()
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()))
  })
  Object.keys(localStorage).filter((k) => k.startsWith('stride.') && k !== 'stride.theme').forEach((k) => localStorage.removeItem(k))
}
