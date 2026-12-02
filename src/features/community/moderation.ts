// On-device checks for messages typed into helper rooms. Rule-based and
// deliberately cautious: a self-harm match surfaces support right away.

const SELF_HARM: RegExp[] = [
  /\b(kill|hurt|harm|cut)\s+my\s*self\b/i,
  /\bsuicid\w*/i,
  /\bend\s+(my|it\s+all|my\s+life)\b/i,
  /\b(want|wanna|going)\s+to\s+die\b/i,
  /\bno\s+(reason|point)\s+(to|in)\s+(live|living)\b/i,
  /\bbetter\s+off\s+(dead|without\s+me)\b/i,
  /\bself[-\s]?harm\w*/i,
  /\b(don'?t|do\s+not)\s+want\s+to\s+(live|be\s+alive|wake\s+up)\b/i,
  /\b(marna|mar\s+jana)\s+(chahta|chahti|hai)\b/i,
  /\bjeena\s+nahi\b/i,
  /\b(khudkushi|aatmahatya|atmahatya)\b/i,
]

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
