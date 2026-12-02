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

export function TabLayout() {
  return (
    <div className="mx-auto min-h-dvh max-w-[430px]">
      <main className="px-5 pb-32">
        <Outlet />
      </main>
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-[430px] border-t border-line bg-bg/92 backdrop-blur-md"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <ul className="grid grid-cols-5">
          {tabs.map(({ to, label, Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  cx('flex h-16 flex-col items-center justify-center gap-1 text-[11.5px] font-medium transition-colors', isActive ? 'text-accent-text' : 'text-muted')
                }
              >
                <Icon />
                {label}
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
    <div className="mx-auto min-h-dvh max-w-[430px] px-5 pb-10">
      <Outlet />
    </div>
  )
}
