// Weekly review reflections are private, so they're encrypted with the journal
// key exactly like journal entries, and live in the journal module.
import { db } from '../db/schema'
import { decryptText, encryptText } from './crypto'
import { keyStore } from './keyStore'

export interface ReviewContent { worked: string; change: string }

export async function saveReview(weekKey: string, content: ReviewContent, key = keyStore.get()) {
  if (!key) throw new Error('Journal is locked')
  const sealed = await encryptText(key, JSON.stringify(content))
  const existing = await db.weeklyReviews.get(weekKey)
  const now = Date.now()
  await db.weeklyReviews.put({ id: weekKey, weekKey, createdAt: existing?.createdAt ?? now, updatedAt: now, iv: sealed.iv, ciphertext: sealed.ciphertext })
}

export async function loadReview(weekKey: string, key = keyStore.get()): Promise<ReviewContent | null> {
  if (!key) throw new Error('Journal is locked')
  const rec = await db.weeklyReviews.get(weekKey)
  return rec ? (JSON.parse(await decryptText(key, rec)) as ReviewContent) : null
}
