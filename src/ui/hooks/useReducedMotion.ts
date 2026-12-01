import { useSyncExternalStore } from 'react'
import { usePrefs } from './usePrefs'

const QUERY = '(prefers-reduced-motion: reduce)'

function subscribe(cb: () => void) {
  if (typeof window.matchMedia !== 'function') return () => {}
  const mq = window.matchMedia(QUERY)
  mq.addEventListener('change', cb)
  return () => mq.removeEventListener('change', cb)
}
const getSnapshot = () => typeof window.matchMedia === 'function' && window.matchMedia(QUERY).matches

/** True when motion should be reduced: OS preference (unless Settings says Off) or Settings "On". */
export function useReducedMotion(): boolean {
  const { prefs } = usePrefs()
  const os = useSyncExternalStore(subscribe, getSnapshot, () => false)
  if (prefs.motion === 'reduced') return true
  if (prefs.motion === 'full') return false
  return os
}
