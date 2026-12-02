import type { DateKey } from '../shared/types'

/** What is stored. Only the date is readable; everything the user wrote is inside ciphertext. */
export interface JournalRecord {
  id: string
  date: DateKey
  createdAt: number
  updatedAt: number
  iv: Uint8Array<ArrayBuffer>
  ciphertext: ArrayBuffer
}

/** What exists only in memory, after decrypting. */
export interface JournalContent {
  body: string
  prompts?: { wentWell?: string; drained?: string }
}

export interface JournalEntry extends JournalContent {
  id: string
  date: DateKey
  createdAt: number
  updatedAt: number
}
