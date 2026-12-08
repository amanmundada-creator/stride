import Dexie, { type EntityTable } from 'dexie'
import type { DailyGoal, DateKey, Milestone, MoodEntry, YearlyGoal } from '../shared/types'
import type { JournalRecord } from '../journal/types'
import type { CryptoMeta } from '../journal/crypto'
import type { Suggestion } from '../ai/types'
import type { TestStats } from '../features/testmode/types'

export type ThemePref = 'system' | 'light' | 'dark'

export interface Reminder {
  id: string
  kind: 'morning' | 'evening' | 'custom'
  label: string
  time: string // HH:MM, local
  enabled: boolean
  /** Days it repeats on, 0 = Monday. Missing means every day. */
  days?: number[]
}

export interface Partner { name: string; code: string; connectedAt: number }

export interface Profile {
  id: 'me'
  name: string
  age: number
  createdAt: number
  onboarded: boolean
  demo: boolean
  lockAfterMinutes: number
  reminders: Reminder[]
  cryptoMeta: CryptoMeta
  inviteCode?: string
  partner?: Partner
  blockedUsers?: string[]
  /** AI coach (Claude) for coach notes and the chat. Missing means on. */
  aiCoach?: boolean
  /** Send step photos to the server for a Claude check. Missing means off: the student opts in. */
  photoCheck?: boolean
  /** A ring sky unlocked with photo streaks; missing means the time-of-day sky. */
  ringSky?: string
}

export interface RoutineItem { id: string; label: string; minutes: number }
export interface Routine { id: 'morning' | 'evening'; items: RoutineItem[] }
export interface RoutineRun { id: string; date: DateKey; kind: 'morning' | 'evening'; doneItemIds: string[]; completedAt?: number }

export type HabitId = 'water' | 'steps' | 'sleep' | 'no_sugar' | 'screen'
export interface HabitLog { id: string; habit: HabitId; date: DateKey; value: number; source: 'manual' | 'health_mock' }

export interface FocusSession { id: string; date: DateKey; minutes: number; dailyGoalId?: string; at: number }

/** Sunday review. The reflection text is encrypted with the journal key, like journal entries. */
export interface WeeklyReviewRecord { id: string; weekKey: string; createdAt: number; updatedAt: number; iv: Uint8Array<ArrayBuffer>; ciphertext: ArrayBuffer }

/** Proof photo for a completed step. The image itself lives in photoBlobs so lists stay light. */
export interface StepPhoto {
  id: string
  stepId: string
  date: DateKey
  takenAt: number
  /** unchecked: camera-only rules (counts). matched / not_matched: the opt-in Claude check ran. */
  check: 'unchecked' | 'checking' | 'matched' | 'not_matched'
  reason?: string
}
export interface PhotoBlob { id: string; image: ArrayBuffer }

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
  /** Test mode only. Written exclusively by features/testmode/testStats.ts. */
  testStats!: EntityTable<TestStats, 'id'>
  stepPhotos!: EntityTable<StepPhoto, 'id'>
  photoBlobs!: EntityTable<PhotoBlob, 'id'>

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
    this.version(4).stores({ testStats: 'id' })
    this.version(5).stores({ stepPhotos: 'id, stepId, date', photoBlobs: 'id' })
  }
}

export const db = new StrideDB()

export const getProfile = () => db.profile.get('me')
