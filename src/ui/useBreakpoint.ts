import { useSyncExternalStore } from 'react'

export type Breakpoint = 'base' | 'md' | 'lg'
const md = typeof matchMedia !== 'undefined' ? matchMedia('(min-width: 768px)') : null
const lg = typeof matchMedia !== 'undefined' ? matchMedia('(min-width: 1024px)') : null
const get = (): Breakpoint => (lg?.matches ? 'lg' : md?.matches ? 'md' : 'base')

/** The current layout breakpoint (matches Tailwind's md and lg), for things CSS can't size, like the ring's SVG. */
export function useBreakpoint(): Breakpoint {
  return useSyncExternalStore((cb) => {
    md?.addEventListener('change', cb); lg?.addEventListener('change', cb)
    return () => { md?.removeEventListener('change', cb); lg?.removeEventListener('change', cb) }
  }, get, () => 'base')
}
