import { cx } from './cx'

/** A small set of mutually exclusive choices (theme, lock time). Radio semantics, 44px targets. */
export function SegmentedTabs<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid auto-cols-fr grid-flow-col gap-1 rounded-control bg-surface-2 p-1">
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} onClick={() => onChange(o.value)}
          className={cx('h-11 rounded-[9px] text-sm font-medium transition-colors duration-150', o.value === value ? 'bg-surface text-ink shadow-[0_1px_2px_rgb(42_22_112/0.08)] ring-1 ring-line' : 'text-muted hover:text-ink')}>
          {o.label}
        </button>
      ))}
    </div>
  )
}
