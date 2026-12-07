import { useMemo, useRef, useState } from 'react'
import type { TestSummary } from '../features/testmode/summary'
import { AVERAGE_KEYS, BENCHMARK, computeResults, dedupe, extractSummaries, sampleSummaries, toCsv, type Averages, type Results } from './stats'
import { SunMark } from '../ui/SunMark'
import { IconCheck, IconDownload, IconUpload } from '../ui/icons'
import { cx } from '../ui/cx'

const METRIC: Record<keyof Averages, { label: string; fmt: (n: number) => string }> = {
  daysOpened: { label: 'Days opened', fmt: (n) => n.toFixed(1) },
  daysOpenedUnprompted: { label: 'Days opened unprompted', fmt: (n) => n.toFixed(1) },
  daysWithGoalDone: { label: 'Days with a step done', fmt: (n) => n.toFixed(1) },
  completionRate: { label: 'Step completion rate', fmt: (n) => `${Math.round(n * 100)}%` },
  journalEntries: { label: 'Journal entries', fmt: (n) => n.toFixed(1) },
  coachQuestions: { label: 'Coach interactions', fmt: (n) => n.toFixed(1) },
  longestStreak: { label: 'Longest streak (days)', fmt: (n) => n.toFixed(1) },
}
const FEELING = { very: 'Very disappointed', somewhat: 'Somewhat disappointed', not: 'Not disappointed' } as const
const QUESTIONS = {
  mainBenefit: 'What’s the main thing Stride does for you?',
  whoBenefits: 'Who would get the most out of Stride?',
  improve: 'How could we make Stride better?',
  alternative: 'What would you use instead?',
} as const
const pct = (x: number | null, digits = 0) => (x == null ? '–' : `${(x * 100).toFixed(digits)}%`)

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }))
  const a = Object.assign(document.createElement('a'), { href: url, download: name })
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function ResultsApp() {
  const [all, setAll] = useState<TestSummary[]>([])
  const [paste, setPaste] = useState('')
  const [notice, setNotice] = useState<string | null>(null)
  const [sample, setSample] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const list = useMemo(() => dedupe(all), [all])
  const r = useMemo(() => computeResults(all), [all])

  const add = (text: string) => {
    const { summaries, rejected } = extractSummaries(text)
    const next = sample ? summaries : [...all, ...summaries]
    if (sample && summaries.length) setSample(false)
    setAll(next)
    const added = summaries.length
    setNotice(
      added || rejected
        ? `Added ${added} summar${added === 1 ? 'y' : 'ies'}${rejected ? `. ${rejected} item${rejected === 1 ? ' wasn’t a' : 's weren’t'} Stride test summar${rejected === 1 ? 'y' : 'ies'} and ${rejected === 1 ? 'was' : 'were'} skipped` : ''}.`
        : 'No summaries found in that text.',
    )
  }

  return (
    <div className="mx-auto max-w-[1200px] px-5 pb-20 md:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4 py-6">
        <p className="flex items-center gap-2.5 font-display text-lg font-semibold">
          <SunMark className="size-7 text-ink" /> Stride <span className="font-sans font-normal text-muted">· test results</span>
        </p>
        <p className="text-sm text-muted">Runs only in this browser tab. Nothing is uploaded or saved.</p>
      </header>

      <section aria-labelledby="add-h" className="no-print grid gap-4 rounded-card bg-surface p-5 ring-1 ring-line md:grid-cols-[minmax(0,1fr)_auto] md:p-6">
        <div className="min-w-0">
          <h1 id="add-h" className="font-display text-2xl font-semibold">Add tester summaries</h1>
          <p className="mt-1 text-muted">Paste one or many summaries (as sent by testers), or open the files they downloaded. The same tester twice counts once: the newest summary wins.</p>
          <label htmlFor="paste" className="sr-only">Paste summaries</label>
          <textarea
            id="paste"
            value={paste}
            onChange={(e) => setPaste(e.target.value)}
            rows={4}
            placeholder='{"format": "stride-test-summary-v1", "testerId": "T-…", …}'
            className="mt-4 w-full resize-y rounded-control bg-bg p-3 font-mono text-sm text-ink ring-1 ring-line placeholder:text-muted/70 focus:ring-2 focus:ring-accent focus:outline-none"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" disabled={!paste.trim()} onClick={() => { add(paste); setPaste('') }} className="inline-flex min-h-11 items-center rounded-control bg-accent px-5 font-semibold text-accent-ink press disabled:opacity-45">Add pasted summaries</button>
            <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex min-h-11 items-center gap-2 rounded-control bg-surface-2 px-4 font-medium hoverable"><IconUpload width={18} height={18} /> Open files</button>
            <input ref={fileRef} type="file" multiple accept="application/json,.json,.txt" className="hidden" onChange={async (e) => {
              const files = [...(e.target.files ?? [])]
              add((await Promise.all(files.map((f) => f.text()))).join('\n'))
              e.target.value = ''
            }} />
          </div>
          {notice && <p className="mt-3 text-sm" role="status">{notice}</p>}
        </div>
        <div className="flex flex-wrap content-start gap-2 md:w-56 md:flex-col">
          <button type="button" disabled={!list.length} onClick={() => download(`stride-test-results-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(all), 'text/csv')} className="inline-flex min-h-11 items-center gap-2 rounded-control bg-surface-2 px-4 font-medium hoverable disabled:opacity-45"><IconDownload width={18} height={18} /> Export CSV</button>
          {!list.length && <button type="button" onClick={() => { setAll(sampleSummaries()); setSample(true); setNotice('Showing 10 made-up sample testers. Add real summaries to replace them.') }} className="inline-flex min-h-11 items-center rounded-control px-4 font-medium text-accent-text hoverable">Show sample data</button>}
          {!!list.length && <button type="button" onClick={() => { setAll([]); setSample(false); setNotice(null) }} className="inline-flex min-h-11 items-center rounded-control px-4 font-medium text-danger hoverable">Clear all</button>}
        </div>
      </section>

      {sample && <p className="mt-4 rounded-control bg-accent-soft px-4 py-3 text-sm"><strong>Sample data.</strong> These ten testers are made up, to show how the dashboard reads.</p>}

      {!list.length ? <Empty /> : <Dashboard r={r} list={list} />}
    </div>
  )
}

function Empty() {
  return (
    <div className="mt-16 text-center">
      <p className="font-display text-xl font-semibold">No summaries yet</p>
      <p className="mx-auto mt-1 max-w-[46ch] text-muted">When testers send you their summary, paste it above or open the file. The results appear here.</p>
    </div>
  )
}

function Dashboard({ r, list }: { r: Results; list: TestSummary[] }) {
  return (
    <>
      {/* The headline: Sean Ellis score against the 40% benchmark, and the split behind it. */}
      <section aria-labelledby="pmf-h" className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="rounded-card bg-surface p-6 ring-1 ring-line">
          <h2 id="pmf-h" className="text-sm font-medium text-muted">Would be very disappointed without Stride</h2>
          <p className="mt-1 text-5xl font-semibold tracking-[-0.02em]">{pct(r.seanEllis)}</p>
          <p className="text-sm text-muted tnum">{r.split.very} of {r.surveyed} who answered the survey</p>
          <Meter value={r.seanEllis} />
          {r.seanEllis != null && (
            <p className="mt-4 flex items-center gap-2 text-sm font-medium">
              {r.meetsBenchmark
                ? <><IconCheck width={18} height={18} className="text-[var(--good)]" /> At or above the 40% benchmark for product-market fit</>
                : <span>Below the 40% benchmark: {Math.max(0, Math.ceil(BENCHMARK * r.surveyed) - r.split.very)} more &ldquo;very disappointed&rdquo; would reach it</span>}
            </p>
          )}
        </div>
        <div className="rounded-card bg-surface p-6 ring-1 ring-line">
          <h2 className="font-display text-lg font-semibold">How would you feel if you could no longer use Stride?</h2>
          <p className="text-sm text-muted tnum">{r.surveyed} answer{r.surveyed === 1 ? '' : 's'}{r.testers > r.surveyed ? ` · ${r.testers - r.surveyed} tester${r.testers - r.surveyed === 1 ? '' : 's'} haven’t answered yet` : ''}</p>
          <SplitBar split={r.split} total={r.surveyed} />
        </div>
      </section>

      <section aria-label="Key numbers" className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-4">
        <Tile label="Testers" value={String(r.testers)} />
        <Tile label="Answered the survey" value={String(r.surveyed)} />
        <Tile label="Finished setting up" value={pct(r.onboardingRate)} />
        <Tile label="Average completion rate" value={pct(r.averages?.completionRate ?? null)} />
      </section>

      <section aria-labelledby="avg-h" className="mt-10">
        <h2 id="avg-h" className="font-display text-xl font-semibold">Averages per tester</h2>
        <div className="mt-3 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {AVERAGE_KEYS.filter((k) => k !== 'completionRate').map((k) => <Tile key={k} label={METRIC[k].label} value={r.averages ? METRIC[k].fmt(r.averages[k]) : '–'} />)}
        </div>
      </section>

      <Compare r={r} />
      <TesterTable list={list} />
      <Answers r={r} />
    </>
  )
}

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-card bg-surface p-5 ring-1 ring-line">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  )
}

/** One ratio against a fixed benchmark. Track is a lighter step of the fill's ramp. */
function Meter({ value }: { value: number | null }) {
  const v = Math.max(0, Math.min(1, value ?? 0))
  return (
    <div className="mt-5">
      <div className="relative h-3 rounded-full bg-[var(--meter-track)]" role="img" aria-label={`${pct(value)} very disappointed. Benchmark 40%.`}>
        <div className="h-3 rounded-full bg-[var(--meter-fill)]" style={{ width: `${v * 100}%` }} />
        <div className="absolute -top-1.5 h-6 w-0.5 rounded-full bg-ink" style={{ left: `calc(${BENCHMARK * 100}% - 1px)` }} />
      </div>
      <div className="relative mt-1.5 h-4 text-xs text-muted">
        <span className="absolute -translate-x-1/2 tnum" style={{ left: `${BENCHMARK * 100}%` }}>40% benchmark</span>
      </div>
    </div>
  )
}

/** Tall segmented bar: one whole (everyone who answered) split three ways. */
function SplitBar({ split, total }: { split: Results['split']; total: number }) {
  const [hover, setHover] = useState<keyof Results['split'] | null>(null)
  const parts = (['very', 'somewhat', 'not'] as const).map((k) => ({ k, n: split[k], share: total ? split[k] / total : 0 }))
  if (!total) return <p className="mt-6 text-muted">No survey answers yet.</p>
  return (
    <div className="mt-6">
      <div className="relative">
        <div className="flex h-7 gap-0.5" role="list" aria-label="Survey answers split">
          {parts.filter((p) => p.n > 0).map((p) => (
            <div
              key={p.k}
              role="listitem"
              tabIndex={0}
              aria-label={`${FEELING[p.k]}: ${p.n} of ${total}, ${pct(p.share)}`}
              onMouseEnter={() => setHover(p.k)} onMouseLeave={() => setHover(null)} onFocus={() => setHover(p.k)} onBlur={() => setHover(null)}
              className="flex min-w-0 items-center overflow-visible rounded-[4px] px-2 text-xs font-semibold outline-offset-2"
              style={{ flexGrow: p.n, flexBasis: 0, background: `var(--seg-${p.k})`, color: `var(--seg-${p.k}-ink)` }}
            >
              {p.share >= 0.1 && <span className="tnum">{pct(p.share)}</span>}
            </div>
          ))}
        </div>
        {hover && (
          <div className="pointer-events-none absolute -top-12 left-0 rounded-control bg-ink px-3 py-1.5 text-sm text-bg shadow-[var(--shadow-float)]">
            {FEELING[hover]}: <span className="tnum">{split[hover]} of {total} ({pct(split[hover] / total)})</span>
          </div>
        )}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
        {parts.map((p) => (
          <li key={p.k} className="flex items-center gap-2">
            <span className="size-3 rounded-[3px]" style={{ background: `var(--seg-${p.k})` }} aria-hidden />
            {FEELING[p.k]} <span className="text-muted tnum">{p.n}{p.share < 0.1 && p.n ? ` · ${pct(p.share)}` : ''}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Emphasis: "very disappointed" testers in the accent, everyone else who answered in grey. Each metric on its own scale. */
function Compare({ r }: { r: Results }) {
  const { very, others } = r.compare
  if (!very && !others) return null
  return (
    <section aria-labelledby="cmp-h" className="mt-10 rounded-card bg-surface p-6 ring-1 ring-line">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="cmp-h" className="font-display text-xl font-semibold">What &ldquo;very disappointed&rdquo; testers do differently</h2>
          <p className="text-sm text-muted">Average per tester. Each row has its own scale.</p>
        </div>
        <ul className="flex gap-5 text-sm" aria-label="Legend">
          <li className="flex items-center gap-2"><span className="h-2.5 w-5 rounded-full bg-[var(--cmp-very)]" aria-hidden />Very disappointed ({r.split.very})</li>
          <li className="flex items-center gap-2"><span className="h-2.5 w-5 rounded-full bg-[var(--cmp-other)]" aria-hidden />Everyone else ({r.split.somewhat + r.split.not})</li>
        </ul>
      </div>
      <dl className="mt-6 grid gap-x-10 gap-y-5 md:grid-cols-2">
        {AVERAGE_KEYS.map((k) => {
          const a = very?.[k] ?? null
          const b = others?.[k] ?? null
          const max = Math.max(a ?? 0, b ?? 0, k === 'completionRate' ? 1 : 0.0001)
          return (
            <div key={k}>
              <dt className="text-sm font-medium">{METRIC[k].label}</dt>
              <dd className="mt-2 space-y-1.5">
                {[{ v: a, c: 'var(--cmp-very)', who: 'Very disappointed' }, { v: b, c: 'var(--cmp-other)', who: 'Everyone else' }].map((row) => (
                  <div key={row.who} className="flex items-center gap-3" title={`${row.who}: ${row.v == null ? 'no testers' : METRIC[k].fmt(row.v)}`}>
                    <div className="h-3 flex-1">
                      {row.v != null && row.v > 0 && <div className="h-3 rounded-r-[4px]" style={{ width: `${(row.v / max) * 100}%`, background: row.c }} />}
                    </div>
                    <span className="w-14 shrink-0 text-right text-sm tnum"><span className="sr-only">{row.who}: </span>{row.v == null ? '–' : METRIC[k].fmt(row.v)}</span>
                  </div>
                ))}
              </dd>
            </div>
          )
        })}
      </dl>
    </section>
  )
}

function TesterTable({ list }: { list: TestSummary[] }) {
  return (
    <section aria-labelledby="table-h" className="mt-10">
      <h2 id="table-h" className="font-display text-xl font-semibold">Every tester</h2>
      <div className="mt-3 overflow-x-auto rounded-card bg-surface ring-1 ring-line">
        <table className="w-full min-w-max text-left text-sm">
          <thead className="text-muted">
            <tr className="border-b border-line">
              {['Tester', 'Days in test', 'Days opened', 'Unprompted', 'Days with a step', 'Steps done', 'Completion', 'Journal', 'Coach', 'Longest streak', 'Set up', 'Feeling'].map((h, i) => (
                <th key={h} scope="col" className={cx('px-3 py-3 font-medium whitespace-nowrap', i > 0 && i < 11 && 'text-right')}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line tnum">
            {list.map((s) => (
              <tr key={s.testerId}>
                <th scope="row" className="px-3 py-2.5 font-semibold whitespace-nowrap">{s.testerId}</th>
                <td className="px-3 py-2.5 text-right">{s.daysSinceStart + 1}</td>
                <td className="px-3 py-2.5 text-right">{s.daysOpened}</td>
                <td className="px-3 py-2.5 text-right">{s.daysOpenedUnprompted}</td>
                <td className="px-3 py-2.5 text-right">{s.daysWithGoalDone}</td>
                <td className="px-3 py-2.5 text-right">{s.goalsDone}/{s.goalsSet}</td>
                <td className="px-3 py-2.5 text-right">{pct(s.completionRate)}</td>
                <td className="px-3 py-2.5 text-right">{s.journalEntries}</td>
                <td className="px-3 py-2.5 text-right">{s.coachQuestions}</td>
                <td className="px-3 py-2.5 text-right">{s.longestStreak}</td>
                <td className="px-3 py-2.5 text-right">{s.onboardingCompleted ? 'Yes' : 'No'}</td>
                <td className="px-3 py-2.5">{s.survey ? FEELING[s.survey.disappointment] : <span className="text-muted">No answer</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Answers({ r }: { r: Results }) {
  return (
    <section aria-labelledby="ans-h" className="mt-10">
      <h2 id="ans-h" className="font-display text-xl font-semibold">What testers wrote</h2>
      <p className="text-sm text-muted">Grouped by question. &ldquo;Very disappointed&rdquo; answers first: they&rsquo;re the people Stride already works for.</p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {(Object.keys(QUESTIONS) as (keyof typeof QUESTIONS)[]).map((k) => {
          const rows = [...r.answers[k]].sort((a, b) => Number(b.disappointment === 'very') - Number(a.disappointment === 'very'))
          return (
            <div key={k} className="rounded-card bg-surface p-5 ring-1 ring-line">
              <h3 className="font-semibold">{QUESTIONS[k]}</h3>
              <p className="text-sm text-muted tnum">{rows.length} answer{rows.length === 1 ? '' : 's'}</p>
              {rows.length ? (
                <ul className="mt-3 divide-y divide-line">
                  {rows.map((a) => (
                    <li key={a.testerId} className="py-2.5">
                      <p className="break-words">{a.text}</p>
                      <p className="mt-0.5 text-xs text-muted">{a.testerId} · {FEELING[a.disappointment as keyof typeof FEELING]}</p>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-3 text-muted">No answers yet.</p>}
            </div>
          )
        })}
      </div>
    </section>
  )
}
