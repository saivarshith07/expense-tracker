import { useSyncExternalStore } from 'react'

function watch(callback: () => void) {
  addEventListener('online', callback)
  addEventListener('offline', callback)
  return () => { removeEventListener('online', callback); removeEventListener('offline', callback) }
}

export const useOnline = () => useSyncExternalStore(watch, () => navigator.onLine)
