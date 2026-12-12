import { ChevronRight, Menu, Search } from 'lucide-react'
import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { Link, Navigate, Outlet, useLocation, useMatch } from 'react-router'

import { useAuth } from '../../api/auth-context'
import { useProfileQuery } from '../../api/profiles'
import { useShortcuts } from '../../lib/useShortcuts'
import { IconButton, Loading, cx } from '../ui'
import { CommandPalette } from './CommandPalette'
import { HealthIndicator } from './HealthIndicator'
import { LogoMark } from './Logo'
import { OperatorMenu } from './OperatorMenu'
import { ShortcutsDialog } from './ShortcutsDialog'
import { Sidebar } from './Sidebar'
import { ThemeToggle } from './ThemeToggle'

// Visitors who open `/` get the public landing page instead of the login screen.
const LandingPage = lazy(async () => ({ default: (await import('../../pages/LandingPage')).LandingPage }))

const noop = () => {}

const SECTIONS: Record<string, string> = {
  settings: 'Settings',
  knowledge: 'Knowledge',
  channels: 'Calls, SMS & email',
  console: 'Test console',
  conversations: 'Conversations',
  escalations: 'Escalations',
  bookings: 'Bookings',
  'follow-ups': 'Follow-ups',
}

/** Every page after login: the sidebar, the top bar, then the page. */
export function AppShell() {
  const { operator, checking, notice } = useAuth()
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const match = useMatch('/profiles/:profileId/*')
  const profileId = match && match.params.profileId !== 'new' ? (match.params.profileId ?? null) : null
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const openPalette = useCallback(() => setPaletteOpen(true), [])
  const openShortcuts = useCallback(() => {
    setPaletteOpen(false)
    setShortcutsOpen(true)
  }, [])
  useShortcuts({ profileId: operator ? profileId : null, openPalette: operator ? openPalette : noop, openShortcuts: operator ? openShortcuts : noop })

  // Close the mobile menu on Escape.
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [menuOpen])

  if (checking) {
    return (
      <div role="status" className="grid min-h-screen place-items-center">
        <span className="flex items-center gap-3 text-sm text-ink-3">
          <LogoMark className="animate-shimmer" />
          Checking your login…
        </span>
      </div>
    )
  }
  if (!operator) {
    // A session that just ended goes to the login page with its notice, wherever it was.
    if (location.pathname === '/' && !notice) {
      return (
        <Suspense fallback={<Loading label="Loading…" className="p-6" />}>
          <LandingPage />
        </Suspense>
      )
    }
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[17rem_1fr]">
      <a href="#main" className="sr-only z-[70] rounded-md bg-surface px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2">
        Skip to content
      </a>
      {menuOpen && <div aria-hidden className="fixed inset-0 z-30 animate-fade-in bg-[#0b0e13]/40 lg:hidden" onClick={() => setMenuOpen(false)} />}
      <aside
        id="sidebar"
        className={cx(
          'fixed inset-y-0 left-0 z-40 w-[17rem] border-r border-line bg-surface-2 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0',
          menuOpen ? 'visible translate-x-0 shadow-pop' : 'invisible -translate-x-full lg:visible',
        )}
      >
        <Sidebar profileId={profileId} onNavigate={() => setMenuOpen(false)} />
      </aside>
      <div className="min-w-0">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-line bg-canvas/85 px-4 backdrop-blur-md sm:px-6">
          <IconButton label="Open menu" className="lg:hidden" aria-controls="sidebar" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
            <Menu aria-hidden className="size-5" />
          </IconButton>
          <Breadcrumbs profileId={profileId} section={match?.params['*']?.split('/')[0] ?? ''} />
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={openPalette}
              aria-label="Search and jump (Ctrl+K)"
              className="mr-1 flex h-9 items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-[13px] text-ink-3 shadow-card transition-colors hover:border-line-strong hover:text-ink-2 md:w-56"
            >
              <Search aria-hidden className="size-4" />
              <span className="hidden md:inline">Jump to…</span>
              <kbd className="ml-auto hidden rounded border border-line bg-surface-2 px-1.5 font-mono text-[10px] md:inline">Ctrl K</kbd>
            </button>
            <HealthIndicator />
            <ThemeToggle />
            <span aria-hidden className="mx-1 h-5 w-px bg-line" />
            <OperatorMenu />
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Suspense fallback={<Loading label="Loading the page…" />}>
            <div key={location.pathname} className="animate-page-in">
              <Outlet />
            </div>
          </Suspense>
        </main>
        <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} profileId={profileId} onShowShortcuts={openShortcuts} />
        <ShortcutsDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      </div>
    </div>
  )
}

function Breadcrumbs({ profileId, section }: { profileId: string | null; section: string }) {
  const profile = useProfileQuery(profileId)
  const location = useLocation()
  const crumbs: { to?: string; label: string }[] = [{ to: '/', label: 'Profiles' }]
  if (location.pathname === '/profiles/new') crumbs.push({ label: 'New profile' })
  if (profileId) {
    crumbs.push({ to: section ? `/profiles/${profileId}` : undefined, label: profile.data?.name ?? '…' })
    if (section) crumbs.push({ label: SECTIONS[section] ?? section })
  }
  if (crumbs.length === 1) crumbs[0] = { label: 'Profiles' }
  return (
    <nav aria-label="Breadcrumb" className="hidden min-w-0 sm:block">
      <ol className="flex items-center gap-1 text-[13px]">
        {crumbs.map((crumb, index) => (
          <li key={index} className="flex min-w-0 items-center gap-1">
            {index > 0 && <ChevronRight aria-hidden className="size-3.5 shrink-0 text-ink-3" />}
            {crumb.to ? (
              <Link to={crumb.to} className="truncate text-ink-3 hover:text-ink">
                {crumb.label}
              </Link>
            ) : (
              <span aria-current="page" className="truncate font-medium text-ink">
                {crumb.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
