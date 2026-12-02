// The AI layer. It may import only from src/ai and src/shared. ESLint and
// tsconfig.ai.json (noResolve) both enforce this, and src/ai/isolation.test.ts
// proves no journal text can reach it.
export type { AiCoach, DayDraft, CoachInput, CoachPreferences, DailySuggestion, GoalPlan, Suggestion, SuggestionKind, SuggestionPayload } from './types'
export { MockCoach } from './mockCoach'
export { LlmCoach, type LlmCoachOptions } from './llmCoach'
export { checkGoalSafety, isSafeCoachText, type SafetyResult } from './guardrails'
