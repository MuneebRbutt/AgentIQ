import { useEffect } from 'react'

// What index.html gives the tab: the landing page's title.
const HOME = document.title

/** Names the browser tab after the page, so open tabs, the history and screen readers can tell pages apart. */
export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} · AgentIQ`
    return () => {
      document.title = HOME
    }
  }, [title])
}
