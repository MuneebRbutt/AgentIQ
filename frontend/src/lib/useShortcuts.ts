// Dashboard-wide keys: Ctrl/Cmd+K opens the palette, "?" the shortcuts list, and "g"
// followed by a page key jumps to that page of the current profile.
import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'

import { PROFILE_PAGES, isTyping, profilePath } from './profilePages'

export function useShortcuts({ profileId, openPalette, openShortcuts }: { profileId: string | null; openPalette: () => void; openShortcuts: () => void }) {
  const navigate = useNavigate()
  const pending = useRef(0)

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        openPalette()
        return
      }
      if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return
      if (document.querySelector('[aria-modal="true"]')) return
      if (event.key === '?') {
        event.preventDefault()
        openShortcuts()
        return
      }
      const key = event.key.toLowerCase()
      if (pending.current > Date.now()) {
        pending.current = 0
        if (key === 'p') {
          navigate('/app')
          return
        }
        const page = PROFILE_PAGES.find((item) => item.key === key)
        if (page && profileId) navigate(profilePath(profileId, page.segment))
        return
      }
      if (key === 'g') pending.current = Date.now() + 1200
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [navigate, profileId, openPalette, openShortcuts])
}
