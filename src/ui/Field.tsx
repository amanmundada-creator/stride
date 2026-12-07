import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cx } from './cx'

export function Field({ label, hint, error, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode; error?: string }) {
  const id = useId()
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-ink">{label}</label>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={hint || error ? `${id}-d` : undefined}
        {...rest}
        className="h-14 w-full rounded-control bg-surface px-4 text-ink ring-1 ring-line placeholder:text-muted/70 focus:ring-2 focus:ring-accent focus:outline-none"
      />
      {(hint || error) && (
        <p id={`${id}-d`} className={cx('mt-2 text-sm', error ? 'text-danger' : 'text-muted')}>{error ?? hint}</p>
      )}
    </div>
  )
}
