import { db } from './schema'
import { toBase64 } from '../journal/crypto'
import { keyStore } from '../journal/keyStore'

const BINARY_KEYS = new Set(['iv', 'salt', 'ciphertext', 'image'])

/** JSON with binary fields written as { base64 }. */
export async function dumpTables(): Promise<Record<string, unknown[]>> {
  const out: Record<string, unknown[]> = {}
  for (const t of db.tables) out[t.name] = await t.toArray()
  return out
}

export const binaryReplacer = (_k: string, v: unknown) => (v instanceof ArrayBuffer || v instanceof Uint8Array ? { base64: toBase64(v) } : v)

export function fromBase64(b64: string): Uint8Array<ArrayBuffer> {
  const s = atob(b64)
  const out = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i)
  return out
}

/** Turns { base64 } back into binary: ciphertext as ArrayBuffer, iv and salt as Uint8Array. */
export const binaryReviver = (k: string, v: unknown) => {
  if (v && typeof v === 'object' && 'base64' in v && Object.keys(v).length === 1 && BINARY_KEYS.has(k)) {
    const bytes = fromBase64((v as { base64: string }).base64)
    return k === 'ciphertext' || k === 'image' ? bytes.buffer : bytes
  }
  return v
}

/** Everything we store, as readable JSON. Journal entries and reflections stay encrypted. */
export async function exportAll(): Promise<string> {
  return JSON.stringify({
    exportedAt: new Date().toISOString(),
    app: 'Stride',
    note: 'Journal entries and weekly reflections are encrypted with your passphrase (AES-GCM, PBKDF2-SHA256). The passphrase is not included.',
    tables: await dumpTables(),
  }, binaryReplacer, 2)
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
