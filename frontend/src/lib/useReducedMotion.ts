import { useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

function subscribe(onChange: () => void) {
  if (typeof window.matchMedia !== 'function') return () => {}
  const query = window.matchMedia(QUERY)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/** True when the person asked their device for less movement. Browsers that can't say
 *  (and tests) count as yes, so nothing waits for an animation. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, () => typeof window.matchMedia !== 'function' || window.matchMedia(QUERY).matches)
}
