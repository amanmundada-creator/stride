// Photo proof check: does a photo plausibly show the daily step being done?
// Shared by the browser and the server; imports only src/ai and src/shared.
// Only sent when the student has switched the check on. The server keeps nothing.

export interface PhotoCheckRequest { step: string; image: string; mediaType: 'image/jpeg' }
export interface PhotoCheckResult { matches: boolean; reason: string }

/** Base64 characters, about 750 KB of JPEG. The browser downsizes to 1024px first, so real photos are far smaller. */
export const MAX_IMAGE_B64 = 1_000_000
export const MAX_PHOTO_BYTES = MAX_IMAGE_B64 + 4096

export function validatePhotoCheck(input: unknown): PhotoCheckRequest | null {
  if (!input || typeof input !== 'object') return null
  const o = input as Record<string, unknown>
  const step = typeof o.step === 'string' ? Array.from(o.step, (c) => (c.charCodeAt(0) < 32 ? ' ' : c)).join('').trim().slice(0, 80) : ''
  if (!step || o.mediaType !== 'image/jpeg' || typeof o.image !== 'string') return null
  if (!o.image.length || o.image.length > MAX_IMAGE_B64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(o.image)) return null
  return { step, image: o.image, mediaType: 'image/jpeg' }
}

export const PHOTO_CHECK_PROMPT = (step: string) => `A student is logging proof that they did today's step: "${step}".

Look at the photo and decide whether it plausibly shows this step being done or just done (for example the open book or notes for a study step, the instrument for a practice step, shoes on a road or a track for a run). Be fair, not strict: everyday, imperfect photos are fine. Say it doesn't match when the photo is unrelated to the step, is a photo of a screen showing a picture found online, or is blank or unreadable.

Reply with matches (true or false) and a reason: one short, friendly sentence (under 20 words) addressed to the student. Never describe people's faces or bodies.`

export const PHOTO_CHECK_SCHEMA = {
  type: 'object',
  properties: {
    matches: { type: 'boolean' },
    reason: { type: 'string' },
  },
  required: ['matches', 'reason'],
  additionalProperties: false,
} as const

export function parsePhotoCheck(text: string): PhotoCheckResult | null {
  try {
    const o = JSON.parse(text) as Record<string, unknown>
    if (typeof o.matches !== 'boolean' || typeof o.reason !== 'string') return null
    return { matches: o.matches, reason: o.reason.replace(/\s+/g, ' ').trim().slice(0, 160) }
  } catch {
    return null
  }
}
