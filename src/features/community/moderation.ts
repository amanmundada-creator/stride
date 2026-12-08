// On-device checks for messages typed into helper rooms. Rule-based and
// deliberately cautious: a self-harm match surfaces support right away.

import { SELF_HARM } from '../../ai/crisis'

// Common English and Hinglish swear words. Word boundaries avoid catching innocent words.
const PROFANITY = /\b(fuck\w*|f\*+k|shit\w*|bitch\w*|bastard|asshole|dickhead|cunt|motherfucker|chutiya\w*|bhenchod|behenchod|madarchod|gandu|harami|bhosdi\w*|lund|randi|saala\s+kutta)\b/i

// Attempts to move a chat elsewhere or share contact details.
const OFF_PLATFORM = /\b(whats\s?app|insta(gram)?|snap(chat)?|telegram|discord|dm\s+me|text\s+me|call\s+me|my\s+number|phone\s+number|e-?mail\s+me)\b|(\+91[\s-]?)?\b[6-9]\d{9}\b|[\w.+-]+@[\w-]+\.[\w.]+/i

export type ModerationResult =
  | { kind: 'ok' }
  | { kind: 'self_harm' }
  | { kind: 'profanity' }
  | { kind: 'contact' }

export function moderate(text: string): ModerationResult {
  const t = text.normalize('NFKC')
  if (SELF_HARM.some((re) => re.test(t))) return { kind: 'self_harm' }
  if (PROFANITY.test(t)) return { kind: 'profanity' }
  if (OFF_PLATFORM.test(t)) return { kind: 'contact' }
  return { kind: 'ok' }
}
