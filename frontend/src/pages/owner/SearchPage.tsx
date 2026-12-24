import { Search } from 'lucide-react'
import { useDeferredValue } from 'react'
import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router'

import { useFoundQuery } from '../../api/operations'
import { Card, ErrorState, Loading, PageHeader, Row, StatusPill, cx } from '../../components/ui'
import { t, tn } from '../../i18n'
import { resourceName, serviceName } from '../../lib/catalog'
import { channelLabel } from '../../lib/channels'
import { customerLabel, summaryLine } from '../../lib/conversations'
import { formatBookingTime, formatRelative } from '../../lib/format'
import { at } from '../../lib/nav'
import { useProfile } from './profile-context'

const PLACES = {
  conversations: 'conversations',
  waiting: 'conversations?show=waiting',
  bookings: 'bookings',
  add: 'bookings/new',
  followUps: 'follow-ups',
  business: 'setup/business',
  services: 'setup/services',
  hours: 'setup/hours',
  bookable: 'setup/bookable',
  rules: 'setup/rules',
  questions: 'setup/questions',
  documents: 'setup/documents',
  voice: 'setup/voice',
  alerts: 'setup/alerts',
  messages: 'setup/messages',
  channels: 'setup/channels',
  try: 'setup/try',
} as const
type Place = keyof typeof PLACES
const OFTEN: Place[] = ['waiting', 'add', 'services', 'hours', 'documents', 'try']

/** One box for everything: people, bookings and what was said (from the API), and where a
 *  setting is (known here). The words are in the address, so a search can be shared. */
export function SearchPage() {
  const { id, config } = useProfile()
  const [params, setParams] = useSearchParams()
  const typed = params.get('q') ?? ''
  const query = useDeferredValue(typed.trim())
  const found = useFoundQuery(id, query)
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  const places = (Object.keys(PLACES) as Place[]).filter((place) => {
    if (words.length === 0) return OFTEN.includes(place)
    const text = `${t(`search.places.${place}.title`)} ${t(`search.places.${place}.where`)} ${t(`search.places.${place}.words`)}`.toLowerCase()
    return words.every((word) => text.includes(word))
  })
  const data = query.length >= 2 ? found.data : undefined
  const waiting = query.length >= 2 && (found.isPending || found.isPlaceholderData)
  const count = places.length + (data ? data.bookings.length + data.conversations.length + data.documents.length : 0)

  return (
    <>
      <PageHeader title={t('search.title')} description={t('search.detail')} />
      <div className="max-w-3xl space-y-5">
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute inset-s-5 top-1/2 size-5 -translate-y-1/2 text-ink-3" />
          <input
            type="search"
            // The page was opened to type in this box.
            autoFocus
            aria-label={t('search.label')}
            placeholder={t('search.placeholder')}
            value={typed}
            onChange={(event) => setParams(event.target.value ? { q: event.target.value } : {}, { replace: true })}
            className="min-h-15 w-full rounded-2xl border border-line-strong bg-surface ps-13 pe-4 text-lg placeholder:text-ink-3 focus:border-link focus:outline-2 focus:outline-link/30"
          />
        </div>
        <p role="status" className={cx('text-[13.5px] text-ink-3', words.length === 0 && 'sr-only')}>
          {words.length === 0 || waiting ? '' : tn('search.results', count)}
        </p>
        {found.isError && query.length >= 2 && <ErrorState error={found.error} onRetry={() => void found.refetch()} />}
        {waiting && <Loading rows={2} />}
        {!waiting && words.length > 0 && count === 0 && (
          <div className="rounded-2xl border border-line px-5 py-6">
            <strong>{t('search.nothing', { query })}</strong>
            <p className="text-ink-2">{t('search.nothingDetail')}</p>
          </div>
        )}
        <Group title={t('search.bookings')} show={!!data?.bookings.length}>
          {data?.bookings.map((booking) => (
            <Row
              key={booking.id}
              to={at(id, 'bookings', booking.id)}
              title={`${booking.customer.name} · ${formatBookingTime(booking.starts_at, config.timezone)}`}
              detail={`${booking.reference} · ${serviceName(config, booking.service_id)} · ${resourceName(config, booking.resource_id)}`}
              end={<StatusPill status={booking.status} />}
            />
          ))}
        </Group>
        <Group title={t('search.conversations')} show={!!data?.conversations.length}>
          {data?.conversations.map((session) => (
            <Row
              key={session.id}
              to={at(id, 'conversations', session.id)}
              title={customerLabel(session)}
              detail={`${channelLabel(session.channel)} · ${summaryLine(session, config.timezone) ?? t('conversations.noMessages')}`}
              end={<span className="text-[13px] text-ink-3">{formatRelative(session.updated_at)}</span>}
            />
          ))}
        </Group>
        <Group title={t('search.documents')} show={!!data?.documents.length}>
          {data?.documents.map((document) => (
            <Row key={document.id} to={at(id, 'setup', 'documents')} title={document.filename} />
          ))}
        </Group>
        <Group title={words.length ? t('search.pages') : t('search.often')} show={places.length > 0}>
          {places.map((place) => (
            <Row key={place} to={at(id, PLACES[place])} title={t(`search.places.${place}.title`)} end={<span className="text-sm text-ink-2">{t(`search.places.${place}.where`)}</span>} />
          ))}
        </Group>
      </div>
    </>
  )
}

function Group({ title, show, children }: { title: string; show: boolean; children: ReactNode }) {
  if (!show) return null
  return (
    <Card flush title={title}>
      {children}
    </Card>
  )
}
