import { describe, expect, it } from 'vitest'
import { deliveryMode, dueReminders, nextOccurrences, onDay } from './reminders'
import type { Reminder } from '../../db/schema'

// 2026-12-02 is a Wednesday.
const at = (d: string, hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); const x = new Date(d + 'T00:00:00'); x.setHours(h!, m!); return x }
const morning: Reminder = { id: 'm', kind: 'morning', label: 'Morning', time: '07:30', enabled: true }
const study: Reminder = { id: 's', kind: 'custom', label: 'Study', time: '17:00', enabled: true, days: [0, 1, 2, 3, 4] }

describe('reminders', () => {
  it('fires from its time for 3 hours, once a day', () => {
    expect(dueReminders([morning], new Set(), at('2026-12-02', '07:29'))).toHaveLength(0)
    expect(dueReminders([morning], new Set(), at('2026-12-02', '07:30'))).toHaveLength(1)
    expect(dueReminders([morning], new Set(), at('2026-12-02', '10:31'))).toHaveLength(0)
    expect(dueReminders([morning], new Set(['m:2026-12-02']), at('2026-12-02', '08:00'))).toHaveLength(0)
  })

  it('respects chosen days', () => {
    expect(onDay(study, new Date('2026-12-02T12:00:00'))).toBe(true) // Wednesday
    expect(onDay(study, new Date('2026-12-05T12:00:00'))).toBe(false) // Saturday
    expect(dueReminders([study], new Set(), at('2026-12-05', '17:10'))).toHaveLength(0)
    expect(dueReminders([study], new Set(), at('2026-12-04', '17:10'))).toHaveLength(1)
  })

  it('skips disabled reminders', () => {
    expect(dueReminders([{ ...morning, enabled: false }], new Set(), at('2026-12-02', '08:00'))).toHaveLength(0)
  })

  it('lists the next week of occurrences in order, skipping past times and off days', () => {
    const next = nextOccurrences([morning, study], at('2026-12-02', '12:00'), 7)
    expect(next[0]!.reminder.id).toBe('s') // today 17:00 comes first
    expect(next[0]!.date).toBe('2026-12-02')
    expect(next.every((o) => o.at.getTime() > at('2026-12-02', '12:00').getTime())).toBe(true)
    expect(next.filter((o) => o.reminder.id === 's').map((o) => o.date)).not.toContain('2026-12-05')
    for (let i = 1; i < next.length; i++) expect(next[i]!.at.getTime()).toBeGreaterThanOrEqual(next[i - 1]!.at.getTime())
  })

  it('falls back to in-app banners when notifications are unavailable', () => {
    expect(deliveryMode()).toBe('banners-only') // no Notification API in Node
  })
})
