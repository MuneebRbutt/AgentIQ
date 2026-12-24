// Asks before leaving a form with unsaved changes. Covers closing or reloading the tab (the
// browser's own prompt), clicking any link inside the dashboard, and the browser's Back and
// Forward buttons (our confirm dialog). The router used here has no navigation blocker, so
// both are caught before the router sees them.
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'

// The form that is open and unsaved, if any. Chrome calls the listeners of `window` in the
// order they were added, so this one has to be there before the router's.
let onHistoryStep: ((event: PopStateEvent) => void) | null = null

/** Call once, before the router starts. */
export function watchHistory() {
  window.addEventListener('popstate', (event) => onHistoryStep?.(event))
}

export function useUnsavedGuard(dirty: boolean) {
  const navigate = useNavigate()
  // Where the person was going: an address, or steps through the browser's history.
  const [pending, setPending] = useState<string | number | null>(null)
  const goingNow = useRef(false)

  useEffect(() => {
    if (!dirty) return
    // The router numbers its history entries.
    const here = position()
    let returning = false
    function onBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
    }
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
      const anchor = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return
      const url = new URL(anchor.href, window.location.href)
      if (url.origin !== window.location.origin) return
      const to = `${url.pathname}${url.search}${url.hash}`
      if (url.pathname === window.location.pathname) return // same page: section links
      event.preventDefault()
      event.stopPropagation()
      setPending(to)
    }
    function onPopState(event: PopStateEvent) {
      if (goingNow.current) {
        goingNow.current = false
        return
      }
      if (returning) {
        returning = false
        event.stopImmediatePropagation()
        return
      }
      const steps = position() - here
      if (steps === 0 || Number.isNaN(steps)) return
      // The address has already changed: put it back, then ask.
      event.stopImmediatePropagation()
      returning = true
      window.history.go(-steps)
      setPending(steps)
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    onHistoryStep = onPopState
    document.addEventListener('click', onClick, true)
    return () => {
      onHistoryStep = null
      window.removeEventListener('beforeunload', onBeforeUnload)
      document.removeEventListener('click', onClick, true)
    }
  }, [dirty])

  const leave = useCallback(() => {
    setPending(null)
    if (pending === null) return
    goingNow.current = true
    if (typeof pending === 'number') void navigate(pending)
    else void navigate(pending)
  }, [navigate, pending])

  const stay = useCallback(() => setPending(null), [])

  return { leaving: pending !== null, leave, stay }
}

function position(): number {
  return Number((window.history.state as { idx?: number } | null)?.idx)
}
