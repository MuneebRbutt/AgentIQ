import { MessageSquare } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'

import { useSessionsQuery, type Session } from '../../api/operations'
import { BackLink, Badge, ButtonLink, Card, EmptyState, ErrorState, Loading, PageHeader, Pagination, Segmented, cx } from '../../components/ui'
import { t } from '../../i18n'
import { channelLabel } from '../../lib/channels'
import { customerLabel, summaryLine } from '../../lib/conversations'
import { formatRelative } from '../../lib/format'
import { at } from '../../lib/nav'
import type { Tone } from '../../lib/status'
import { ConversationView } from './ConversationView'
import { useProfile } from './profile-context'

const PAGE = 20
type Show = 'all' | 'waiting' | 'booked'

const FILTERS: { value: Show; label: string }[] = [
  { value: 'all', label: t('conversations.all') },
  { value: 'waiting', label: t('conversations.waiting') },
  { value: 'booked', label: t('conversations.booked') },
]
const EMPTY = {
  all: { title: 'conversations.none', detail: 'conversations.noneDetail' },
  waiting: { title: 'conversations.noneWaiting', detail: 'conversations.noneWaitingDetail' },
  booked: { title: 'conversations.noneBooked', detail: 'conversations.noneDetail' },
} as const

/** Every conversation, next to the one that is open. On a phone the list and the
 *  conversation are two pages, as in any messaging app (FR-08-03). */
export function ConversationsPage() {
  const profile = useProfile()
  const { sessionId } = useParams()
  const [params, setParams] = useSearchParams()
  const [page, setPage] = useState(0)
  const show = FILTERS.find((filter) => filter.value === params.get('show'))?.value ?? 'all'
  // One extra row tells whether there is another page.
  const sessions = useSessionsQuery(profile.id, { show: show === 'all' ? undefined : show, limit: PAGE + 1, offset: page * PAGE })
  const rows = sessions.data?.slice(0, PAGE) ?? []
  const openId = sessionId ?? rows[0]?.id
  const search = show === 'all' ? '' : `?show=${show}`

  function choose(next: Show) {
    setPage(0)
    setParams(next === 'all' ? {} : { show: next }, { replace: true })
  }

  return (
    <>
      <div className={cx(sessionId && 'max-lg:hidden')}>
        <PageHeader
          title={t('conversations.title')}
          description={t('conversations.detail')}
          actions={<Segmented label={t('conversations.show')} value={show} options={FILTERS} onChange={choose} />}
        />
      </div>
      {sessionId && (
        <div className="lg:hidden">
          <BackLink to={at(profile.id, 'conversations') + search}>{t('conversations.back')}</BackLink>
        </div>
      )}
      {sessions.isPending && <Loading rows={6} />}
      {sessions.isError && <ErrorState error={sessions.error} onRetry={() => void sessions.refetch()} />}
      {sessions.data && rows.length === 0 && !sessionId && (
        <Card flush>
          <EmptyState
            icon={<MessageSquare aria-hidden />}
            title={t(EMPTY[show].title)}
            action={show === 'all' && <ButtonLink to={at(profile.id, 'setup', 'try')}>{t('conversations.noneTry')}</ButtonLink>}
          >
            {t(EMPTY[show].detail)}
          </EmptyState>
        </Card>
      )}
      {(rows.length > 0 || sessionId) && (
        <div className="grid items-start gap-5 lg:grid-cols-[260px_minmax(0,1fr)]">
          <nav aria-label={t('conversations.list')} className={cx('lg:sticky lg:top-6', sessionId && 'max-lg:hidden')}>
            <ul className="overflow-hidden rounded-2xl border border-line bg-surface lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
              {rows.map((session) => (
                <Person key={session.id} session={session} to={at(profile.id, 'conversations', session.id) + search} open={session.id === openId} chosen={session.id === sessionId} timeZone={profile.config.timezone} />
              ))}
            </ul>
            <Pagination page={page} hasNext={(sessions.data?.length ?? 0) > PAGE} onPage={setPage} />
          </nav>
          {openId && (
            <div className={cx('min-w-0', !sessionId && 'max-lg:hidden')}>
              <ConversationView key={openId} sessionId={openId} />
            </div>
          )}
        </div>
      )}
    </>
  )
}

function Person({ session, to, open, chosen, timeZone }: { session: Session; to: string; open: boolean; chosen: boolean; timeZone: string }) {
  const tag = tagOf(session)
  return (
    <li className="border-b border-line last:border-b-0">
      {/* On a phone nothing is open yet, so only a chosen row is marked there. */}
      <Link to={to} aria-current={chosen ? 'page' : undefined} className={cx('block px-4 py-3.5 -outline-offset-3 hover:bg-surface-2', open && 'lg:bg-brand-soft')}>
        <span className="flex justify-between gap-2">
          <strong className="min-w-0 truncate text-sm">{customerLabel(session)}</strong>
          <span className="shrink-0 text-xs text-ink-3">{formatRelative(session.updated_at)}</span>
        </span>
        <span className="mt-0.5 mb-2 line-clamp-2 block text-[13.5px] text-ink-2">{summaryLine(session, timeZone) ?? t('conversations.noMessages')}</span>
        <span className="flex items-center gap-2">
          <Badge tone={tag.tone} className={cx(open && tag.tone === 'brand' && 'lg:bg-surface')}>{tag.label}</Badge>
          <span className="text-xs text-ink-3">{channelLabel(session.channel)}</span>
        </span>
      </Link>
    </li>
  )
}

/** What matters most about a conversation, in one word. */
function tagOf(session: Session): { label: string; tone: Tone } {
  if (session.escalation_status === 'open') return { label: t('conversations.waiting'), tone: 'warn' }
  if (session.escalation_status === 'acknowledged') return { label: t('status.acknowledged'), tone: 'brand' }
  if (session.status === 'open') return { label: t('status.open'), tone: 'brand' }
  if (session.summary?.kind === 'booked' || session.summary?.kind === 'changed') return { label: t('conversations.tagBooked'), tone: 'good' }
  if (session.summary?.kind === 'cancelled') return { label: t('conversations.tagCancelled'), tone: 'neutral' }
  if (session.needs_review) return { label: t('status.needs_review'), tone: 'warn' }
  return { label: t('conversations.tagAnswered'), tone: 'neutral' }
}
