import { useState } from 'react'
import { Link } from 'react-router'

import { useAuth } from '../../api/auth-context'
import { useBookingsQuery, useLiveCallsQuery, useSessionsQuery, type LiveCall } from '../../api/operations'
import { useAnalyticsQuery, useEscalationsQuery, type Escalation } from '../../api/profiles'
import type { Schemas } from '../../api/client'
import { Bars } from '../../components/Bars'
import { EqBars } from '../../components/EqBars'
import { MoodCount } from '../../components/MoodCount'
import { ButtonLink, Card, CardLink, ErrorState, Loading, PageHeader, Row, Segmented, Stat, StatusPill } from '../../components/ui'
import { t, tn } from '../../i18n'
import { byNight, resourceName, serviceName } from '../../lib/catalog'
import { channelLabel } from '../../lib/channels'
import { addDays, dayOf, formatDay, minutesOf } from '../../lib/days'
import { reasonLine, waitingName } from '../../lib/escalations'
import { formatClock, formatElapsed, formatMs, formatNumber, formatPercent, formatRelative } from '../../lib/format'
import { at } from '../../lib/nav'
import { useNow } from '../../lib/useNow'
import { FirstSteps } from './FirstSteps'
import { useProfile } from './profile-context'

// This many test chats without one real customer still counts as being in use.
const TRIES = 20
type Analytics = Schemas['Analytics']

const PERIODS = [
  { value: 1, label: t('home.day') },
  { value: 7, label: t('home.week') },
  { value: 30, label: t('home.month') },
]

/** Until the first real customer, home is the list of steps to get there. */
export function HomePage() {
  const { id } = useProfile()
  const sessions = useSessionsQuery(id, { limit: TRIES })
  if (sessions.isPending) return <Loading rows={6} />
  const onlyTries = sessions.data && sessions.data.length < TRIES && sessions.data.every((session) => session.channel === 'text')
  return onlyTries ? <FirstSteps /> : <Today />
}

function Today() {
  const profile = useProfile()
  const { operator } = useAuth()
  const [days, setDays] = useState(7)
  const now = useNow(60_000)
  const waiting = useEscalationsQuery(profile.id)
  const analytics = useAnalyticsQuery(profile.id, days, true)

  const hour = minutesOf(now, profile.config.timezone) / 60
  const greeting = hour < 12 ? 'home.morning' : hour < 17 ? 'home.afternoon' : 'home.evening'
  const name = operator?.full_name.split(' ')[0] ?? ''

  return (
    <>
      <PageHeader
        title={t(greeting, { name })}
        description={waiting.data && (waiting.data.length ? tn('home.waiting', waiting.data.length) : t('home.nobodyWaiting'))}
        actions={<Segmented label={t('home.period')} value={days} options={PERIODS} onChange={setDays} />}
      />
      <div className="space-y-5">
        {!!waiting.data?.length && <NeedsYou profileId={profile.id} waiting={waiting.data} />}
        <LiveCalls profileId={profile.id} />
        {analytics.isPending && <Loading />}
        {analytics.isError && <ErrorState error={analytics.error} onRetry={() => void analytics.refetch()} />}
        {analytics.data && <Figures data={analytics.data} />}
        <div className="grid items-start gap-5 lg:grid-cols-2 xl:grid-cols-[1.3fr_1fr_1fr]">
          <ComingUp now={now} />
          {analytics.data && (
            <>
              <WhatItDid data={analytics.data} />
              <Card title={t('home.sounded')} description={t('home.soundedNote')}>
                <MoodCount
                  counts={{
                    happy: analytics.data.sentiment.positive ?? 0,
                    calm: analytics.data.sentiment.neutral ?? 0,
                    upset: analytics.data.sentiment.negative ?? 0,
                  }}
                />
                {!!analytics.data.conversations.needs_review && (
                  <p className="mt-4 text-[13px] text-ink-3">{tn('home.soundedUnsure', analytics.data.conversations.needs_review)}</p>
                )}
              </Card>
            </>
          )}
        </div>
      </div>
    </>
  )
}

function NeedsYou({ profileId, waiting }: { profileId: string; waiting: Escalation[] }) {
  return (
    <Card flush title={t('home.needsYou')} actions={waiting.length > 3 && <CardLink to={`${at(profileId, 'conversations')}?show=waiting`}>{t('common.viewAll')}</CardLink>} className="border-warn-line!">
      {waiting.slice(0, 3).map((item) => (
        <Row
          key={item.id}
          title={
            <>
              {waitingName(item)} <span className="font-normal text-ink-2">· {reasonLine(item.reasons)}</span>
            </>
          }
          detail={`${channelLabel(item.channel)} · ${formatRelative(item.created_at)}`}
          end={
            <ButtonLink to={at(profileId, 'conversations', item.session_id)} variant={item.customer_phone ? 'primary' : 'secondary'}>
              {item.customer_phone ? t('home.callBack') : t('home.handle')}
            </ButtonLink>
          }
        />
      ))}
    </Card>
  )
}

function LiveCalls({ profileId }: { profileId: string }) {
  const live = useLiveCallsQuery(profileId)
  if (!live.data?.length) return null
  const [first, ...others] = live.data
  return <LiveBar profileId={profileId} call={first} others={others.length} />
}

function LiveBar({ profileId, call, others }: { profileId: string; call: LiveCall; others: number }) {
  const now = useNow(1000)
  return (
    <section className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl bg-[#0b1020] px-6 py-5 text-white">
      <span aria-hidden className="size-2.5 animate-live-dot rounded-full bg-mood-happy" />
      <div className="min-w-0 flex-[1_1_260px]">
        <h2 className="font-sans text-[15px]">
          {t('home.live')} · {call.customer_name ?? call.customer_phone ?? t('conversations.unknownCustomer')}
        </h2>
        <p className="truncate text-sm text-[#aeb6cf]">
          {call.latest_text ? `“${call.latest_text}”` : t('home.justStarted')}
          {others > 0 && ` · ${tn('home.liveMore', others)}`}
        </p>
      </div>
      <EqBars className="text-[#7aa2ff] max-sm:hidden" />
      <span className="font-mono text-[13px] text-[#aeb6cf]">{formatElapsed(now - new Date(call.started_at).getTime())}</span>
      <Link to={at(profileId, 'conversations', call.session_id)} className="inline-flex h-11 items-center rounded-full bg-white px-[18px] text-sm font-bold text-[#0b1020]">
        {t('home.watch')}
      </Link>
    </section>
  )
}

function Figures({ data }: { data: Analytics }) {
  const all = data.conversations.total ?? 0
  const alone = all - (data.conversations.handed_off ?? 0)
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
      <Stat label={t('home.conversations')} value={formatNumber(all)} note={t('home.conversationsNote')} />
      <Stat label={t('home.bookingsMade')} value={formatNumber(data.bookings.total ?? 0)} note={tn('home.cancelled', data.bookings.cancelled ?? 0)} />
      <Stat label={t('home.alone')} value={formatPercent(alone, all)} note={all ? t('home.aloneNote', { part: formatNumber(alone), whole: formatNumber(all) }) : t('home.noneYet')} />
      <Stat label={t('home.replyTime')} value={formatMs(data.latency.p50_ms)} note={t('home.replyTimeNote')} />
    </div>
  )
}

function ComingUp({ now }: { now: number }) {
  const { id, config } = useProfile()
  const today = dayOf(now, config.timezone)
  // Rounded to five minutes, or every render would be a new question to the API. Tonight's
  // guests are still to come after check-in opens, so nights are asked for by the day.
  const from = byNight(config) ? `${addDays(today, -1)}T00:00:00Z` : new Date(Math.floor(now / 300_000) * 300_000).toISOString()
  const bookings = useBookingsQuery(id, { starts_from: from, status: 'confirmed' })
  const next = (bookings.data ?? []).filter((booking) => dayOf(booking.starts_at, config.timezone) >= today).sort((a, b) => a.starts_at.localeCompare(b.starts_at)).slice(0, 4)
  return (
    <Card flush title={t('home.comingUp')} actions={<CardLink to={at(id, 'bookings')}>{t('home.allBookings')}</CardLink>}>
      {bookings.isError && <ErrorState error={bookings.error} onRetry={() => void bookings.refetch()} className="m-4" />}
      {bookings.data && next.length === 0 && (
        <p className="px-5 py-6 text-sm text-ink-2">
          {t('home.nothingComing')} <CardLink to={at(id, 'bookings', 'new')}>{t('home.addBooking')}</CardLink>
        </p>
      )}
      {next.map((booking) => {
        const day = dayOf(booking.starts_at, config.timezone)
        const when = day === today ? '' : `${formatDay(day, { weekday: 'short', day: 'numeric', month: 'short' })}, `
        return (
          <Row
            key={booking.id}
            to={at(id, 'bookings', booking.id)}
            title={`${when}${formatClock(booking.starts_at, config.timezone)} · ${booking.customer.name}`}
            detail={byNight(config) ? resourceName(config, booking.resource_id) : `${resourceName(config, booking.resource_id)} · ${serviceName(config, booking.service_id)}`}
            end={<StatusPill status={booking.status} />}
          />
        )
      })}
    </Card>
  )
}

function WhatItDid({ data }: { data: Analytics }) {
  const by = (agent: string) => data.agents.filter((row) => row.agent === agent).reduce((sum, row) => sum + row.count, 0)
  const items = [
    { label: t('home.didBookings'), value: by('booking'), fill: 'bg-agent-booking' },
    { label: t('home.didAnswers'), value: by('knowledge'), fill: 'bg-agent-answers' },
    { label: t('home.didHandoff'), value: data.outcomes.handoff ?? 0, fill: 'bg-mood-upset' },
  ]
  return (
    <Card title={t('home.did')} description={t('home.didNote')}>
      {items.some((item) => item.value > 0) ? <Bars items={items} /> : <p className="text-sm text-ink-2">{t('home.nothingDone')}</p>}
    </Card>
  )
}
