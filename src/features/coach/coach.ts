// The rule-based coach: plans, weekly adjustments, daily ideas and week drafts.
// It runs on this device with no key. The written coach note comes from the
// Claude API through the server (see coachClient.ts), with this as the fallback.
import { MockCoach } from '../../ai/mockCoach'
import type { AiCoach } from '../../ai/types'

const coach: AiCoach = new MockCoach()
export const getCoach = (): AiCoach => coach
