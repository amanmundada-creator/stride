import { EMERGENCY, SUPPORT_RESOURCES } from '../../content/supportResources'
import { Card } from '../../ui/Card'
import { TopBar } from '../../ui/TopBar'

export function SupportResources({ compact }: { compact?: boolean }) {
  return (
    <div className="space-y-3">
      {SUPPORT_RESOURCES.map((r) => (
        <Card key={r.name} className={compact ? 'p-4' : undefined}>
          <h3 className="font-display text-lg font-semibold">{r.name}</h3>
          {!compact && <p className="mt-1 text-[15px] text-muted">{r.what}</p>}
          <p className="mt-2 text-sm text-muted">{r.hours}</p>
          <a href={`tel:${r.phone}`} className="mt-3 flex min-h-13 items-center justify-center rounded-2xl bg-accent px-4 font-semibold text-accent-ink">
            Call {r.phoneDisplay}
          </a>
          {r.extra && <p className="mt-2 text-center text-sm text-muted">{r.extra}</p>}
        </Card>
      ))}
      <p className="pt-1 text-sm text-muted">
        {EMERGENCY.label}{' '}
        <a href={`tel:${EMERGENCY.phone}`} className="font-medium text-ink underline underline-offset-2">Call {EMERGENCY.phone}</a>
      </p>
    </div>
  )
}

export function Support() {
  return (
    <>
      <TopBar title="Someone to talk to" />
      <p className="text-[17px] leading-relaxed text-muted">
        Feeling low for a while is common, and it&rsquo;s not something you have to push through alone. These services are free and confidential, and you don&rsquo;t need to be in a crisis to call.
      </p>
      <div className="mt-6"><SupportResources /></div>
      <Card className="mt-6">
        <h3 className="font-medium">People around you count too</h3>
        <p className="mt-1 text-[15px] text-muted">A friend, a parent, a teacher you trust or your school counsellor. You can start with &ldquo;I&rsquo;ve been feeling low for a while.&rdquo;</p>
      </Card>
      <p className="mt-6 pb-6 text-xs text-muted">Stride is a goals app, not a medical service. Phone numbers checked December 2026.</p>
    </>
  )
}
