import { useState } from 'react'
import { TopBar } from '../../ui/TopBar'
import { cx } from '../../ui/cx'
import { RESOURCES, RESOURCE_CATEGORY_LABEL, type Resource, type ResourceCategory } from './resources'

export const HEALTH_NOTE = 'For anything about your health, check with a doctor or qualified trainer.'

/** Reading as one flat list, with a single disclaimer for the whole list. */
export function ReadingList({ resources }: { resources: Resource[] }) {
  const health = resources.some((r) => r.health)
  return (
    <div>
      <ul className="divide-y divide-line overflow-hidden rounded-[22px] bg-surface ring-1 ring-line">
        {resources.map((r) => (
          <li key={r.id} className="px-5 py-4">
            <h3 className="font-display text-lg leading-snug font-semibold">{r.title}</h3>
            <p className="mt-1.5 max-w-[68ch] text-[15px] leading-relaxed text-muted">{r.body}</p>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">General information, not medical advice.{health && ` ${HEALTH_NOTE}`}</p>
    </div>
  )
}

export function ResourcesLibrary() {
  const [cat, setCat] = useState<ResourceCategory | 'all'>('all')
  const list = cat === 'all' ? RESOURCES : RESOURCES.filter((r) => r.category === cat)
  const cats = Object.keys(RESOURCE_CATEGORY_LABEL) as ResourceCategory[]
  return (
    <div className="pb-10">
      <TopBar title="Reading" />
      <p className="text-muted">Short, practical reads. General information only, not medical advice.</p>
      <div role="radiogroup" aria-label="Topic" className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
        {(['all', ...cats] as const).map((c) => (
          <button key={c} role="radio" aria-checked={cat === c} onClick={() => setCat(c)}
            className={cx('h-10 shrink-0 rounded-full px-4 text-sm font-medium ring-1', cat === c ? 'bg-accent text-accent-ink ring-accent' : 'bg-surface text-ink ring-line')}>
            {c === 'all' ? 'All' : RESOURCE_CATEGORY_LABEL[c]}
          </button>
        ))}
      </div>
      <div className="mt-4"><ReadingList resources={list} /></div>
    </div>
  )
}
