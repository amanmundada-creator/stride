// Photo-streak rewards. Unlocks depend on the LONGEST photo streak, so a missed day
// never takes a reward away. Everything is on this device; there's no money involved.
import type { RewardSky } from '../../ui/SunriseRing'

export type Reward =
  | { days: number; kind: 'badge'; id: string; name: string; detail: string }
  | { days: number; kind: 'sky'; id: RewardSky; name: string; detail: string }

export const REWARDS: Reward[] = [
  { days: 3, kind: 'badge', id: 'first-flame', name: 'First flame', detail: 'Three days of photo proof in a row.' },
  { days: 7, kind: 'sky', id: 'monsoon', name: 'Monsoon sky', detail: 'A cool blue-green sky for your sunrise ring.' },
  { days: 14, kind: 'badge', id: 'fortnight', name: 'Two weeks of proof', detail: 'Fourteen days running. That’s a habit.' },
  { days: 30, kind: 'sky', id: 'golden', name: 'Golden hour sky', detail: 'Warm amber and rose behind your sun.' },
  { days: 60, kind: 'sky', id: 'aurora', name: 'Aurora sky', detail: 'Green light over a starry horizon.' },
  { days: 100, kind: 'sky', id: 'midnight-sun', name: 'Midnight sun sky', detail: 'A hundred days. The sun that doesn’t set.' },
]

export const unlocked = (longest: number) => REWARDS.filter((r) => longest >= r.days)
export const nextReward = (longest: number) => REWARDS.find((r) => longest < r.days)
export const isSkyUnlocked = (sky: string | undefined, longest: number): sky is RewardSky =>
  !!sky && REWARDS.some((r) => r.kind === 'sky' && r.id === sky && longest >= r.days)
