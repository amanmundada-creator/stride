import Dexie, { type EntityTable } from 'dexie'
import type { DailyGoal, DateKey, Milestone, MoodEntry, YearlyGoal } from '../shared/types'
import type { JournalRecord } from '../journal/types'
import type { CryptoMeta } from '../journal/crypto'
import type { Suggestion } from '../ai/types'

export type ThemePref = 'system' | 'light' | 'dark'

export interface Reminder {
  id: string
  kind: 'morning' | 'evening'
  label: string
  time: string // HH:MM, local
  enabled: boolean
}

export type Subscription =
  | { plan: 'free' }
  | {
      plan: 'trial' | 'monthly' | 'yearly'
      method: 'upi_autopay' | 'upi_once'
      startedAt: number
      /** End of the current paid (or trial) period. */
      renewsAt: number
      autopay: boolean
      cancelledAt?: number
    }

export interface Partner { name: string; code: string; connectedAt: number }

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
  subscription?: Subscription
  inviteCode?: string
  partner?: Partner
  blockedUsers?: string[]
}

export interface RoutineItem { id: string; label: string; minutes: number }
export interface Routine { id: 'morning' | 'evening'; items: RoutineItem[] }
export interface RoutineRun { id: string; date: DateKey; kind: 'morning' | 'evening'; doneItemIds: string[]; completedAt?: number }

export type HabitId = 'water' | 'steps' | 'sleep' | 'no_sugar' | 'screen'
export interface HabitLog { id: string; habit: HabitId; date: DateKey; value: number; source: 'manual' | 'health_mock' }

export interface FocusSession { id: string; date: DateKey; minutes: number; dailyGoalId?: string; at: number }

/** Sunday review. The reflection text is encrypted with the journal key, like journal entries. */
export interface WeeklyReviewRecord { id: string; weekKey: string; createdAt: number; updatedAt: number; iv: Uint8Array<ArrayBuffer>; ciphertext: ArrayBuffer }

export interface ChatPost { id: string; roomId: string; author: string; text: string; at: number; helper?: boolean; mine?: boolean }

export interface ReminderFire {
  id: string // `${reminderId}:${date}`
  reminderId: string
  date: DateKey
  firedAt: number
  dismissed: boolean
}

export interface StoredSuggestion extends Suggestion {
  status: 'pending' | 'approved' | 'rejected'
  createdAt: number
  decidedAt?: number
}

export class StrideDB extends Dexie {
  profile!: EntityTable<Profile, 'id'>
  yearlyGoals!: EntityTable<YearlyGoal, 'id'>
  milestones!: EntityTable<Milestone, 'id'>
  dailyGoals!: EntityTable<DailyGoal, 'id'>
  journalEntries!: EntityTable<JournalRecord, 'id'>
  moods!: EntityTable<MoodEntry, 'id'>
  reminderFires!: EntityTable<ReminderFire, 'id'>
  suggestions!: EntityTable<StoredSuggestion, 'id'>
  routines!: EntityTable<Routine, 'id'>
  routineRuns!: EntityTable<RoutineRun, 'id'>
  habitLogs!: EntityTable<HabitLog, 'id'>
  focusSessions!: EntityTable<FocusSession, 'id'>
  weeklyReviews!: EntityTable<WeeklyReviewRecord, 'id'>
  chatPosts!: EntityTable<ChatPost, 'id'>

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
    this.version(2).stores({ suggestions: 'id, weekKey, status, kind' })
    this.version(3).stores({
      routines: 'id',
      routineRuns: 'id, date, kind',
      habitLogs: 'id, date, habit',
      focusSessions: 'id, date',
      weeklyReviews: 'id, weekKey',
      chatPosts: 'id, roomId, at',
    })
  }
}

export const db = new StrideDB()

export const getProfile = () => db.profile.get('me')
