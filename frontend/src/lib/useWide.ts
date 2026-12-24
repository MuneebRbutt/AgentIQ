import { useSyncExternalStore } from 'react'

const QUERY = '(min-width: 80rem)' // Tailwind's xl

function subscribe(changed: () => void) {
  const media = window.matchMedia?.(QUERY)
  media?.addEventListener('change', changed)
  return () => media?.removeEventListener('change', changed)
}

/** Whether there is room for a list with the chosen item beside it. */
export function useWide(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia?.(QUERY).matches ?? true)
}
