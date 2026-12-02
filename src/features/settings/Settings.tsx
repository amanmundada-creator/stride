import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { db, type ThemePref } from '../../db/schema'
import { useProfile } from '../../db/hooks'
import { seedDemo } from '../../db/demo'
import { deleteEverything, downloadText, exportAll } from '../../db/exportData'
import { todayKey } from '../../shared/dates'
import { setThemePref, useThemePref } from '../../app/theme'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import { cx } from '../../ui/cx'
import { Toggle } from '../../ui/Toggle'
import { PlanCard } from '../pricing/PlanCard'
import { PremiumGate } from '../pricing/PremiumGate'
import { BackupCard } from '../backup/BackupCard'
import { ProgressCard } from '../badges/ProgressCard'
import { IconArrow } from '../../ui/icons'

function Section({ title, children, id }: { title: string; children: React.ReactNode; id?: string }) {
  return (
    <section className="mt-8 scroll-mt-6" id={id}>
      <h2 className="mb-3 font-display text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-2xl bg-surface-2 p-1">
      {options.map((o) => (
        <button key={o.value} role="radio" aria-checked={o.value === value} onClick={() => onChange(o.value)}
          className={cx('h-11 rounded-xl text-sm font-medium transition-colors', o.value === value ? 'bg-surface text-ink shadow-sm' : 'text-muted')}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Settings() {
  const profile = useProfile()
  const theme = useThemePref()
  const nav = useNavigate()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmDemo, setConfirmDemo] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [perm, setPerm] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'denied')
  if (!profile) return null
  const loadDemo = async () => { setBusy('demo'); localStorage.removeItem('stride.demoWellbeing'); await seedDemo(); setBusy(null); nav('/') }

  return (
    <div className="pt-8">
      <h1 className="font-display text-3xl font-semibold">You</h1>
      <p className="mt-1 text-muted">{profile.name}, {profile.age}{profile.demo && ' · demo mode'}</p>
      <ProgressCard />

      <Section title="Your plan" id="plan">
        <PlanCard />
      </Section>

      <Section title="Appearance">
        <Segmented<ThemePref> label="Theme" value={theme} onChange={setThemePref}
          options={[{ value: 'system', label: 'Auto' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
      </Section>

      <Section title="Reminders">
        <Card className="space-y-1 p-2">
          {profile.reminders.map((r) => (
            <div key={r.id} className="flex items-center gap-3 rounded-2xl p-2 pl-3">
              <label className="flex flex-1 cursor-pointer items-center gap-3">
                <input type="checkbox" className="size-5 shrink-0 accent-[var(--accent)]" checked={r.enabled}
                  onChange={(e) => db.profile.update('me', { reminders: profile.reminders.map((x) => (x.id === r.id ? { ...x, enabled: e.target.checked } : x)) })} />
                <span className="font-medium">{r.label}</span>
              </label>
              <input type="time" aria-label={`${r.label} time`} value={r.time}
                onChange={(e) => db.profile.update('me', { reminders: profile.reminders.map((x) => (x.id === r.id ? { ...x, time: e.target.value } : x)) })}
                className="h-12 rounded-xl bg-surface-2 px-3 text-ink" />
            </div>
          ))}
        </Card>
        <p className="mt-3 text-sm text-muted">
          {perm === 'granted' ? 'Phone notifications are on.' : perm === 'denied' ? 'Phone notifications are blocked in your browser settings. You’ll still see reminders inside the app.' : 'Reminders show inside the app.'}
          {' '}They fire while Stride is open or running in the background.
        </p>
        {perm === 'default' && (
          <Button variant="secondary" block className="mt-3" onClick={async () => setPerm(await Notification.requestPermission())}>Turn on phone notifications</Button>
        )}
      </Section>

      <Section title="Mood and the coach" id="mood">
        <Card>
          <label className="flex cursor-pointer items-start justify-between gap-4">
            <span>
              <span className="block font-medium">Let the coach see my mood scores</span>
              <span className="mt-1 block text-sm text-muted">Only the 1 to 5 score, never your journal. It can help the coach suggest lighter days when you&rsquo;re low. Off unless you turn it on.</span>
            </span>
            <Toggle checked={profile.aiMayReadMood} onChange={(v) => db.profile.update('me', { aiMayReadMood: v })} label="Let the coach see my mood scores" />
          </label>
        </Card>
      </Section>

      <Section title="Support">
        <Link to="/support" className="flex items-center justify-between rounded-[22px] bg-surface p-5 ring-1 ring-line hoverable">
          <span>
            <span className="block font-medium">Someone to talk to</span>
            <span className="text-sm text-muted">Free, confidential helplines in India</span>
          </span>
          <IconArrow className="text-accent-text" />
        </Link>
        {profile.demo && (
          <Button variant="ghost" block className="mt-2" onClick={() => { localStorage.setItem('stride.demoWellbeing', '1'); localStorage.removeItem('stride.wellbeingSnoozeUntil'); nav('/') }}>
            Demo: preview the wellbeing check on Today
          </Button>
        )}
      </Section>

      <Section title="Journal lock">
        <p className="mb-3 text-sm text-muted">Lock the journal after this long without activity.</p>
        <Segmented<string> label="Lock after" value={String(profile.lockAfterMinutes)} onChange={(v) => db.profile.update('me', { lockAfterMinutes: Number(v) })}
          options={[{ value: '1', label: '1 min' }, { value: '5', label: '5 min' }, { value: '15', label: '15 min' }]} />
      </Section>

      <Section title="How your privacy works">
        <Card className="space-y-3 text-[15px] leading-relaxed">
          <p><strong>Everything lives on this device.</strong> Stride has no server and no account. Nothing you enter leaves your phone unless you export it.</p>
          <p><strong>Your journal is encrypted.</strong> Before an entry is saved, it&rsquo;s scrambled with a key made from your passphrase. Without the passphrase it&rsquo;s unreadable. We never store the passphrase, so if you forget it, entries can&rsquo;t be recovered.</p>
          <p><strong>The AI coach never sees your journal.</strong> It only gets your goals and which steps you completed. It sees mood scores only if you allow it.</p>
          <p><strong>No tracking.</strong> No analytics, no ads, no third-party scripts.</p>
          <p className="text-muted">Goals, steps and settings are stored unencrypted on this device so the app can show them without a passphrase.</p>
        </Card>
      </Section>

      <Section title="Your data">
        <div className="space-y-2">
          <PremiumGate feature="backup"><BackupCard /></PremiumGate>
          <Button variant="secondary" block disabled={!!busy} onClick={async () => { setBusy('export'); downloadText(`stride-export-${todayKey()}.json`, await exportAll()); setBusy(null) }}>
            Export my data
          </Button>
          {!confirmDemo ? (
            <Button variant="secondary" block disabled={!!busy} onClick={() => (profile.demo ? loadDemo() : setConfirmDemo(true))}>
              {busy === 'demo' ? 'Loading…' : profile.demo ? 'Reset demo data' : 'Try demo mode'}
            </Button>
          ) : (
            <Card className="space-y-3" role="alert">
              <p><strong>Switch to demo mode?</strong> Demo mode replaces everything on this device, including your journal, with sample data. Export first if you want to keep anything.</p>
              <div className="flex gap-2">
                <Button variant="secondary" block onClick={() => setConfirmDemo(false)}>Cancel</Button>
                <Button variant="danger" block disabled={!!busy} onClick={loadDemo}>Replace</Button>
              </div>
            </Card>
          )}
          {!confirmDelete ? (
            <Button variant="danger" block onClick={() => setConfirmDelete(true)}>Delete everything</Button>
          ) : (
            <Card className="space-y-3" role="alert">
              <p><strong>Delete everything on this device?</strong> Goals, steps, moods and every journal entry will be permanently erased. This can&rsquo;t be undone.</p>
              <div className="flex gap-2">
                <Button variant="secondary" block onClick={() => setConfirmDelete(false)}>Cancel</Button>
                <Button variant="danger" block onClick={async () => { await deleteEverything(); nav('/welcome', { replace: true }) }}>Delete</Button>
              </div>
            </Card>
          )}
        </div>
      </Section>
      <p className="mt-10 text-center text-xs text-muted">Stride prototype · v0.1</p>
    </div>
  )
}
