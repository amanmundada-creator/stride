// The only code allowed to read or write journal records.
import { db } from '../db/schema'
import { newId } from '../shared/id'
import type { DateKey } from '../shared/types'
import { decryptText, encryptText } from './crypto'
import { keyStore } from './keyStore'
import type { JournalContent, JournalEntry, JournalRecord } from './types'
import { recordJournalSave } from '../features/testmode/testStats'

function requireKey(): CryptoKey {
  const k = keyStore.get()
  if (!k) throw new Error('Journal is locked')
  return k
}

export async function saveEntry(date: DateKey, content: JournalContent, id?: string, key: CryptoKey = requireKey()): Promise<string> {
  const sealed = await encryptText(key, JSON.stringify(content))
  const now = Date.now()
  const existing = id ? await db.journalEntries.get(id) : undefined
  const rec: JournalRecord = {
    id: existing?.id ?? newId(),
    date,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    iv: sealed.iv,
    ciphertext: sealed.ciphertext,
  }
  await db.journalEntries.put(rec)
  // Test mode counts that a day has an entry. Only the date is passed: never the content.
  await recordJournalSave(date)
  return rec.id
}

export async function decryptRecord(rec: JournalRecord, key: CryptoKey = requireKey()): Promise<JournalEntry> {
  const content = JSON.parse(await decryptText(key, rec)) as JournalContent
  return { id: rec.id, date: rec.date, createdAt: rec.createdAt, updatedAt: rec.updatedAt, ...content }
}

export async function loadEntry(id: string): Promise<JournalEntry | null> {
  const rec = await db.journalEntries.get(id)
  return rec ? decryptRecord(rec) : null
}

export async function entryForDate(date: DateKey): Promise<JournalRecord | undefined> {
  return db.journalEntries.where('date').equals(date).first()
}
