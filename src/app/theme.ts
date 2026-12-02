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
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#13110e' : '#f5f1e8')
}

export function setThemePref(pref: ThemePref) {
  localStorage.setItem(KEY, pref)
  applyTheme(pref)
  listeners.forEach((l) => l())
}

mq?.addEventListener('change', () => applyTheme())

export const useThemePref = () =>
  useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, getThemePref)
