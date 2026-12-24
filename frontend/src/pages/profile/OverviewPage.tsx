import { ArrowUpRight, BookOpen, CalendarCheck, Clock3, MessagesSquare, RefreshCw, Settings2, Siren } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

import type { Schemas } from '../../api/client'
import { useAnalyticsQuery } from '../../api/profiles'
import { BarList, Donut, LatencyRuler, StackedBar, agentColor, statusColor, type Datum } from '../../components/charts'
import { useAuth } from '../../api/auth-context'
import { Card, ErrorState, IconButton, Notice, PageHeader, Segmented, Skeleton, StatusPill, cx } from '../../components/ui'
import { formatDate, formatMs, formatNumber, formatPercent, formatRelative } from '../../lib/format'
import { useCountUp } from '../../lib/useCountUp'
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
  const analytics = useAnalyticsQuery(profile.id, days, true, true)
  const { operator } = useAuth()
  const firstName = operator?.full_name.split(' ')[0]

  return (
    <>
      <PageHeader
        title="Overview"
        description={
          <>
            {greeting()}
            {firstName ? `, ${firstName}` : ''}. {analytics.data ? `Figures since ${formatDate(analytics.data.since)}.` : 'Here is how your assistant is doing.'}
          </>
        }
        actions={
          <>
            <Freshness updatedAt={analytics.dataUpdatedAt} fetching={analytics.isFetching} onRefresh={() => void analytics.refetch()} />
            <Segmented label="Period" value={days} options={PERIODS} onChange={setDays} />
          </>
        }
      />
      <QuickActions profileId={profile.id} />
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
              <Link to={`/app/profiles/${profileId}/escalations`} className="font-medium text-ink underline underline-offset-2">
                {openEscalations} escalation{openEscalations === 1 ? ' is' : 's are'} waiting for a call-back.
              </Link>{' '}
            </>
          )}
          {needsReview > 0 && `${needsReview} ${needsReview === 1 ? 'conversation needs' : 'conversations need'} a look: the sentiment check was unsure.`}
        </Notice>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi to={`/app/profiles/${profileId}/conversations`} index={0} icon={<MessagesSquare />} label="Conversations" value={conversations} note={`${formatNumber(data.customer_messages)} customer messages`} />
        <Kpi
          to={`/app/profiles/${profileId}/escalations`}
          index={1}
          icon={<Siren />}
          label="Handed to your team"
          value={handedOff}
          note={conversations ? `${formatPercent(handedOff, conversations)} of conversations` : 'None yet'}
        />
        <Kpi to={`/app/profiles/${profileId}/bookings`} index={2} icon={<CalendarCheck />} label="Bookings" value={data.bookings.confirmed ?? 0} note={`${formatNumber(data.bookings.cancelled ?? 0)} cancelled`} />
        <Kpi
          to={`/app/profiles/${profileId}/conversations`}
          index={3}
          icon={<Clock3 />}
          label="Reply time"
          value={data.latency.p50_ms ?? null}
          format={formatMs}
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
                    <span className="ms-auto font-medium tabular-nums">{row.count}</span>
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

function Kpi({
  to,
  index,
  icon,
  label,
  value,
  note,
  format = formatNumber,
}: {
  to: string
  index: number
  icon: ReactNode
  label: string
  value: number | null
  note: string
  format?: (value: number | null) => string
}) {
  const shown = useCountUp(value ?? 0)
  return (
    <Link
      to={to}
      style={{ animationDelay: `${index * 60}ms` }}
      className="group block animate-rise rounded-xl border border-line bg-surface p-5 shadow-card transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-pop"
    >
      <div className="flex items-center gap-2 text-[13px] text-ink-2">
        <span className="grid size-7 place-items-center rounded-lg bg-surface-2 text-ink-3 transition-colors group-hover:bg-brand-soft group-hover:text-brand [&>svg]:size-4">{icon}</span>
        {label}
        <ArrowUpRight aria-hidden className="ms-auto size-4 text-ink-3 opacity-0 transition-opacity group-hover:opacity-100" />
      </div>
      <p className="mt-3 text-[28px] leading-none font-semibold tracking-[-0.02em] text-ink tabular-nums">
        {value === null ? format(null) : format(Math.round(shown))}
      </p>
      <p className="mt-2 text-xs text-ink-3">{note}</p>
    </Link>
  )
}

function greeting(hour = new Date().getHours()): string {
  if (hour < 5) return 'Working late'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

/** When the figures were fetched, ticking on its own; the overview re-asks every minute. */
function Freshness({ updatedAt, fetching, onRefresh }: { updatedAt: number; fetching: boolean; onRefresh: () => void }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15_000)
    return () => window.clearInterval(timer)
  }, [])
  if (!updatedAt) return null
  const seconds = Math.max(0, Math.round((now - updatedAt) / 1000))
  return (
    <span className="flex items-center gap-1 text-xs text-ink-3">
      <span aria-hidden className="relative flex size-2">
        <span className={cx('absolute inset-0 rounded-full bg-good', fetching ? 'animate-shimmer' : 'animate-pulse-ring')} />
        <span className="relative size-2 rounded-full bg-good" />
      </span>
      <span aria-live="polite">{fetching ? 'Updating…' : seconds < 30 ? 'Live · just updated' : `Live · updated ${formatRelative(new Date(updatedAt).toISOString(), now)}`}</span>
      <IconButton label="Refresh the figures" size="sm" onClick={onRefresh} disabled={fetching}>
        <RefreshCw aria-hidden className={cx('size-3.5', fetching && 'animate-spin')} />
      </IconButton>
    </span>
  )
}

const ACTIONS = [
  { segment: 'conversations', label: 'Read conversations', hint: 'With what each agent did', icon: <MessagesSquare aria-hidden /> },
  { segment: 'knowledge', label: 'Add knowledge', hint: 'Upload a menu, policy or price list', icon: <BookOpen aria-hidden /> },
  { segment: 'settings', label: 'Edit services and hours', hint: 'What the assistant offers and when', icon: <Settings2 aria-hidden /> },
]

function QuickActions({ profileId }: { profileId: string }) {
  return (
    <nav aria-label="Quick actions" className="mb-5 hidden gap-2 sm:grid sm:grid-cols-3">
      {ACTIONS.map((action) => (
        <Link
          key={action.segment}
          to={`/app/profiles/${profileId}/${action.segment}`}
          className="group flex items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-3 shadow-card transition-[border-color,background-color] hover:border-brand hover:bg-brand-soft/50"
        >
          <span className="text-ink-3 transition-colors group-hover:text-brand [&>svg]:size-4">{action.icon}</span>
          <span className="min-w-0">
            <span className="block text-[13px] font-medium text-ink">{action.label}</span>
            <span className="block truncate text-xs text-ink-3">{action.hint}</span>
          </span>
        </Link>
      ))}
    </nav>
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
