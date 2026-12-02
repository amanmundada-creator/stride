import type { JournalEntry } from './types'

/** Runs on decrypted entries held in memory. Nothing is indexed or written to disk. */
export function searchEntries(entries: JournalEntry[], query: string): JournalEntry[] {
  const terms = query.toLowerCase().normalize('NFKC').split(/\s+/).filter(Boolean)
  if (!terms.length) return entries
  return entries.filter((e) => {
    const hay = [e.body, e.prompts?.wentWell, e.prompts?.drained].filter(Boolean).join('\n').toLowerCase().normalize('NFKC')
    return terms.every((t) => hay.includes(t))
  })
}

/** Splits text into parts so matches can be highlighted. */
export function highlightParts(text: string, query: string): { text: string; match: boolean }[] {
  const terms = query.split(/\s+/).filter(Boolean).map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  if (!terms.length) return [{ text, match: false }]
  const split = new RegExp(`(${terms.join('|')})`, 'gi')
  const whole = new RegExp(`^(${terms.join('|')})$`, 'i')
  return text.split(split).filter((p) => p !== '').map((p) => ({ text: p, match: whole.test(p) }))
}

/** A short window of text around the first match, for list previews. */
export function snippet(text: string, query: string, radius = 70): string {
  const t = query.split(/\s+/).filter(Boolean)[0]?.toLowerCase()
  const i = t ? text.toLowerCase().indexOf(t) : -1
  if (i < 0) return text
  const start = Math.max(0, i - radius)
  return (start > 0 ? '\u2026' : '') + text.slice(start, i + t!.length + radius) + (i + radius < text.length ? '\u2026' : '')
}
