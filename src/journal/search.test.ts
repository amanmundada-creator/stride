import { describe, expect, it } from 'vitest'
import { highlightParts, searchEntries, snippet } from './search'
import type { JournalEntry } from './types'

const e = (id: string, body: string, prompts?: JournalEntry['prompts']): JournalEntry => ({ id, date: '2026-12-01', createdAt: 0, updatedAt: 0, body, prompts })
const entries = [
  e('1', 'Ran 2 km without stopping today'),
  e('2', 'Chemistry test was rough', { drained: 'Comparing marks in the group chat' }),
  e('3', 'Practised guitar. आज अच्छा लगा'),
]

describe('journal search', () => {
  it('matches body text, case-insensitively', () => {
    expect(searchEntries(entries, 'RAN').map((x) => x.id)).toEqual(['1'])
  })
  it('matches prompt answers too', () => {
    expect(searchEntries(entries, 'group chat').map((x) => x.id)).toEqual(['2'])
  })
  it('requires every word', () => {
    expect(searchEntries(entries, 'chemistry stopping')).toEqual([])
  })
  it('works with Hindi text', () => {
    expect(searchEntries(entries, 'अच्छा').map((x) => x.id)).toEqual(['3'])
  })
  it('returns everything for an empty query', () => {
    expect(searchEntries(entries, '   ')).toHaveLength(3)
  })
  it('highlights matches without breaking on regex characters', () => {
    expect(highlightParts('Score (90%) maybe', '(90%)')).toEqual([{ text: 'Score ', match: false }, { text: '(90%)', match: true }, { text: ' maybe', match: false }])
  })
  it('makes a snippet around the match', () => {
    expect(snippet('a'.repeat(200) + 'needle' + 'b'.repeat(200), 'needle', 10)).toBe('…aaaaaaaaaaneedlebbbbbbbbbb…')
  })
})
