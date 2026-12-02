// Picks the coach implementation. Set VITE_COACH_ENDPOINT to your proxy URL to
// use the real LLM adapter; without it the app uses the rule-based MockCoach.
import { LlmCoach } from '../../ai/llmCoach'
import { MockCoach } from '../../ai/mockCoach'
import type { AiCoach } from '../../ai/types'

let instance: AiCoach | null = null

export function getCoach(): AiCoach {
  if (!instance) {
    const endpoint = import.meta.env.VITE_COACH_ENDPOINT as string | undefined
    instance = endpoint ? new LlmCoach({ endpoint }) : new MockCoach()
  }
  return instance
}
