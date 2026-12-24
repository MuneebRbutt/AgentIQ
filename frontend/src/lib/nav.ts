import { useEffect } from 'react'

/** The address of a page of one business: `at(id, 'bookings', bookingId)`. */
export function at(profileId: string, ...parts: string[]): string {
  return ['/app/profiles', profileId, ...parts].join('/')
}

/** Ctrl+K (or ⌘K) anywhere opens the search page. */
export function useSearchKey(open: (() => void) | null): void {
  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey)) {
        event.preventDefault()
        open?.()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])
}
