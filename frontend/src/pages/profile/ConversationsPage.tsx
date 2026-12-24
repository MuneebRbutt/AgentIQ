import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { CircleAlert, MessagesSquare, Search } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import { Link, useNavigate } from 'react-router'

import { api, unwrap, type Schemas } from '../../api/client'
import { ChannelIcon } from '../../components/ChannelIcon'
import { Badge, ButtonLink, Card, EmptyState, ErrorState, Input, Loading, PageHeader, Pagination, Segmented, StatusPill, TD, Table, cx } from '../../components/ui'
import { channelLabel } from '../../lib/channels'
import { customerLabel, summaryLine } from '../../lib/conversations'
import { formatDateTime, formatRelative } from '../../lib/format'
import { useProfile } from './useProfile'

type Status = Schemas['SessionOut']['status']
const PAGE_SIZE = 25

const FILTERS: { value: Status | ''; label: string }[] = [
  { value: '', label: 'All' },
  { value: 'open', label: 'Open' },
  { value: 'handed_off', label: 'Handed off' },
  { value: 'closed', label: 'Closed' },
]

/** Interaction logs: every conversation, newest first (FR-08-03). */
export function ConversationsPage() {
  const profile = useProfile()
  const navigate = useNavigate()
  const [status, setStatus] = useState<Status | ''>('')
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const query = useDeferredValue(search.trim().toLowerCase())

  const sessions = useQuery({
    queryKey: ['sessions', profile.id, status, page],
    queryFn: () =>
      unwrap(
        api.GET('/api/v1/profiles/{profile_id}/sessions', {
          // One row more than a page tells us whether there is a next page.
          params: { path: { profile_id: profile.id }, query: { ...(status ? { status } : {}), limit: PAGE_SIZE + 1, offset: page * PAGE_SIZE } },
        }),
      ),
    placeholderData: keepPreviousData,
  })

  const timeZone = profile.config.timezone
  const rows = (sessions.data ?? []).slice(0, PAGE_SIZE)
  const shown = query ? rows.filter((session) => `${session.customer_name ?? ''} ${session.customer_phone ?? ''} ${session.customer_email ?? ''}`.toLowerCase().includes(query)) : rows

  return (
    <>
      <PageHeader title="Conversations" description="Every conversation the assistant had, on every channel, newest first." />
      <Card flush>
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
          <Segmented
            label="Show conversations"
            value={status}
            options={FILTERS}
            onChange={(value) => {
              setStatus(value)
              setPage(0)
            }}
          />
          <div className="relative ms-auto w-full sm:w-64">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 inset-s-3 size-4 -translate-y-1/2 text-ink-3" />
            <Input aria-label="Search this page by name, phone or email" placeholder="Name, phone or email" value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 ps-9" />
          </div>
        </div>
        {sessions.isPending && <Loading className="p-5" rows={5} />}
        {sessions.isError && <ErrorState className="m-5" error={sessions.error} onRetry={() => void sessions.refetch()} />}
        {sessions.data && rows.length === 0 && (
          <EmptyState
            icon={<MessagesSquare />}
            title={status ? 'No conversations with this status' : 'No conversations yet'}
            action={
              !status && (
                <ButtonLink to={`/app/profiles/${profile.id}/console`} variant="secondary">
                  Try the test console
                </ButtonLink>
              )
            }
          >
            {status ? 'Choose another filter to see the rest.' : 'Conversations appear here as customers call, text or email, or as you test in the console.'}
          </EmptyState>
        )}
        {rows.length > 0 && (
          <div className={cx('transition-opacity', sessions.isPlaceholderData && 'opacity-60')}>
            <Table head={['Customer', 'Channel', 'Messages', 'Status', 'Last message']} label="Conversations">
              {shown.map((session) => (
                <tr
                  key={session.id}
                  onClick={(event) => {
                    if ((event.target as HTMLElement).closest('a')) return
                    navigate(session.id)
                  }}
                  className="cursor-pointer hover:bg-surface-2/60"
                >
                  <td className={TD}>
                    <Link to={session.id} className="font-medium text-ink hover:text-brand-ink dark:hover:text-brand">
                      {customerLabel(session)}
                    </Link>
                    {session.needs_review && (
                      <Badge tone="warn" className="ms-2" icon={<CircleAlert aria-hidden className="size-3" />}>
                        Needs review
                      </Badge>
                    )}
                    <span className="block max-w-sm truncate text-xs text-ink-3">{summaryLine(session, timeZone)}</span>
                  </td>
                  <td className={cx(TD, 'text-ink-2')}>
                    <span className="inline-flex items-center gap-1.5">
                      <ChannelIcon channel={session.channel} />
                      {channelLabel(session.channel)}
                    </span>
                  </td>
                  <td className={cx(TD, 'text-ink-2 tabular-nums')}>{session.turn_count}</td>
                  <td className={TD}>
                    <StatusPill status={session.status} />
                  </td>
                  <td className={cx(TD, 'whitespace-nowrap text-ink-2')} title={formatDateTime(session.updated_at)}>
                    {formatRelative(session.updated_at)}
                  </td>
                </tr>
              ))}
            </Table>
            {shown.length === 0 && <p className="px-4 py-6 text-center text-[13px] text-ink-3">Nothing on this page matches “{search}”.</p>}
          </div>
        )}
        <Pagination page={page} hasNext={(sessions.data?.length ?? 0) > PAGE_SIZE} onPage={setPage} />
      </Card>
    </>
  )
}
