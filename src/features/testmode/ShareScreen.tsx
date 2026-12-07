import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { downloadText } from '../../db/exportData'
import { Button } from '../../ui/Button'
import { TopBar } from '../../ui/TopBar'
import { IconCheck, IconCopy, IconDownload, IconShield } from '../../ui/icons'
import { useToast } from '../../ui/Toast'
import { buildSummary, summaryJson, summaryLines } from './summary'
import { useTestStats } from './testStats'

const QUESTION_LABELS = {
  whoBenefits: 'Who would get the most out of Stride',
  mainBenefit: 'The main thing Stride does for you',
  alternative: 'What you’d use instead',
  improve: 'How we could make it better',
} as const
const FEELING = { very: 'Very disappointed', somewhat: 'Somewhat disappointed', not: 'Not disappointed' } as const

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    // Older browsers: copy through a hidden textarea.
    const t = Object.assign(document.createElement('textarea'), { value: text })
    t.setAttribute('readonly', '')
    t.style.position = 'fixed'
    t.style.opacity = '0'
    document.body.append(t)
    t.select()
    const ok = document.execCommand('copy')
    t.remove()
    return ok
  }
}

/** Preview, then copy or download. Nothing is ever sent from here: the tester sends it themselves. */
export function ShareScreen() {
  const stats = useTestStats()
  const toast = useToast()
  const [copied, setCopied] = useState(false)
  const summary = useMemo(() => (stats ? buildSummary(stats) : null), [stats])

  if (!stats) return null
  if (!summary) {
    return (
      <div className="pt-4">
        <TopBar title="Test summary" />
        <p className="mt-6 text-muted">Test mode is off on this device, so there&rsquo;s nothing to share. You can join the test from You &rarr; Test mode.</p>
      </div>
    )
  }
  const json = summaryJson(summary)

  return (
    <div className="pb-12">
      <TopBar title="Share my test summary" />
      <p className="text-lg text-muted">Here&rsquo;s exactly what your summary contains. Copy it into a message, or download it as a file, and send it to the person who invited you.</p>

      <div className="mt-6 flex gap-3 rounded-card bg-accent-soft p-5">
        <IconShield width={22} height={22} className="mt-0.5 shrink-0 text-accent-text" />
        <p className="text-base"><strong>You choose whether to send this.</strong> It doesn&rsquo;t include anything you wrote in your journal or goals.</p>
      </div>

      <section aria-labelledby="preview-h" className="mt-6">
        <h2 id="preview-h" className="mb-3 font-display text-lg font-semibold">What&rsquo;s in it</h2>
        <dl className="divide-y divide-line overflow-hidden rounded-card bg-surface ring-1 ring-line">
          {summaryLines(summary).map((l) => (
            <div key={l.label} className="grid gap-0.5 px-4 py-3 md:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] md:gap-4">
              <dt className="text-sm text-muted md:text-base">{l.label}</dt>
              <dd className="font-medium tnum">{l.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {summary.survey && (
        <section aria-labelledby="answers-h" className="mt-6">
          <h2 id="answers-h" className="mb-3 font-display text-lg font-semibold">Your survey answers</h2>
          <dl className="divide-y divide-line overflow-hidden rounded-card bg-surface ring-1 ring-line">
            <div className="px-4 py-3">
              <dt className="text-sm text-muted">If you could no longer use Stride</dt>
              <dd className="font-medium">{FEELING[summary.survey.disappointment]}</dd>
            </div>
            {(Object.keys(QUESTION_LABELS) as (keyof typeof QUESTION_LABELS)[]).map((k) => (
              <div key={k} className="px-4 py-3">
                <dt className="text-sm text-muted">{QUESTION_LABELS[k]}</dt>
                <dd className={summary.survey![k] ? 'break-words' : 'text-muted'}>{summary.survey![k] || 'Skipped'}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {!summary.survey && (
        <p className="mt-6 text-muted">
          You haven&rsquo;t answered the survey yet.{' '}
          <Link to="/test/survey" className="font-medium text-accent-text underline">Answer it first</Link> if you can: it&rsquo;s the most useful part.
        </p>
      )}

      <div className="sticky bottom-0 z-10 -mx-5 mt-8 grid gap-2 border-t border-line bg-bg/95 px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))] backdrop-blur-md md:static md:mx-0 md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none grid-cols-2 md:max-w-[480px]">
        <Button
          className="px-3! whitespace-nowrap"
          onClick={async () => {
            const ok = await copyText(json)
            setCopied(ok)
            toast(ok ? 'Summary copied' : 'Couldn’t copy', ok ? 'Paste it into a message to send it.' : 'Try “Download file” instead.')
          }}
        >
          {copied ? <IconCheck width={20} height={20} /> : <IconCopy width={20} height={20} />} {copied ? 'Copied' : 'Copy summary'}
        </Button>
        <Button variant="secondary" className="px-3! whitespace-nowrap" onClick={() => downloadText(`stride-summary-${summary.testerId}.json`, json)}>
          <IconDownload width={20} height={20} /> Download file
        </Button>
      </div>

      <details className="group mt-8">
        <summary className="flex min-h-11 cursor-pointer list-none items-center text-sm font-medium text-accent-text [&::-webkit-details-marker]:hidden">
          Show the exact file
        </summary>
        <pre className="mt-2 max-h-80 overflow-auto rounded-control bg-surface-2 p-4 text-xs leading-relaxed whitespace-pre-wrap break-words">{json}</pre>
      </details>
    </div>
  )
}
