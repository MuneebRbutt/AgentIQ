import { Building2, Gauge, LogOut, ShieldCheck } from 'lucide-react'
import { Suspense } from 'react'
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router'

import { useAdminAuth } from '../../api/admin-auth-context'
import { t } from '../../i18n'
import { LogoMark } from '../shell/Logo'
import { ThemeToggle } from '../shell/ThemeToggle'
import { Button, Loading, cx } from '../ui'

const NAV = [
  { to: '/admin', label: t('admin.overview'), icon: <Gauge aria-hidden className="size-4" />, end: true },
  { to: '/admin/businesses', label: t('admin.businesses'), icon: <Building2 aria-hidden className="size-4" />, end: false },
]

/** The admin console's frame (ADR-0015): only for the AgentIQ team, with its own login. */
export function AdminShell() {
  const { admin, checking, logout } = useAdminAuth()
  const location = useLocation()

  if (checking) {
    return (
      <div role="status" className="grid min-h-screen place-items-center">
        <span className="flex items-center gap-3 text-sm text-ink-3">
          <LogoMark className="animate-shimmer" />
          {t('account.checking')}
        </span>
      </div>
    )
  }
  if (!admin) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />

  return (
    <div className="min-h-screen">
      <div aria-hidden className="h-[3px] w-full bg-[linear-gradient(90deg,var(--admin),var(--brand))]" />
      <header className="sticky top-0 z-20 border-b border-line bg-canvas/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/admin" className="flex items-center gap-2 rounded-lg">
            <LogoMark />
            <span className="text-[15px] font-semibold text-ink">AgentIQ</span>
            <span className="inline-flex items-center gap-1 rounded-full bg-admin-soft px-2.5 py-0.5 text-xs font-medium text-admin">
              <ShieldCheck aria-hidden className="size-3" />
              {t('admin.console')}
            </span>
          </Link>
          <nav aria-label={t('admin.nav')} className="flex items-center gap-1">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cx(
                    'flex items-center gap-2 rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors',
                    isActive ? 'bg-surface-2 text-ink' : 'text-ink-3 hover:text-ink',
                  )
                }
              >
                {item.icon}
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="ms-auto flex items-center gap-2">
            <ThemeToggle />
            <span className="hidden text-[13px] text-ink-2 sm:inline">{admin.full_name}</span>
            <Button variant="ghost" size="sm" icon={<LogOut aria-hidden className="size-4" />} onClick={() => void logout()}>
              {t('account.logOut')}
            </Button>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <Suspense fallback={<Loading label={t('common.loadingPage')} />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  )
}
