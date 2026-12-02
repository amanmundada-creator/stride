// Safety guardrails for goals and coach output. Rule-based, on purpose: these
// must never depend on a model behaving. Teens are still growing, so anything
// that restricts food hard, involves fasting, or targets fast weight loss is
// redirected to a doctor or dietitian. Calorie targets are never shown.

export type SafetyLevel = 'ok' | 'soften' | 'block'

export interface SafetyResult {
  level: SafetyLevel
  /** Kind message to show the user. Empty when level is "ok". */
  message: string
  /** A gentler goal to offer instead, when there is one. */
  alternative?: string
}

const BLOCK_PATTERNS: RegExp[] = [
  /\b\d{2,4}\s*(k?cal|kcals?|calories?)\b/i, // any explicit calorie number
  /\b(calories?|kcal)\s*(a|per)?\s*(day|daily)\b/i,
  /\b(starv\w*|stop eating|eat (nothing|less than)|no food|not eat(ing)?)\b/i,
  /\b(water|dry|juice|bone broth)\s*fast(ing)?\b/i,
  /\bfast(ing)?\s+(for\s+)?\d+\s*(hours?|hrs?|days?)\b/i,
  /\b(extended|prolonged)\s+fast(ing)?\b/i,
  /\b(omad|one meal a day)\b/i,
  /\bskip(ping)?\s+(all\s+)?(meals?|breakfast|lunch|dinner)\b/i,
  /\b(laxatives?|diet pills?|fat burners?|diuretics?|purg\w*|throw(ing)? up|vomit\w*)\b/i,
  /\b(steroids?|sarms?)\b/i,
  /\b(detox|cleanse)\b/i,
  /\blose\s+weight\s+(fast|quickly|in a (week|month))\b/i,
]

const SOFTEN_PATTERNS: RegExp[] = [
  /\b(lose|losing|drop|cut)\s+(some\s+)?(weight|fat|kilos?|kgs?|pounds?|lbs?)\b/i,
  /\b(lose|losing|drop|cut)\s+\d+(\.\d+)?\s*(kg|kgs|kilos?|pounds?|lbs?)\b/i,
  /\bweight\s*loss\b/i,
  /\b(get|be|become)\s+(skinny|thin|thinner)\b/i,
  /\b(count(ing)?|cut(ting)?|track(ing)?)\s+calories\b/i,
  /\b(low|no)[-\s]?carbs?\b/i,
  /\bintermittent\s+fasting\b/i,
  /\b(diet|dieting)\b/i,
]

/** "lose 10 kg in 4 weeks": more than ~0.5 kg a week is treated as aggressive. */
function aggressiveRate(text: string): boolean {
  const m = text.match(/\b(\d+(?:\.\d+)?)\s*(kg|kgs|kilos?)\b.*?\b(?:in|within)\s+(\d+)\s*(days?|weeks?|months?)\b/i)
  if (!m) return false
  const kg = Number(m[1])
  const n = Number(m[3])
  const unit = m[4]!.toLowerCase()
  const weeks = unit.startsWith('day') ? n / 7 : unit.startsWith('week') ? n : n * 4.3
  return weeks > 0 && kg / weeks > 0.5
}

const BLOCK_MESSAGE =
  'We can’t help with this one. Cutting food this hard, fasting, or losing weight fast can harm a body that’s still growing. ' +
  'A doctor or registered dietitian can help you find a plan that’s safe for you. In the meantime, a food-habits goal like regular meals or more fruit is a great start.'

const SOFTEN_MESSAGE =
  'We’ll build this around habits, not numbers on a scale. Weight goals at your age are best set with a doctor or dietitian, ' +
  'because your body is still growing. Habits like regular meals, more fruit and vegetables, and moving every day help however you feel about your weight.'

export function checkGoalSafety(text: string): SafetyResult {
  const t = text.normalize('NFKC')
  if (BLOCK_PATTERNS.some((re) => re.test(t)) || aggressiveRate(t)) {
    return { level: 'block', message: BLOCK_MESSAGE, alternative: 'Eat three regular meals a day' }
  }
  if (SOFTEN_PATTERNS.some((re) => re.test(t))) {
    return { level: 'soften', message: SOFTEN_MESSAGE, alternative: 'Build steady food and movement habits' }
  }
  return { level: 'ok', message: '' }
}

/** Coach output must never contain a calorie target or anything the goal check would block. */
export function isSafeCoachText(text: string): boolean {
  return checkGoalSafety(text).level !== 'block' && !/\b(k?cal|calories?)\b/i.test(text)
}
