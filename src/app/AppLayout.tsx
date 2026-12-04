import { useEffect } from 'react'
import { NavLink, Navigate, Outlet, useLocation } from 'react-router'
import { useProfile } from '../db/hooks'
import { keyStore } from '../journal/keyStore'
import { useReminderClock } from '../features/reminders/ReminderBanners'
import { IconGoals, IconJournal, IconToday, IconTogether, IconYou } from '../ui/icons'
import { cx } from '../ui/cx'

const tabs = [
  { to: '/', label: 'Today', Icon: IconToday, end: true },
  { to: '/goals', label: 'Goals', Icon: IconGoals, end: false },
  { to: '/journal', label: 'Journal', Icon: IconJournal, end: false },
  { to: '/together', label: 'Together', Icon: IconTogether, end: false },
  { to: '/you', label: 'You', Icon: IconYou, end: false },
]

/** Gate: everything except onboarding needs a finished profile. */
export function RequireProfile() {
  const profile = useProfile()
  const loc = useLocation()
  useReminderClock()
  useEffect(() => {
    if (profile) keyStore.setLockAfterMinutes(profile.lockAfterMinutes)
  }, [profile])
  useEffect(() => {
    const touch = () => keyStore.touch()
    const events = ['pointerdown', 'keydown', 'scroll', 'touchstart'] as const
    events.forEach((e) => window.addEventListener(e, touch, { passive: true }))
    return () => events.forEach((e) => window.removeEventListener(e, touch))
  }, [])
  if (profile === undefined) return <div className="min-h-dvh" />
  if (!profile?.onboarded) return <Navigate to="/welcome" replace state={{ from: loc.pathname }} />
  return <Outlet />
}

/** The brand mark: a sun on the horizon, drawn small. */
export function SunMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <clipPath id="sunmark-clip"><rect width="32" height="20" /></clipPath>
      <circle cx="16" cy="21" r="9" fill="var(--sun)" clipPath="url(#sunmark-clip)" />
      <path d="M4 21h24" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

/** Desktop only: the night-sky rail. Phones get the bottom tab bar instead. */
function Rail() {
  return (
    <nav data-rail aria-label="Main" className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col bg-night px-4 py-6 text-night-ink lg:flex">
      <div className="flex items-center gap-2.5 px-3 pb-8">
        <SunMark className="size-8 text-night-ink" />
        <span className="font-display text-xl font-semibold tracking-[-0.01em]">Stride</span>
      </div>
      <ul className="space-y-1">
        {tabs.map(({ to, label, Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                cx(
                  'flex h-12 items-center gap-3 rounded-2xl px-3 text-[15px] font-medium transition-colors duration-150',
                  isActive ? 'bg-night-ink/12 text-night-ink' : 'text-night-muted hover:bg-night-ink/6 hover:text-night-ink',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon />
                  <span className="flex-1">{label}</span>
                  {isActive && <span aria-hidden className="size-2 rounded-full bg-night-ink" />}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
      <p className="mt-auto px-3 text-xs leading-relaxed text-night-muted">Your journal stays on this device, locked with your passphrase.</p>
    </nav>
  )
}

export function TabLayout() {
  return (
    <div className="min-h-dvh lg:pl-60">
      <Rail />
      <main className="mx-auto max-w-[480px] px-5 pb-32 lg:max-w-[1120px] lg:px-10 lg:pb-16">
        <Outlet />
      </main>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-[480px] border-t border-line bg-bg/92 backdrop-blur-md lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <ul className="grid grid-cols-5">
          {tabs.map(({ to, label, Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  cx('group flex h-16 flex-col items-center justify-center gap-1 text-[11.5px] font-medium transition-colors', isActive ? 'text-accent-text' : 'text-muted')
                }
              >
                {({ isActive }) => (
                  <>
                    <span className={cx('grid h-7 w-12 place-items-center rounded-full transition-colors duration-150', isActive && 'bg-accent-soft')}>
                      <Icon />
                    </span>
                    {label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

export function FlowLayout() {
  return (
    <div className="min-h-dvh lg:pl-60">
      <Rail />
      <div className="mx-auto max-w-[480px] px-5 pb-10 lg:max-w-[720px] lg:px-10">
        <Outlet />
      </div>
    </div>
  )
}
