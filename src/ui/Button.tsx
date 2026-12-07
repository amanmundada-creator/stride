import type { ButtonHTMLAttributes } from 'react'
import { cx } from './cx'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'

const styles: Record<Variant, string> = {
  primary: 'bg-accent text-accent-ink font-semibold active:brightness-95',
  secondary: 'bg-surface-2 text-ink font-medium hoverable',
  ghost: 'bg-transparent text-ink font-medium hoverable',
  danger: 'bg-transparent text-danger font-medium border border-line hoverable',
}

export function Button({ variant = 'primary', block, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; block?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        'inline-flex min-h-13 items-center justify-center gap-2 rounded-control px-5 text-base transition-[transform,background-color,filter] duration-150 ease-out active:scale-[0.98] disabled:opacity-45 disabled:active:scale-100',
        styles[variant],
        block && 'w-full',
        className,
      )}
    />
  )
}
