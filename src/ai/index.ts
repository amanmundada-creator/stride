// The AI layer. It may import only from src/ai and src/shared. ESLint and
// tsconfig.ai.json (noResolve) both enforce this, and src/ai/isolation.test.ts
// proves no journal text can reach it.
export type { AiCoach, DayDraft, CoachInput, CoachPreferences, DailySuggestion, GoalPlan, Suggestion, SuggestionKind, SuggestionPayload } from './types'
export { MockCoach } from './mockCoach'
export { COACH_SYSTEM_PROMPT, buildCoachUserMessage, finalizeCoachNote, isStruggling, ruleBasedNote, validateSummary, type CoachPurpose, type CoachSummary } from './coachNote'
export { checkGoalSafety, isSafeCoachText, type SafetyResult } from './guardrails'
export { describePatterns, type PatternInsight } from './patterns'
