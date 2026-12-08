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
import { SegmentedTabs } from '../../ui/SegmentedTabs'
import { RemindersSettings } from '../reminders/RemindersSettings'
import { BackupCard } from '../backup/BackupCard'
import { ProgressCard } from '../badges/ProgressCard'
import { IconArrow } from '../../ui/icons'
import { TestModeSettings } from '../testmode/TestModeSettings'
import { CoachSettings } from '../coach/CoachSettings'

function Section({ title, children, id }: { title: string; children: React.ReactNode; id?: string }) {
  return (
    <section className="mt-8 scroll-mt-6" id={id}>
      <h2 className="mb-3 font-display text-lg font-semibold">{title}</h2>
      {children}
    </section>
  )
}

export function Settings() {
  const profile = useProfile()
  const theme = useThemePref()
  const nav = useNavigate()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [confirmDemo, setConfirmDemo] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
    if (!profile) return null
  const loadDemo = async () => { setBusy('demo'); localStorage.removeItem('stride.demoWellbeing'); await seedDemo(); setBusy(null); nav('/') }

  return (
    <div className="pt-8 lg:max-w-[720px] lg:pt-12">
      <h1 className="font-display text-3xl font-semibold">You</h1>
      <p className="mt-1 text-muted">{profile.name}, {profile.age}{profile.demo && '. Demo data is loaded.'}</p>
      <Section title="Test mode" id="test-mode">
        <TestModeSettings />
      </Section>

      <ProgressCard />

      <Section title="Photo streak">
        <Link to="/rewards" className="flex items-center justify-between rounded-card bg-surface p-5 ring-1 ring-line hoverable">
          <span>
            <span className="block font-medium">Rewards</span>
            <span className="text-sm text-muted">Your photo streak, what it unlocks, and your ring sky</span>
          </span>
          <IconArrow className="text-accent-text" />
        </Link>
      </Section>

      <Section title="Coach">
        <CoachSettings profile={profile} />
      </Section>

      <Section title="Appearance">
        <SegmentedTabs<ThemePref> label="Theme" value={theme} onChange={setThemePref}
          options={[{ value: 'system', label: 'Auto' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }]} />
      </Section>

      <Section title="Reminders">
        <RemindersSettings reminders={profile.reminders} />
      </Section>

      <Section title="Support">
        <Link to="/support" className="flex items-center justify-between rounded-card bg-surface p-5 ring-1 ring-line hoverable">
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
        <SegmentedTabs<string> label="Lock after" value={String(profile.lockAfterMinutes)} onChange={(v) => db.profile.update('me', { lockAfterMinutes: Number(v) })}
          options={[{ value: '1', label: '1 min' }, { value: '5', label: '5 min' }, { value: '15', label: '15 min' }]} />
      </Section>

      <Section title="How your privacy works">
        <Card className="space-y-3 text-base leading-relaxed">
          <p><strong>Everything lives on this device.</strong> There&rsquo;s no account and no cloud copy of your data. Your goals, steps, habits and journal stay in this browser unless you export them.</p>
          <p><strong>Your journal is encrypted.</strong> Before an entry is saved, it&rsquo;s scrambled with a key made from your passphrase. Without the passphrase it&rsquo;s unreadable. We never store the passphrase, so if you forget it, entries can&rsquo;t be recovered.</p>
          <p><strong>The AI coach never sees your journal or mood.</strong> For its notes and the chat, Stride sends only your goal titles, how many steps you planned and finished in the last two weeks, your streak, and the messages you type to the coach to Stride&rsquo;s server, which asks Claude (by Anthropic) to answer. Nothing is saved on the server. If the server isn&rsquo;t available, a built-in coach on your phone writes the note instead.</p>
          <p><strong>No tracking.</strong> No analytics, no ads, no third-party scripts. If you join test mode, its counts stay on this device until you choose to copy or download your summary and send it yourself.</p>
          <p className="text-muted">Goals, steps and settings are stored unencrypted on this device so the app can show them without a passphrase.</p>
        </Card>
      </Section>

      <Section title="Your data">
        <div className="space-y-2">
          <BackupCard />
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
