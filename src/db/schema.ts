import Dexie, { type EntityTable } from 'dexie'
import type { DailyGoal, DateKey, Milestone, MoodEntry, YearlyGoal } from '../shared/types'
import type { JournalRecord } from '../journal/types'
import type { CryptoMeta } from '../journal/crypto'

export type ThemePref = 'system' | 'light' | 'dark'

export interface Reminder {
  id: string
  kind: 'morning' | 'evening'
  label: string
  time: string // HH:MM, local
  enabled: boolean
}

export interface Profile {
  id: 'me'
  name: string
  age: number
  createdAt: number
  onboarded: boolean
  demo: boolean
  aiMayReadMood: boolean
  lockAfterMinutes: number
  reminders: Reminder[]
  cryptoMeta: CryptoMeta
}

export interface ReminderFire {
  id: string // `${reminderId}:${date}`
  reminderId: string
  date: DateKey
  firedAt: number
  dismissed: boolean
}

export class StrideDB extends Dexie {
  profile!: EntityTable<Profile, 'id'>
  yearlyGoals!: EntityTable<YearlyGoal, 'id'>
  milestones!: EntityTable<Milestone, 'id'>
  dailyGoals!: EntityTable<DailyGoal, 'id'>
  journalEntries!: EntityTable<JournalRecord, 'id'>
  moods!: EntityTable<MoodEntry, 'id'>
  reminderFires!: EntityTable<ReminderFire, 'id'>

  constructor(name = 'stride') {
    super(name)
    this.version(1).stores({
      profile: 'id',
      yearlyGoals: 'id, category, createdAt',
      milestones: 'id, goalId, [goalId+monthIndex]',
      dailyGoals: 'id, date, yearlyGoalId, [date+order]',
      journalEntries: 'id, date, updatedAt',
      moods: 'id, &date',
      reminderFires: 'id, date',
    })
  }
}

export const db = new StrideDB()

export const getProfile = () => db.profile.get('me')
