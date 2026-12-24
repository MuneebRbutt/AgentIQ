import { Bot, CalendarDays, House, MessageSquare, Search, Send } from 'lucide-react'
import { useCallback, useRef } from 'react'
import { Link, Navigate, useLocation, useMatch } from 'react-router'

import { useAuth } from '../../api/auth-context'
import { isMissing, useChannelsQuery, useProfileQuery, useWaitingQuery } from '../../api/profiles'
import { t } from '../../i18n'
import { isAnswering } from '../../lib/channels'
import { at, useSearchKey } from '../../lib/nav'
import { CheckingLogin } from './CheckingLogin'
import { Shell, type MenuItem } from './Shell'

/** The owner dashboard: everything after an owner logs in (ADR-0015). A login belongs to
 *  one business, so there is nothing to choose or switch (ADR-0019). */
export function AppShell() {
  const { operator, checking, logout } = useAuth()
  const location = useLocation()
  const match = useMatch('/app/profiles/:profileId/*')
  const asked = (operator && match?.params.profileId) || null
  // No menu around a business that isn't theirs: every link in it would lead nowhere.
  const profileId = isMissing(useProfileQuery(asked).error) ? null : asked
  const waiting = useWaitingQuery(profileId)
  // The key clicks the link, so a page with unsaved changes asks first, as it does for any link.
  const search = useRef<HTMLAnchorElement>(null)
  const openSearch = useCallback(() => search.current?.click(), [])
  useSearchKey(profileId ? openSearch : null)

  if (checking) return <CheckingLogin />
  // A session that just ended goes to the login page with its notice, wherever it was.
  if (!operator) return <Navigate to="/login" replace state={{ from: location.pathname }} />

  const items: MenuItem[] = profileId
    ? [
        { to: at(profileId), end: true, label: t('nav.home'), icon: <House aria-hidden /> },
        { to: at(profileId, 'conversations'), label: t('nav.conversations'), icon: <MessageSquare aria-hidden />, waiting: waiting.data },
        { to: at(profileId, 'bookings'), label: t('nav.bookings'), icon: <CalendarDays aria-hidden /> },
        { to: at(profileId, 'follow-ups'), label: t('nav.followUps'), icon: <Send aria-hidden /> },
        { to: at(profileId, 'setup'), label: t('nav.assistant'), icon: <Bot aria-hidden /> },
      ]
    : []

  return (
    <Shell
      home={profileId ? at(profileId) : '/app'}
      who={profileId && <BusinessCard profileId={profileId} />}
      tools={
        profileId && (
          <Link
            ref={search}
            to={at(profileId, 'search')}
            className="flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm text-ink-3 hover:border-line-strong"
          >
            <Search aria-hidden className="size-4" />
            {t('nav.search')}
            <kbd className="ms-auto font-mono text-xs">Ctrl K</kbd>
          </Link>
        )
      }
      items={items}
      account={operator.full_name}
      onSignOut={() => void logout()}
    />
  )
}

/** Whose dashboard this is, and whether its assistant can be reached. */
function BusinessCard({ profileId }: { profileId: string }) {
  const profile = useProfileQuery(profileId)
  const channels = useChannelsQuery(profileId)
  if (!profile.data) return null
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2.5">
      <p className="truncate text-sm font-semibold">{profile.data.name}</p>
      {channels.data && <p className="text-[12.5px] text-ink-3">{isAnswering(channels.data) ? t('nav.answering') : t('nav.notAnswering')}</p>}
    </div>
  )
}
