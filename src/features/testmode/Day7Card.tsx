import { Link } from 'react-router'
import { IllustrationDay7 } from '../../ui/Illustrations'
import { dismissSurveyPrompt, surveyDue, useTestStats } from './testStats'

/** The day-7 moment on Today. Shows once: until the survey is answered or "Not now" is tapped. */
export function Day7Card() {
  const stats = useTestStats()
  if (!stats || !surveyDue(stats)) return null
  return (
    <section aria-labelledby="day7-h" className="mb-4 overflow-hidden rounded-card bg-surface ring-1 ring-line">
      <div className="p-5">
        <div className="flex items-center gap-3">
          <IllustrationDay7 className="h-12 w-[72px] shrink-0" />
          <h2 id="day7-h" className="min-w-0 font-display text-lg font-semibold text-balance">Day 7. Tell us how the week went?</h2>
        </div>
        <div>
          <p className="mt-1 text-muted">One quick choice and four optional questions. About two minutes.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/test/survey" className="inline-flex min-h-11 items-center rounded-control bg-accent px-5 font-semibold text-accent-ink press">Answer the survey</Link>
            <button type="button" onClick={() => void dismissSurveyPrompt()} className="inline-flex min-h-11 items-center rounded-control px-4 font-medium text-muted hoverable">Not now</button>
          </div>
          <p className="mt-2 text-xs text-muted">You can always find it in You &rarr; Test mode &rarr; Finish my test.</p>
        </div>
      </div>
    </section>
  )
}
