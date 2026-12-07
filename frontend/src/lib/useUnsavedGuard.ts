// Asks before leaving a form with unsaved changes (profile editor). Covers closing or
// reloading the tab (the browser's own prompt) and clicking any link inside the dashboard
// (our confirm dialog). The router used here has no navigation blocker, so links are
// caught on the way down, before the router sees the click.
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'

export function useUnsavedGuard(dirty: boolean) {
  const navigate = useNavigate()
  const [pending, setPending] = useState<string | null>(null)

  useEffect(() => {
    if (!dirty) return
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
    window.addEventListener('beforeunload', onBeforeUnload)
    document.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload)
      document.removeEventListener('click', onClick, true)
    }
  }, [dirty])

  const leave = useCallback(() => {
    const to = pending
    setPending(null)
    if (to) navigate(to)
  }, [navigate, pending])

  const stay = useCallback(() => setPending(null), [])

  return { leaving: pending !== null, leave, stay }
}
