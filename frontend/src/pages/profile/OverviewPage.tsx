import { CalendarCheck, Clock3, MessagesSquare, Siren } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

import type { Schemas } from '../../api/client'
import { useAnalyticsQuery } from '../../api/profiles'
import { BarList, Donut, LatencyRuler, StackedBar, agentColor, statusColor, type Datum } from '../../components/charts'
import { Card, ErrorState, Notice, PageHeader, Segmented, Skeleton, StatusPill } from '../../components/ui'
import { formatDate, formatMs, formatNumber, formatPercent } from '../../lib/format'
import { labelFor } from '../../lib/status'
import { agentName } from '../../lib/trace'
import { useProfile } from './useProfile'

const PERIODS = [
  { value: 7, label: '7 days' },
  { value: 30, label: '30 days' },
  { value: 90, label: '90 days' },
]

type Analytics = Schemas['Analytics']

/** How the assistant is doing over a period: volumes, outcomes, reply times, sentiment
 *  (FR-08-03, FR-10-02). The API returns totals for the period, not a day-by-day series,
 *  so the charts show how the period breaks down rather than trends. */
export function OverviewPage() {
  const profile = useProfile()
  const [days, setDays] = useState(30)
  const analytics = useAnalyticsQuery(profile.id, days)

  return (
    <>
      <PageHeader
        title="Overview"
        description={analytics.data ? `Since ${formatDate(analytics.data.since)}.` : 'How your assistant is doing.'}
        actions={<Segmented label="Period" value={days} options={PERIODS} onChange={setDays} />}
      />
      {analytics.isError && <ErrorState error={analytics.error} onRetry={() => void analytics.refetch()} />}
      {analytics.isPending && <OverviewSkeleton />}
      {analytics.data && <Figures data={analytics.data} profileId={profile.id} />}
    </>
  )
}

function withoutTotal(counts: Record<string, number>): [string, number][] {
  return Object.entries(counts).filter(([key]) => key !== 'total' && key !== 'needs_review')
}

function statusData(counts: Record<string, number>, order: string[] = []): Datum[] {
  return withoutTotal(counts)
    .sort(([a], [b]) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99))
    .map(([key, value]) => ({ key, label: labelFor(key), value, color: statusColor(key) }))
}

function Figures({ data, profileId }: { data: Analytics; profileId: string }) {
  const conversations = data.conversations.total ?? 0
  const handedOff = data.conversations.handed_off ?? 0
  const needsReview = data.conversations.needs_review ?? 0
  const openEscalations = data.escalations.open ?? 0

  // Agent results: one bar per agent, its count across every result.
  const byAgent = new Map<string, number>()
  for (const row of data.agents) byAgent.set(row.agent, (byAgent.get(row.agent) ?? 0) + row.count)
  const agents: Datum[] = [...byAgent].map(([agent, value]) => ({ key: agent, label: agentName(agent), value, color: agentColor(agent) }))

  const sentiment: Datum[] = (['positive', 'neutral', 'negative'] as const).map((key) => ({
    key,
    label: labelFor(key),
    value: data.sentiment[key] ?? 0,
    color: key === 'positive' ? 'var(--good)' : key === 'negative' ? 'var(--bad)' : 'var(--line-strong)',
  }))

  return (
    <div className="space-y-5">
      {(needsReview > 0 || openEscalations > 0) && (
        <Notice tone="warn" title="Some conversations need a person">
          {openEscalations > 0 && (
            <>
              <Link to={`/profiles/${profileId}/escalations`} className="font-medium text-ink underline underline-offset-2">
                {openEscalations} escalation{openEscalations === 1 ? ' is' : 's are'} waiting for a call-back.
              </Link>{' '}
            </>
          )}
          {needsReview > 0 && `${needsReview} conversation(s) need a look: the sentiment check was unsure.`}
        </Notice>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={<MessagesSquare />} label="Conversations" value={formatNumber(conversations)} note={`${formatNumber(data.customer_messages)} customer messages`} />
        <Kpi
          icon={<Siren />}
          label="Handed to your team"
          value={formatNumber(handedOff)}
          note={conversations ? `${formatPercent(handedOff, conversations)} of conversations` : 'None yet'}
        />
        <Kpi icon={<CalendarCheck />} label="Bookings" value={formatNumber(data.bookings.confirmed ?? 0)} note={`${formatNumber(data.bookings.cancelled ?? 0)} cancelled`} />
        <Kpi
          icon={<Clock3 />}
          label="Reply time"
          value={formatMs(data.latency.p50_ms)}
          note={`median; 95% within ${formatMs(data.latency.p95_ms)}`}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        <Card className="lg:col-span-3" title="Conversations by status" description="Where every conversation in the period ended up.">
          <StackedBar label="Conversations by status" data={statusData(data.conversations, ['open', 'closed', 'handed_off'])} empty="No conversations in this period." />
        </Card>
        <Card className="lg:col-span-2" title="How customers sounded" description="One reading per customer message.">
          <Donut label="Customer sentiment" centerLabel="messages" data={sentiment} empty="No customer messages yet." />
        </Card>
        <Card className="lg:col-span-3" title="Reply time" description={`Across ${formatNumber(data.latency.replies)} replies, from message in to reply out.`}>
          <LatencyRuler average={data.latency.average_ms ?? null} median={data.latency.p50_ms ?? null} p95={data.latency.p95_ms ?? null} />
        </Card>
        <Card className="lg:col-span-2" title="Agent tasks" description="Work handed to each specialist agent.">
          <BarList data={agents} empty="No agent tasks yet." />
          {data.agents.length > 0 && (
            <details className="mt-4 text-[13px]">
              <summary className="cursor-pointer text-ink-3 hover:text-ink">Results by agent</summary>
              <ul className="mt-2 space-y-1.5">
                {data.agents.map((row) => (
                  <li key={`${row.agent}-${row.status}`} className="flex items-center gap-2">
                    <span className="text-ink-2">{agentName(row.agent)}</span>
                    <StatusPill status={row.status} />
                    <span className="ml-auto font-medium tabular-nums">{row.count}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </Card>
        <Card className="lg:col-span-2" title="How replies ended">
          <BarList data={statusData(data.outcomes)} empty="No replies yet." />
        </Card>
        <Card className="lg:col-span-3" title="Bookings, escalations and follow-ups">
          <div className="grid gap-6 sm:grid-cols-3">
            <MiniBreakdown title="Bookings" counts={data.bookings} />
            <MiniBreakdown title="Escalations" counts={data.escalations} />
            <MiniBreakdown title="Follow-up messages" counts={data.follow_ups} />
          </div>
        </Card>
      </div>
    </div>
  )
}

function Kpi({ icon, label, value, note }: { icon: ReactNode; label: string; value: string; note: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-5 shadow-card">
      <div className="flex items-center gap-2 text-[13px] text-ink-2">
        <span className="grid size-7 place-items-center rounded-lg bg-surface-2 text-ink-3 [&>svg]:size-4">{icon}</span>
        {label}
      </div>
      <p className="mt-3 text-[28px] leading-none font-semibold tracking-[-0.02em] text-ink tabular-nums">{value}</p>
      <p className="mt-2 text-xs text-ink-3">{note}</p>
    </div>
  )
}

function MiniBreakdown({ title, counts }: { title: string; counts: Record<string, number> }) {
  const rows = withoutTotal(counts)
  return (
    <div>
      <p className="text-[13px] font-medium text-ink">
        {title} <span className="text-ink-3 tabular-nums">{formatNumber(counts.total ?? 0)}</span>
      </p>
      {rows.length === 0 ? (
        <p className="mt-2 text-[13px] text-ink-3">None.</p>
      ) : (
        <ul className="mt-2 space-y-1.5">
          {rows.map(([key, value]) => (
            <li key={key} className="flex items-center justify-between gap-2">
              <StatusPill status={key} />
              <span className="text-[13px] font-medium tabular-nums">{formatNumber(value)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function OverviewSkeleton() {
  return (
    <div role="status" className="space-y-5">
      <span className="sr-only">Loading the figures…</span>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((index) => (
          <Skeleton key={index} className="h-32 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-5 lg:grid-cols-5">
        <Skeleton className="h-56 rounded-xl lg:col-span-3" />
        <Skeleton className="h-56 rounded-xl lg:col-span-2" />
      </div>
    </div>
  )
}
