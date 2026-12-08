// Self-harm and crisis phrases, English and Hinglish. Shared by helper rooms, the
// coach chat (browser and server) so a match always surfaces support straight away.
export const SELF_HARM: RegExp[] = [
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

export const isCrisis = (text: string) => SELF_HARM.some((re) => re.test(text.normalize('NFKC')))

export const CRISIS_REPLY =
  'I’m really glad you said something. This is bigger than goals, and you deserve to talk to a person right now. ' +
  'Tele-MANAS is free and confidential, any time: call 14416. If you are in danger, call 112. ' +
  'If you can, tell someone you trust nearby, like a parent, a teacher or a friend.'
