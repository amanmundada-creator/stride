import { IconPlus } from './icons'

export function Stepper({ label, value, onChange, min = 0, max = 40, step = 1, unit }: {
  label: string; value: number; onChange: (v: number) => void; min?: number; max?: number; step?: number; unit?: string
}) {
  const set = (v: number) => onChange(Math.min(max, Math.max(min, Math.round(v * 2) / 2)))
  return (
    <div>
      <p className="mb-3 text-sm font-medium" id={`${label}-l`}>{label}</p>
      <div className="flex items-center gap-3">
        <button aria-label={`Less (${label})`} onClick={() => set(value - step)} disabled={value <= min} className="grid size-14 place-items-center rounded-2xl bg-surface-2 text-2xl disabled:opacity-40">
          <span aria-hidden className="-mt-0.5">−</span>
        </button>
        <output aria-labelledby={`${label}-l`} aria-live="polite" className="flex-1 text-center">
          <span className="tnum font-display text-4xl font-semibold">{value}</span>
          {unit && <span className="ml-1.5 text-muted">{unit}</span>}
        </output>
        <button aria-label={`More (${label})`} onClick={() => set(value + step)} disabled={value >= max} className="grid size-14 place-items-center rounded-2xl bg-surface-2 disabled:opacity-40">
          <IconPlus />
        </button>
      </div>
    </div>
  )
}
