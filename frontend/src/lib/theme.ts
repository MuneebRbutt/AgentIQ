// Light or dark. The system setting decides until somebody chooses; the choice is then
// remembered in this browser. index.html applies it before the first paint, so the page
// never flashes the wrong one.
import { useCallback, useEffect, useState } from 'react'

const KEY = 'agentiq.theme'

function savedTheme(): 'light' | 'dark' | null {
  try {
    const saved = localStorage.getItem(KEY)
    return saved === 'light' || saved === 'dark' ? saved : null
  } catch {
    return null
  }
}

const system = () => (typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null)

export function useTheme() {
  const [dark, show] = useState(() => (savedTheme() ?? (system()?.matches ? 'dark' : 'light')) === 'dark')

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  // Follow the system while nobody has chosen here.
  useEffect(() => {
    const query = system()
    if (!query) return
    const onChange = () => savedTheme() === null && show(query.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const setDark = useCallback((next: boolean) => {
    try {
      localStorage.setItem(KEY, next ? 'dark' : 'light')
    } catch {
      // Storage blocked: the choice lasts until the page reloads.
    }
    show(next)
  }, [])

  return { dark, setDark }
}
