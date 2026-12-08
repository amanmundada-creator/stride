import { db } from '../../db/schema'
import { useProfile } from '../../db/hooks'
import { TopBar } from '../../ui/TopBar'
import { SunriseRing, type RewardSky } from '../../ui/SunriseRing'
import { IconCamera, IconCheck, IconFlame, IconLock } from '../../ui/icons'
import { cx } from '../../ui/cx'
import { usePhotoStreak } from '../photos/photos'
import { REWARDS, nextReward } from './rewards'

/** Photo streak, the next milestone, every reward, and the sky picker for unlocked skies. */
export function RewardsScreen() {
  const profile = useProfile()
  const streak = usePhotoStreak()
  if (!profile || !streak) return null
  const next = nextReward(streak.longest)
  const toGo = next ? next.days - streak.longest : 0
  const progress = next ? Math.min(1, streak.longest / next.days) : 1

  return (
    <div className="pb-12">
      <TopBar title="Photo streak and rewards" />

      <section aria-label="Your photo streak" className="rounded-card bg-surface p-5 ring-1 ring-line md:p-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 font-display text-4xl font-semibold tnum">
              <IconFlame width={32} height={32} className="text-sun-arc" />{streak.current}
              <span className="text-lg font-medium text-muted">day{streak.current === 1 ? '' : 's'}</span>
            </p>
            <p className="mt-1 text-muted">{streak.todayDone ? 'Today’s photo is in.' : streak.current ? 'Add a photo today to keep it going.' : 'Tick a step and add a photo to start.'}</p>
          </div>
          <p className="text-right text-sm text-muted">Longest<br /><span className="font-display text-2xl font-semibold text-ink tnum">{streak.longest}</span></p>
        </div>
        {next ? (
          <div className="mt-5">
            <div className="h-2 rounded-full bg-surface-2" role="progressbar" aria-label={`Progress to ${next.name}`} aria-valuemin={0} aria-valuemax={next.days} aria-valuenow={streak.longest}>
              <div className="h-2 rounded-full bg-sun-arc" style={{ width: `${progress * 100}%` }} />
            </div>
            <p className="mt-2 text-sm text-muted tnum">{toGo} more day{toGo === 1 ? '' : 's'} to <strong className="font-medium text-ink">{next.name}</strong></p>
          </div>
        ) : <p className="mt-4 font-medium">Every reward unlocked. Legend.</p>}
      </section>

      <section aria-labelledby="rewards-h" className="mt-8">
        <h2 id="rewards-h" className="mb-3 font-display text-lg font-semibold">Rewards</h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {REWARDS.map((r) => {
            const open = streak.longest >= r.days
            const chosen = r.kind === 'sky' && profile.ringSky === r.id
            return (
              <li key={r.id} className={cx('flex items-center gap-4 rounded-card bg-surface p-4 ring-1', chosen ? 'ring-2 ring-accent' : 'ring-line', !open && 'opacity-70')}>
                {r.kind === 'sky'
                  ? <SunriseRing done={2} decorative size={56} sky={r.id} />
                  : <span className={cx('grid size-14 shrink-0 place-items-center rounded-full', open ? 'bg-sun-soft text-sun-text' : 'bg-surface-2 text-muted')}>{open ? <IconFlame width={26} height={26} /> : <IconLock width={22} height={22} />}</span>}
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{r.name}</span>
                  <span className="block text-sm text-muted">{open ? r.detail : `Unlocks at a ${r.days}-day photo streak`}</span>
                </span>
                {r.kind === 'sky' && open && (
                  <button type="button" aria-pressed={chosen} onClick={() => db.profile.update('me', { ringSky: chosen ? undefined : (r.id as RewardSky) })}
                    className={cx('inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-sm font-medium', chosen ? 'bg-accent text-accent-ink' : 'bg-surface-2 hoverable')}>
                    {chosen ? <><IconCheck width={16} height={16} /> On</> : 'Use'}
                  </button>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      <section aria-labelledby="how-h" className="mt-8 rounded-card bg-surface-2 p-5">
        <h2 id="how-h" className="flex items-center gap-2 font-semibold"><IconCamera width={20} height={20} /> How photo streaks work</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-base text-muted">
          <li>Tap the camera on one of today&rsquo;s steps and photograph the real thing: your notes, the instrument, your shoes on the road.</li>
          <li>Photos are taken live in Stride, never from the gallery, and stay on this phone.</li>
          <li>One counting photo a day keeps the streak going. Rewards stay unlocked even if the streak breaks.</li>
          <li>With &ldquo;Check my step photos with AI&rdquo; on (You &rarr; Coach), a photo that doesn&rsquo;t match its step won&rsquo;t count.</li>
        </ul>
      </section>
    </div>
  )
}
