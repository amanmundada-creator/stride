import { useSyncExternalStore } from 'react'
import { keyStore } from './keyStore'

export const useUnlocked = () => useSyncExternalStore(keyStore.subscribe, keyStore.isUnlocked)
