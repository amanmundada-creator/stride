import { useSyncExternalStore } from 'react'
import type { ThemePref } from '../db/schema'

const KEY = 'stride.theme'
const listeners = new Set<() => void>()
const mq = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-color-scheme: dark)') : null

export function getThemePref(): ThemePref {
  return (localStorage.getItem(KEY) as ThemePref) || 'system'
}

export function applyTheme(pref = getThemePref()) {
  const dark = pref === 'dark' || (pref === 'system' && !!mq?.matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  // The status bar matches the dawn band at the top of Today, in the theme the student picked.
  document.querySelectorAll('meta[name=theme-color]').forEach((m) => m.setAttribute('content', dark ? '#1e1145' : '#2a1670'))
}

export function setThemePref(pref: ThemePref) {
  localStorage.setItem(KEY, pref)
  applyTheme(pref)
  listeners.forEach((l) => l())
}

mq?.addEventListener('change', () => applyTheme())

export const useThemePref = () =>
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, getThemePref)
