import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/schema'
import { useAllDailyGoals, useGoals, useProfile } from '../../db/hooks'
import { newId } from '../../shared/id'
import { todayKey } from '../../shared/dates'
import { CARE_REPLY, HELPER_REPLIES, MOCK_PARTNER, ROOMS, SEED } from '../../content/community'
import { Button } from '../../ui/Button'
import { Card } from '../../ui/Card'
import { TopBar } from '../../ui/TopBar'
import { useToast } from '../../ui/Toast'
import { IconArrow, IconCheck, IconClose } from '../../ui/icons'
import { cx } from '../../ui/cx'
import { useStreak } from '../streaks/useStreak'
import { SupportResources } from '../wellbeing/Support'
import { moderate, type ModerationResult } from './moderation'
import { buildPartnerShare, isInviteCode, newInviteCode } from './partnerShare'

const SAFETY_NOTICE = 'Helpers will never ask you to move to WhatsApp, Instagram or any other app, or ask for your number, photos or money. If anyone does, report them.'

function HelperBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent-text">
      <IconCheck width={12} height={12} /> Verified helper
    </span>
  )
}

export function CommunityHome() {
  const profile = useProfile()
  const blocked = profile?.blockedUsers ?? []
  return (
    <div className="pt-8 pb-6 lg:max-w-[880px] lg:pt-12">
      <h1 className="font-display text-3xl font-semibold">Together</h1>
      <p className="mt-1 text-muted">A partner to keep you going, and rooms with trained helpers.</p>
      <p className="mt-3 rounded-2xl bg-surface-2 px-4 py-3 text-sm text-muted">Prototype: everyone here is simulated. Nothing you post leaves this device.</p>

      <h2 className="mt-8 mb-3 font-display text-xl font-semibold">Accountability partner</h2>
      <Link to="/together/partner" className="flex items-center justify-between rounded-[22px] bg-surface p-5 ring-1 ring-line hoverable">
        <span>
          <span className="block font-medium">{profile?.partner ? `You and ${profile.partner.name}` : 'Invite a friend'}</span>
          <span className="text-sm text-muted">{profile?.partner ? 'See each other’s weekly progress' : 'Share goal progress only, never your journal or mood'}</span>
        </span>
        <IconArrow className="text-accent-text" />
      </Link>

      <h2 className="mt-8 mb-3 font-display text-xl font-semibold">Helper rooms</h2>
      <ul data-list className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface ring-1 ring-line">
        {ROOMS.map((r) => (
          <li key={r.id}>
            <Link to={`/together/rooms/${r.id}`} className="block px-5 py-4 hoverable">
              <span className="block font-medium">{r.name}</span>
              <span className="text-sm text-muted">{r.blurb}</span>
            </Link>
          </li>
        ))}
      </ul>

      {blocked.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 text-sm font-medium text-muted">Blocked</h2>
          <ul className="space-y-2">
            {blocked.map((b) => (
              <li key={b} className="flex items-center justify-between rounded-2xl bg-surface px-4 py-2 ring-1 ring-line">
                <span>{b}</span>
                <button className="h-11 px-3 text-sm font-medium text-accent-text" onClick={() => db.profile.update('me', { blockedUsers: blocked.filter((x) => x !== b) })}>Unblock</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}

export function PartnerScreen() {
  const profile = useProfile()
  const goals = useGoals()
  const steps = useAllDailyGoals()
  const streak = useStreak()
  const toast = useToast()
  const [code, setCode] = useState('')
  const [confirmRemove, setConfirmRemove] = useState(false)

  useEffect(() => {
    if (profile && !profile.inviteCode) void db.profile.update('me', { inviteCode: newInviteCode() })
  }, [profile])

  const myShare = useMemo(
    () => (profile && goals && steps && streak ? buildPartnerShare(profile.name, goals, steps, streak.current, todayKey()) : null),
    [profile, goals, steps, streak],
  )
  if (!profile) return null
  const partner = profile.partner

  return (
    <div className="pb-10">
      <TopBar title="Accountability partner" />
      {!partner ? (
        <>
          <p className="text-muted">Pair up with a friend. You&rsquo;ll see each other&rsquo;s goals and weekly progress. Nothing else.</p>
          <Card className="mt-5 text-center">
            <p className="text-sm text-muted">Your invite code</p>
            <p className="tnum mt-1 font-display text-3xl font-semibold tracking-wider">{profile.inviteCode ?? '…'}</p>
            <Button variant="secondary" block className="mt-4" onClick={async () => {
              try { await navigator.clipboard.writeText(profile.inviteCode ?? ''); toast('Code copied') } catch { toast('Copy didn’t work', 'Long-press the code to copy it') }
            }}>Copy code</Button>
          </Card>
          <form className="mt-6" onSubmit={async (e) => {
            e.preventDefault()
            if (!isInviteCode(code)) return
            await db.profile.update('me', { partner: { name: MOCK_PARTNER.name, code: code.trim().toUpperCase(), connectedAt: Date.now() } })
            toast(`You’re paired with ${MOCK_PARTNER.name}`, 'Demo partner')
          }}>
            <label htmlFor="code" className="mb-2 block text-sm font-medium">Got a friend&rsquo;s code?</label>
            <div className="flex gap-2">
              <input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="STR-AB12" autoComplete="off" maxLength={8}
                className="tnum h-14 min-w-0 flex-1 rounded-2xl bg-surface px-4 tracking-wider text-ink uppercase ring-1 ring-line focus:ring-2 focus:ring-accent focus:outline-none" />
              <Button type="submit" disabled={!isInviteCode(code)}>Pair</Button>
            </div>
            <p className="mt-2 text-xs text-muted">Demo: any code in the format STR-XXXX pairs you with a sample partner.</p>
          </form>
        </>
      ) : (
        <>
          <Card>
            <div className="flex items-baseline justify-between">
              <p className="font-display text-xl font-semibold">{partner.name}</p>
              <p className="text-sm text-muted">{MOCK_PARTNER.streak}-day streak</p>
            </div>
            <ul className="mt-4 space-y-3">
              {MOCK_PARTNER.goals.map((g) => (
                <li key={g.title}>
                  <div className="flex justify-between gap-3 text-[15px]"><span className="min-w-0 truncate">{g.title}</span><span className="tnum shrink-0 text-muted">{g.weekDone} of {g.weekPlanned} this week</span></div>
                  <div className="mt-1.5 h-2 rounded-full bg-surface-2"><div className="h-full rounded-full bg-sun-arc" style={{ width: `${(g.weekDone / g.weekPlanned) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
            <div className="mt-5 grid grid-cols-2 gap-2">
              {['Nice work', 'Keep going'].map((c) => <Button key={c} variant="secondary" onClick={() => toast(`Sent “${c}”`, 'Demo: no message was sent')}>{c}</Button>)}
            </div>
          </Card>
        </>
      )}

      {myShare && (
        <section className="mt-8">
          <h2 className="font-display text-lg font-semibold">What {partner ? partner.name : 'your partner'} sees</h2>
          <Card className="mt-3">
            <p className="text-sm text-muted">{myShare.name} · {myShare.streak}-day streak</p>
            <ul className="mt-3 space-y-1.5 text-[15px]">
              {myShare.goals.map((g) => <li key={g.title} className="flex justify-between gap-3"><span className="min-w-0 truncate">{g.title}</span><span className="tnum shrink-0 text-muted">{g.weekDone} of {g.weekPlanned}</span></li>)}
            </ul>
            <p className="mt-4 border-t border-line pt-3 text-xs text-muted">Never shared: your journal, mood, reflections, step details or habits.</p>
          </Card>
        </section>
      )}

      {partner && (
        <div className="mt-6">
          {!confirmRemove ? <Button variant="danger" block onClick={() => setConfirmRemove(true)}>Remove partner</Button> : (
            <Card role="alert">
              <p>Stop sharing progress with {partner.name}? You can pair again any time.</p>
              <div className="mt-3 flex gap-2">
                <Button variant="secondary" block onClick={() => setConfirmRemove(false)}>Cancel</Button>
                <Button variant="danger" block onClick={async () => { await db.profile.update('me', { partner: undefined }); setConfirmRemove(false) }}>Remove</Button>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}

const REPORT_REASONS = ['Asked to move the chat to another app', 'Unkind or bullying', 'Inappropriate content', 'Spam', 'Something else']

function MessageMenu({ author, onClose }: { author: string; onClose: () => void }) {
  const profile = useProfile()
  const toast = useToast()
  const [mode, setMode] = useState<'menu' | 'report' | 'block'>('menu')
  const [reason, setReason] = useState<string | null>(null)
  return (
    <div role="dialog" aria-label={`Options for ${author}`} className="fade-in mt-2 rounded-2xl bg-surface-2 p-3">
      {mode === 'menu' && (
        <div className="flex gap-2">
          <Button variant="secondary" className="min-h-11 flex-1 bg-surface text-sm" onClick={() => setMode('report')}>Report</Button>
          <Button variant="secondary" className="min-h-11 flex-1 bg-surface text-sm" onClick={() => setMode('block')}>Block {author}</Button>
          <button aria-label="Close" onClick={onClose} className="grid size-11 place-items-center rounded-full"><IconClose width={18} height={18} /></button>
        </div>
      )}
      {mode === 'report' && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Why are you reporting this?</legend>
          {REPORT_REASONS.map((r) => (
            <label key={r} className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
              <input type="radio" name="reason" className="size-4 accent-[var(--accent)]" checked={reason === r} onChange={() => setReason(r)} />{r}
            </label>
          ))}
          <div className="mt-2 flex gap-2">
            <Button variant="ghost" className="min-h-11 flex-1 text-sm" onClick={onClose}>Cancel</Button>
            <Button className="min-h-11 flex-1 text-sm" disabled={!reason} onClick={() => { toast('Report sent', 'Thanks for keeping this space safe. (Demo: no one is notified.)'); onClose() }}>Send report</Button>
          </div>
        </fieldset>
      )}
      {mode === 'block' && (
        <div>
          <p className="text-[15px]">Block {author}? You won&rsquo;t see their messages. You can unblock from the Together tab.</p>
          <div className="mt-2 flex gap-2">
            <Button variant="ghost" className="min-h-11 flex-1 text-sm" onClick={onClose}>Cancel</Button>
            <Button variant="danger" className="min-h-11 flex-1 text-sm" onClick={async () => {
              await db.profile.update('me', { blockedUsers: [...new Set([...(profile?.blockedUsers ?? []), author])] })
              toast(`${author} blocked`); onClose()
            }}>Block</Button>
          </div>
        </div>
      )}
    </div>
  )
}

const ago = (min: number) => (min < 60 ? `${Math.max(1, Math.round(min))}m` : min < 1440 ? `${Math.round(min / 60)}h` : `${Math.round(min / 1440)}d`)

export function RoomScreen() {
  const { id } = useParams()
  const room = ROOMS.find((r) => r.id === id) ?? ROOMS[0]!
  const profile = useProfile()
  const posts = useLiveQuery(() => db.chatPosts.where('roomId').equals(room.id).sortBy('at'), [room.id])
  const [text, setText] = useState('')
  const [flag, setFlag] = useState<ModerationResult>({ kind: 'ok' })
  const [showSupport, setShowSupport] = useState(false)
  const [menuFor, setMenuFor] = useState<string | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const blocked = new Set(profile?.blockedUsers ?? [])
  const now = Date.now()

  const messages = [
    ...SEED[room.id]!.map((m, i) => ({ id: `seed-${i}`, author: m.author, helper: m.helper, text: m.text, at: now - m.minutesAgo * 60_000, mine: false })),
    ...(posts ?? []),
  ].sort((a, b) => a.at - b.at)
  const visible = messages.filter((m) => m.mine || !blocked.has(m.author))
  const hiddenCount = messages.length - visible.length

  useEffect(() => { endRef.current?.scrollIntoView({ block: 'end' }) }, [posts?.length, showSupport])

  const reply = (t: string, delay: number) => setTimeout(() => {
    const helper = room.id === 'fitness' || room.id === 'motivation' ? 'Kabir' : 'Ananya'
    void db.chatPosts.add({ id: newId(), roomId: room.id, author: helper, helper: true, text: t, at: Date.now() })
  }, delay)

  const send = async () => {
    const t = text.trim()
    if (!t) return
    const m = moderate(t)
    setFlag(m)
    if (m.kind === 'profanity' || m.kind === 'contact') return
    await db.chatPosts.add({ id: newId(), roomId: room.id, author: profile?.name ?? 'You', text: t, at: Date.now(), mine: true })
    setText('')
    if (m.kind === 'self_harm') { setShowSupport(true); reply(CARE_REPLY, 900); return }
    const pool = HELPER_REPLIES[room.id]!
    reply(pool[(posts?.length ?? 0) % pool.length]!, 1800)
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar title={room.name} />
      <p role="note" className="sticky top-14 z-10 -mx-5 border-b lg:top-16 lg:-mx-10 lg:px-10 border-line bg-surface px-5 py-2.5 text-xs leading-relaxed text-muted">{SAFETY_NOTICE}</p>

      <ul className="flex-1 space-y-4 pt-4 pb-4" aria-live="polite">
        {visible.map((m) => (
          <li key={m.id} className={cx('flex flex-col', m.mine && 'items-end')}>
            {!m.mine && (
              <p className="mb-1 flex items-center gap-2 text-sm"><span className="font-medium">{m.author}</span>{m.helper && <HelperBadge />}<span className="text-xs text-muted">{ago((now - m.at) / 60_000)}</span></p>
            )}
            <div className="flex max-w-[88%] items-start gap-1">
              <p className={cx('rounded-[18px] px-4 py-2.5 text-[15px] leading-relaxed', m.mine ? 'bg-accent text-accent-ink' : 'bg-surface ring-1 ring-line')}>{m.text}</p>
              {!m.mine && (
                <button aria-label={`More options for ${m.author}'s message`} onClick={() => setMenuFor(menuFor === m.id ? null : m.id)} className="grid size-9 shrink-0 place-items-center rounded-full text-muted hoverable">⋯</button>
              )}
            </div>
            {menuFor === m.id && <div className="w-full"><MessageMenu author={m.author} onClose={() => setMenuFor(null)} /></div>}
          </li>
        ))}
        {hiddenCount > 0 && <li className="text-center text-xs text-muted">{hiddenCount} message{hiddenCount === 1 ? '' : 's'} from blocked people hidden</li>}
      </ul>

      {showSupport && (
        <section aria-labelledby="sup-h" className="fade-in mb-3 rounded-[22px] bg-surface p-4 ring-1 ring-line">
          <div className="flex items-start justify-between gap-2">
            <h2 id="sup-h" className="font-display text-lg font-semibold">You don&rsquo;t have to go through this alone</h2>
            <button aria-label="Close support options" onClick={() => setShowSupport(false)} className="grid size-10 shrink-0 place-items-center rounded-full"><IconClose width={18} height={18} /></button>
          </div>
          <p className="mt-1 mb-3 text-sm text-muted">Free, confidential, and trained to listen.</p>
          <SupportResources compact />
        </section>
      )}
      <div ref={endRef} />

      <form className="sticky bottom-0 -mx-5 border-t border-line bg-bg px-5 pt-3 lg:-mx-10 lg:px-10" style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }} onSubmit={(e) => { e.preventDefault(); void send() }}>
        {flag.kind === 'profanity' && <p role="alert" className="mb-2 text-sm">Let&rsquo;s keep it kind here. Could you say that another way?</p>}
        {flag.kind === 'contact' && <p role="alert" className="mb-2 text-sm">For your safety, please don&rsquo;t share contact details or move chats to other apps.</p>}
        <div className="flex gap-2">
          <label htmlFor="msg" className="sr-only">Message</label>
          <input id="msg" value={text} onChange={(e) => { setText(e.target.value); if (flag.kind !== 'ok') setFlag({ kind: 'ok' }) }} placeholder="Write a message" autoComplete="off" maxLength={500}
            className="h-12 min-w-0 flex-1 rounded-2xl bg-surface px-4 text-ink ring-1 ring-line placeholder:text-muted/70 focus:ring-2 focus:ring-accent focus:outline-none" />
          <Button type="submit" className="min-h-12" disabled={!text.trim()}>Send</Button>
        </div>
      </form>
    </div>
  )
}
