import { cx } from './cx'

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={(e) => { e.preventDefault(); onChange(!checked) }}
      className={cx('relative h-8 w-[52px] shrink-0 rounded-full transition-colors duration-200', checked ? 'bg-accent' : 'bg-surface-2 ring-1 ring-line')}
    >
      <span className={cx('absolute top-1 left-1 size-6 rounded-full shadow-sm transition-transform duration-200 ease-out', checked ? 'translate-x-5 bg-accent-ink' : 'bg-muted')} />
    </button>
  )
}
