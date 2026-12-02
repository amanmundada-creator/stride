import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import { db } from '../../db/schema'
import { useProfile } from '../../db/hooks'
import type { DateKey, MoodLevel } from '../../shared/types'
import { cx } from '../../ui/cx'
import { MOOD_LABELS, setMood } from './moodRepo'

// Mouth curve from a frown (1) to a smile (5).
const MOUTH: Record<MoodLevel, string> = {
  1: 'M8.5 16.2q3.5-3 7 0',
  2: 'M8.5 15.6q3.5-1.6 7 0',
  3: 'M8.5 15h7',
  4: 'M8.5 14.4q3.5 1.8 7 0',
  5: 'M8 13.8q4 3.6 8 0',
}

export function MoodFace({ level, size = 28 }: { level: MoodLevel; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
      <circle cx="12" cy="12" r="9.2" />
      <circle cx="9" cy="10" r="0.6" fill="currentColor" />
      <circle cx="15" cy="10" r="0.6" fill="currentColor" />
      <path d={MOUTH[level]} />
    </svg>
  )
}

export function MoodPicker({ date, title = 'How are you feeling?' }: { date: DateKey; title?: string }) {
  const mood = useLiveQuery(() => db.moods.where('date').equals(date).first(), [date])
  const profile = useProfile()
  const levels: MoodLevel[] = [1, 2, 3, 4, 5]
  return (
    <div>
      <p id={`mood-${date}`} className="font-medium">{title}</p>
      <div role="radiogroup" aria-labelledby={`mood-${date}`} className="mt-3 grid grid-cols-5 gap-1.5">
        {levels.map((l) => {
          const on = mood?.level === l
          return (
            <button
              key={l}
              role="radio"
              aria-checked={on}
              onClick={() => setMood(date, l)}
              className={cx(
                'flex min-h-[68px] flex-col items-center justify-center gap-1 rounded-2xl text-xs font-medium transition-[background-color,color,transform] duration-150 active:scale-95',
                on ? 'bg-accent text-accent-ink' : 'bg-surface-2 text-muted hoverable',
              )}
            >
              <MoodFace level={l} />
              {MOOD_LABELS[l]}
            </button>
          )
        })}
      </div>
      {profile && (
        <p className="mt-2.5 text-xs text-muted">
          {profile.aiMayReadMood ? 'The coach can see your mood scores. ' : 'Private. The coach can’t see this. '}
          <Link to="/you#mood" className="underline underline-offset-2">Change</Link>
        </p>
      )}
    </div>
  )
}
