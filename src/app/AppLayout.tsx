import { useEffect } from 'react'
import { NavLink, Navigate, Outlet, useLocation } from 'react-router'
import { useProfile } from '../db/hooks'
import { keyStore } from '../journal/keyStore'
import { useReminderClock } from '../features/reminders/ReminderBanners'
import { IconGoals, IconJournal, IconToday, IconTogether, IconYou } from '../ui/icons'
import { cx } from '../ui/cx'
import { SunMark } from '../ui/SunMark'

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

export { SunMark }

/** Desktop only: a quiet rail, so the dawn band on Today stays the one colour moment. Phones get the bottom tab bar. */
function Rail() {
  return (
    <nav data-rail aria-label="Main" className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-line bg-surface px-4 py-6 text-ink lg:flex">
      <div className="flex items-center gap-2.5 px-3 pb-8">
        <SunMark className="size-8 text-ink" />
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
                  'flex h-12 items-center gap-3 rounded-control px-3 text-base font-medium transition-colors duration-150',
                  isActive ? 'bg-accent-soft text-accent-text' : 'text-muted hover:bg-surface-2 hover:text-ink',
                )
              }
            >
              <Icon />
              <span className="flex-1">{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
      <p className="mt-auto px-3 text-xs leading-relaxed text-muted">Your journal stays on this device, locked with your passphrase.</p>
    </nav>
  )
}

/** Switching tabs crossfades in 160ms (opacity only), keyed by the tab, not every sub-route. */
function RouteFade({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation()
  const tab = '/' + (pathname.split('/')[1] ?? '')
  return <div key={tab} className="route-fade">{children}</div>
}

export function TabLayout() {
  return (
    <div className="min-h-dvh lg:pl-60">
      <Rail />
      <main className="mx-auto max-w-[480px] px-5 pb-32 md:max-w-[760px] md:px-8 lg:max-w-[1120px] lg:px-10 lg:pb-16">
        <RouteFade><Outlet /></RouteFade>
      </main>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/92 backdrop-blur-md md:inset-x-auto md:bottom-4 md:left-1/2 md:w-[560px] md:-translate-x-1/2 md:rounded-full md:border md:pb-0 md:shadow-[var(--shadow-float)] lg:hidden pb-[env(safe-area-inset-bottom)]"
      >
        <ul className="mx-auto grid max-w-[480px] grid-cols-5 md:max-w-none md:px-2">
          {tabs.map(({ to, label, Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  cx('group flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors duration-150', isActive ? 'text-accent-text' : 'text-muted')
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
      <div className="mx-auto max-w-[480px] px-5 pb-10 md:max-w-[640px] md:px-8 lg:max-w-[720px] lg:px-10">
        <Outlet />
      </div>
    </div>
  )
}
