import { useQuery } from '@tanstack/react-query'
import {
  BookOpen,
  CalendarDays,
  Check,
  ChevronsUpDown,
  LayoutDashboard,
  LayoutGrid,
  MessageCircleMore,
  MessagesSquare,
  PhoneCall,
  Plus,
  Send,
  Settings2,
  Siren,
} from 'lucide-react'
import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { Link, NavLink } from 'react-router'

import { api, unwrap } from '../../api/client'
import { useProfilesQuery } from '../../api/profiles'
import { humanize } from '../../lib/format'
import { DomainIcon } from '../DomainIcon'
import { Popover, cx } from '../ui'
import { Logo } from './Logo'

type Item = { to: string; label: string; icon: ReactNode; end?: boolean; badge?: number }

/** Open escalations, for the count beside "Escalations". */
function useOpenEscalations(profileId: string | null) {
  return useQuery({
    queryKey: ['escalations', profileId, 'open', 'count'],
    queryFn: () =>
      unwrap(
        api.GET('/api/v1/profiles/{profile_id}/escalations', {
          params: { path: { profile_id: profileId ?? '' }, query: { status: 'open', limit: 100 } },
        }),
      ),
    enabled: profileId !== null,
    refetchInterval: 60_000,
    retry: false,
  })
}

export function Sidebar({ profileId, onNavigate }: { profileId: string | null; onNavigate: () => void }) {
  const escalations = useOpenEscalations(profileId)
  const open = escalations.data?.length

  const groups: { title: string; items: Item[] }[] = profileId
    ? [
        {
          title: 'Monitor',
          items: [
            { to: `/app/profiles/${profileId}`, label: 'Overview', icon: <LayoutDashboard aria-hidden />, end: true },
            { to: `/app/profiles/${profileId}/conversations`, label: 'Conversations', icon: <MessagesSquare aria-hidden /> },
            { to: `/app/profiles/${profileId}/escalations`, label: 'Escalations', icon: <Siren aria-hidden />, badge: open || undefined },
          ],
        },
        {
          title: 'Operate',
          items: [
            { to: `/app/profiles/${profileId}/bookings`, label: 'Bookings', icon: <CalendarDays aria-hidden /> },
            { to: `/app/profiles/${profileId}/follow-ups`, label: 'Follow-ups', icon: <Send aria-hidden /> },
            { to: `/app/profiles/${profileId}/console`, label: 'Test console', icon: <MessageCircleMore aria-hidden /> },
          ],
        },
        {
          title: 'Configure',
          items: [
            { to: `/app/profiles/${profileId}/settings`, label: 'Settings', icon: <Settings2 aria-hidden /> },
            { to: `/app/profiles/${profileId}/knowledge`, label: 'Knowledge', icon: <BookOpen aria-hidden /> },
            { to: `/app/profiles/${profileId}/channels`, label: 'Calls, SMS & email', icon: <PhoneCall aria-hidden /> },
          ],
        },
      ]
    : [{ title: 'Workspace', items: [{ to: '/app', label: 'Business profiles', icon: <LayoutGrid aria-hidden />, end: true }] }]

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center px-4">
        <Link to="/app" onClick={onNavigate} className="rounded-lg">
          <Logo />
        </Link>
      </div>
      <div className="px-3 pb-2">
        <ProfileSwitcher profileId={profileId} onNavigate={onNavigate} />
      </div>
      <nav aria-label={profileId ? 'Profile pages' : 'Main'} className="flex-1 space-y-5 overflow-y-auto px-3 py-3">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="mb-1 px-2.5 text-xs font-medium text-ink-3">{group.title}</p>
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cx(
                        'group relative flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium transition-colors [&>svg]:size-4 [&>svg]:shrink-0',
                        isActive ? 'bg-surface text-ink shadow-card ring-1 ring-line' : 'text-ink-2 hover:bg-surface-3/60 hover:text-ink',
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId="sidebar-active-bar"
                            transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                            aria-hidden
                            className="absolute top-2 bottom-2 -left-3 w-[3px] rounded-r-full bg-brand"
                          />
                        )}
                        <span className={cx('[&>svg]:size-4', isActive ? 'text-brand' : 'text-ink-3 group-hover:text-ink-2')}>{item.icon}</span>
                        {item.label}
                        {item.badge !== undefined && (
                          <span className="ml-auto rounded-full bg-bad px-1.5 py-px text-2xs font-semibold text-white tabular-nums dark:text-[#2a0907]">
                            {item.badge >= 100 ? '99+' : item.badge}
                            <span className="sr-only"> open</span>
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <p className="flex items-center gap-1.5 border-t border-line px-5 py-3 text-xs text-ink-3">
        Operator dashboard
        <span className="ml-auto flex items-center gap-1">
          Shortcuts
          <kbd className="rounded border border-line bg-surface px-1 font-mono text-[10px] text-ink-2">?</kbd>
        </span>
      </p>
    </div>
  )
}

function ProfileSwitcher({ profileId, onNavigate }: { profileId: string | null; onNavigate: () => void }) {
  const profiles = useProfilesQuery()
  const current = profiles.data?.find((profile) => profile.id === profileId)
  return (
    <Popover
      label="Switch business profile"
      align="start"
      className="w-[15.5rem]"
      triggerClassName="flex w-[15.5rem] items-center gap-2.5 rounded-xl border border-line bg-surface px-2.5 py-2 text-left shadow-card hover:border-line-strong"
      trigger={
        <>
          {current ? <DomainIcon domain={current.domain} size="sm" /> : <span className="grid size-6 place-items-center rounded-md bg-surface-2 text-ink-3"><LayoutGrid aria-hidden className="size-3.5" /></span>}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[13px] font-medium text-ink">{current?.name ?? 'All profiles'}</span>
            <span className="block truncate text-xs text-ink-3">{current ? humanize(current.domain) : `${profiles.data?.length ?? '…'} business lines`}</span>
          </span>
          <ChevronsUpDown aria-hidden className="size-4 text-ink-3" />
        </>
      }
    >
      {(close) => (
        <div>
          <p className="px-2.5 pt-1 pb-1.5 text-xs text-ink-3">Business profiles</p>
          <ul className="max-h-72 overflow-y-auto">
            {profiles.data?.map((profile) => (
              <li key={profile.id}>
                <Link
                  to={`/app/profiles/${profile.id}`}
                  onClick={() => {
                    close()
                    onNavigate()
                  }}
                  className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] text-ink hover:bg-surface-2"
                >
                  <DomainIcon domain={profile.domain} size="sm" />
                  <span className="min-w-0 flex-1 truncate">{profile.name}</span>
                  {profile.id === profileId && <Check aria-hidden className="size-4 text-brand" />}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-1 border-t border-line pt-1">
            <Link to="/app" onClick={() => { close(); onNavigate() }} className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] text-ink-2 hover:bg-surface-2 hover:text-ink">
              <LayoutGrid aria-hidden className="size-4" />
              All profiles
            </Link>
            <Link to="/app/profiles/new" onClick={() => { close(); onNavigate() }} className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] text-ink-2 hover:bg-surface-2 hover:text-ink">
              <Plus aria-hidden className="size-4" />
              New profile
            </Link>
          </div>
        </div>
      )}
    </Popover>
  )
}
