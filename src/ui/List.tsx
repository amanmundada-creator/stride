import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { IconChevron } from './icons'
import { cx } from './cx'

/** A grouped list: one rounded card, hairline dividers, rows at least 56px tall. */
export function ListGroup({ children, className, label }: { children: ReactNode; className?: string; label?: string }) {
  return (
    <ul data-list aria-label={label} className={cx('divide-y divide-line overflow-hidden rounded-card bg-surface ring-1 ring-line', className)}>
      {children}
    </ul>
  )
}

type RowProps = { title: ReactNode; detail?: ReactNode; leading?: ReactNode; trailing?: ReactNode; className?: string }

function RowBody({ title, detail, leading, trailing }: RowProps) {
  return (
    <>
      {leading && <span className="shrink-0">{leading}</span>}
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        {detail && <span className="block text-sm text-muted">{detail}</span>}
      </span>
      {trailing ?? <IconChevron width={20} height={20} className="shrink-0 text-muted" />}
    </>
  )
}

const rowClass = 'flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left hoverable'

export function ListRow(props: RowProps & ({ to: string; onClick?: never } | { onClick: () => void; to?: never } | { to?: never; onClick?: never })) {
  if (props.to) return <li><Link to={props.to} className={cx(rowClass, props.className)}><RowBody {...props} /></Link></li>
  if (props.onClick) return <li><button type="button" onClick={props.onClick} className={cx(rowClass, props.className)}><RowBody {...props} /></button></li>
  return <li className={cx('flex min-h-14 items-center gap-3 px-4 py-3', props.className)}><RowBody {...props} trailing={props.trailing ?? null} /></li>
}
