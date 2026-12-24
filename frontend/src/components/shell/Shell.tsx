import { Menu } from 'lucide-react'
import { Suspense, useState } from 'react'
import type { ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'

import { t } from '../../i18n'
import { useTheme } from '../../lib/theme'
import { Badge, Loading, cx } from '../ui'
import { Logo } from './Logo'

export type MenuItem = { to: string; label: string; icon: ReactNode; end?: boolean; waiting?: number }

type ShellProps = {
  home: string
  /** Whose console this is: the business, or the AgentIQ team. */
  who: ReactNode
  /** Between that card and the menu, for example the search box. */
  tools?: ReactNode
  items: MenuItem[]
  account: string
  onSignOut: () => void
}

/** The frame of the owner dashboard and the admin console: the menu beside the page, or
 *  above it behind a "Menu" button on small screens. */
export function Shell({ home, who, tools, items, account, onSignOut }: ShellProps) {
  // The menu belongs to the page it was opened on, so going somewhere closes it.
  const location = useLocation()
  const [openOn, setOpenOn] = useState<string | null>(null)
  const open = openOn === location.key

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <a href="#main" className="sr-only z-[70] rounded-xl bg-surface px-4 py-3 font-bold focus:not-sr-only focus:fixed focus:inset-s-3 focus:top-3">
        {t('nav.skip')}
      </a>
      <aside className="flex flex-col gap-4 border-line bg-surface-2 px-4 py-3 max-lg:border-b lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:border-e lg:px-3.5 lg:py-5">
        <div className="flex items-center justify-between lg:px-2">
          <Link to={home} className="rounded-lg">
            <Logo />
          </Link>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="menu"
            onClick={() => setOpenOn(open ? null : location.key)}
            className="inline-flex h-11 items-center gap-2 rounded-full border border-line-strong bg-surface px-4 font-bold lg:hidden"
          >
            <Menu aria-hidden className="size-[18px]" />
            {t('nav.menu')}
          </button>
        </div>
        <div id="menu" className={cx('flex-1 flex-col gap-4 lg:flex', open ? 'flex' : 'hidden')}>
          {who}
          {tools}
          <nav aria-label={t('nav.main')}>
            <ul className="flex flex-col gap-1 text-sm">
              {items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      cx(
                        'flex h-11 items-center gap-2.5 rounded-xl border px-2.5 [&_svg]:size-[18px]',
                        isActive ? 'border-line bg-surface font-bold text-ink [&_svg]:text-link' : 'border-transparent font-medium text-ink-2 hover:bg-surface-3 [&_svg]:text-ink-3',
                      )
                    }
                  >
                    {item.icon}
                    {item.label}
                    {!!item.waiting && (
                      <Badge tone="warn" className="ms-auto">
                        <span aria-hidden>{item.waiting >= 100 ? '99+' : item.waiting}</span>
                        <span className="sr-only">{t('nav.waiting', { count: item.waiting })}</span>
                      </Badge>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="mt-auto px-2 text-[13px] text-ink-3">
            <p className="truncate">{account}</p>
            <div className="flex gap-4">
              <ThemeSwitch />
              <button type="button" onClick={onSignOut} className="min-h-11 font-semibold hover:text-ink">
                {t('account.signOut')}
              </button>
            </div>
          </div>
        </div>
      </aside>
      <main id="main" className="w-full max-w-[1280px] min-w-0 px-4 pt-6 pb-12 sm:px-8 lg:px-10 lg:pt-8">
        <Suspense fallback={<Loading label={t('common.loadingPage')} />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  )
}

function ThemeSwitch() {
  const { dark, setDark } = useTheme()
  return (
    <button type="button" onClick={() => setDark(!dark)} className="min-h-11 font-semibold hover:text-ink">
      {dark ? t('nav.lightMode') : t('nav.darkMode')}
    </button>
  )
}
