// The journal key lives only in this module's memory. It is never written to
// IndexedDB, localStorage, or anywhere else. Reloading the page or locking
// drops it, and the passphrase is needed again.

let key: CryptoKey | null = null
let lockTimer: ReturnType<typeof setTimeout> | null = null
let lockAfterMs = 5 * 60_000
const listeners = new Set<() => void>()

const emit = () => listeners.forEach((l) => l())

export const keyStore = {
  get: () => key,
  isUnlocked: () => key !== null,
  set(k: CryptoKey) {
    key = k
    keyStore.touch()
    emit()
  },
  lock() {
    key = null
    if (lockTimer) clearTimeout(lockTimer)
    lockTimer = null
    emit()
  },
  setLockAfterMinutes(min: number) {
    lockAfterMs = Math.max(1, min) * 60_000
    if (key) keyStore.touch()
  },
  /** Call on user activity. Restarts the inactivity timer. */
  touch() {
    if (!key) return
    if (lockTimer) clearTimeout(lockTimer)
    lockTimer = setTimeout(() => keyStore.lock(), lockAfterMs)
  },
  subscribe(l: () => void) {
    listeners.add(l)
    return () => listeners.delete(l)
  },
}
