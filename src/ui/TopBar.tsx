import { useNavigate } from 'react-router'
import { IconBack } from './icons'
import type { ReactNode } from 'react'

export function TopBar({ title, back = true, right, onBack, quiet }: { title?: string; back?: boolean; right?: ReactNode; onBack?: () => void; quiet?: boolean }) {
  const nav = useNavigate()
  return (
    <header className={`sticky top-0 z-10 -mx-5 mb-2 flex h-14 items-center gap-1 px-2 lg:-mx-10 lg:mb-4 lg:h-16 lg:px-7 backdrop-blur ${quiet ? 'bg-quiet/90' : 'bg-bg/90'}`} style={{ paddingTop: 'env(safe-area-inset-top)' }}>
      {back ? (
        <button aria-label="Back" onClick={onBack ?? (() => nav(-1))} className="grid size-12 place-items-center rounded-full hoverable">
          <IconBack />
        </button>
      ) : <span className="w-3" />}
      {title && <h1 className="flex-1 truncate font-display text-lg font-semibold">{title}</h1>}
      {!title && <span className="flex-1" />}
      {right}
    </header>
  )
}
