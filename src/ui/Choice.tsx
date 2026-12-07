import { cx } from './cx'

export interface ChoiceOption<T extends string> { value: T; label: string; hint?: string }

/** A radio group drawn as large tappable cards. Arrow keys move between options. */
export function Choice<T extends string>({ label, options, value, onChange, columns = 1 }: {
  label: string
  options: ChoiceOption<T>[]
  value: T | null
  onChange: (v: T) => void
  columns?: 1 | 2 | 3
}) {
  return (
    <fieldset>
      <legend className="mb-3 text-sm font-medium text-ink">{label}</legend>
      <div className={cx('grid gap-2', columns === 2 && 'grid-cols-2', columns === 3 && 'grid-cols-3')}>
        {options.map((o) => {
          const on = o.value === value
          return (
            <label
              key={o.value}
              className={cx(
                'flex min-h-14 cursor-pointer flex-col justify-center rounded-control px-4 py-3 ring-1 transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent-text',
                on ? 'bg-accent-soft ring-accent' : 'bg-surface ring-line hoverable',
              )}
            >
              <input type="radio" className="sr-only" checked={on} onChange={() => onChange(o.value)} name={label} />
              <span className="font-medium">{o.label}</span>
              {o.hint && <span className="mt-0.5 text-sm text-muted">{o.hint}</span>}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
