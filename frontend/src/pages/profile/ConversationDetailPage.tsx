import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Bot, CircleDot, Flag, MessageSquareText, PhoneCall, Siren, UserRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'

import { api, unwrap, type Schemas } from '../../api/client'
import { ChannelIcon } from '../../components/ChannelIcon'
import { TurnTrace } from '../../components/trace/TurnTrace'
import { Card, Detail, EmptyState, ErrorState, Loading, Notice, StatusPill, cx } from '../../components/ui'
import { channelLabel } from '../../lib/channels'
import { customerLabel } from '../../lib/conversations'
import { formatDateTime, formatTime, humanize } from '../../lib/format'
import { buildTrace } from '../../lib/trace'
import { useProfile } from './useProfile'

type Session = Schemas['SessionDetail']
type Sentiment = Session['sentiment'][number]

const SENTIMENT_COLOR: Record<string, string> = { positive: 'var(--good)', neutral: 'var(--line-strong)', negative: 'var(--bad)' }

/** One conversation: every message, what the agents did, how the customer sounded and
 *  what happened when (FR-08-03, FR-06-04). */
export function ConversationDetailPage() {
  const profile = useProfile()
  const { sessionId = '' } = useParams()
  const detail = useQuery({
    queryKey: ['session', profile.id, sessionId],
    queryFn: () =>
      unwrap(
        api.GET('/api/v1/profiles/{profile_id}/sessions/{session_id}', {
          params: { path: { profile_id: profile.id, session_id: sessionId } },
        }),
      ),
  })

  const back = (
    <Link to={`/app/profiles/${profile.id}/conversations`} className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-2 hover:text-ink">
      <ArrowLeft aria-hidden className="size-4" />
      All conversations
    </Link>
  )

  if (detail.isPending) return <>{back}<Loading rows={6} /></>
  if (detail.isError) return <>{back}<ErrorState error={detail.error} onRetry={() => void detail.refetch()} /></>
  const session = detail.data
  const sentimentBySeq = new Map(session.sentiment.map((item) => [item.turn_seq, item]))
  const customer = customerLabel(session)

  return (
    <>
      {back}
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-semibold tracking-[-0.01em] text-ink">Conversation with {customer}</h2>
        <StatusPill status={session.status} />
        {session.needs_review && <StatusPill status="needs_review" label="Needs review" />}
      </div>
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-4">
          {session.needs_review && (
            <Notice tone="warn" title="Worth a look">
              The sentiment check was unsure about a message here. Read it to decide whether to follow up.
            </Notice>
          )}
          {session.escalations.map((escalation) => (
            <Notice
              key={escalation.id}
              title="Handed over to your team"
              action={
                <Link to={`/app/profiles/${profile.id}/escalations`} className="text-[13px] font-medium text-ink underline underline-offset-2">
                  Open escalations
                </Link>
              }
            >
              {escalation.reasons.map(humanize).join(', ')}. Notification {escalation.notification}, status {escalation.status}.
            </Notice>
          ))}
          <Card flush title="Transcript" description={`${session.turn_count} messages`}>
            {session.turns.length === 0 ? (
              <EmptyState compact icon={<MessageSquareText />} title="No messages yet" />
            ) : (
              <ol className="space-y-5 px-5 py-5">
                {session.turns.map((turn) => (
                  <Turn key={turn.seq} turn={turn} sentiment={sentimentBySeq.get(turn.seq)} />
                ))}
              </ol>
            )}
          </Card>
        </div>
        <aside className="space-y-4">
          <Card title="Details">
            <dl className="divide-y divide-line">
              <Detail label="Customer">{customer}</Detail>
              <Detail label="Channel">
                <span className="inline-flex items-center gap-1.5">
                  <ChannelIcon channel={session.channel} />
                  {channelLabel(session.channel)}
                </span>
              </Detail>
              <Detail label="Started">{formatDateTime(session.created_at)}</Detail>
              <Detail label="Last activity">{formatDateTime(session.updated_at)}</Detail>
              <Detail label="Messages">{session.turn_count}</Detail>
            </dl>
            {session.customer_phone && (
              <a href={`tel:${session.customer_phone}`} className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-ink hover:underline dark:text-brand">
                <PhoneCall aria-hidden className="size-3.5" />
                Call {session.customer_phone}
              </a>
            )}
          </Card>
          <SentimentCard sentiment={session.sentiment} />
          <Card title="Timeline">
            <Timeline session={session} />
          </Card>
        </aside>
      </div>
    </>
  )
}

function Turn({ turn, sentiment }: { turn: Session['turns'][number]; sentiment?: Sentiment }) {
  const customer = turn.role === 'customer'
  return (
    <li className="flex gap-3">
      <span aria-hidden className={cx('grid size-8 shrink-0 place-items-center rounded-full', customer ? 'bg-surface-3 text-ink-2' : 'bg-brand-soft text-brand-ink dark:text-brand')}>
        {customer ? <UserRound className="size-4" /> : <Bot className="size-4" />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-semibold text-ink">{customer ? 'Customer' : 'Assistant'}</span>
          <span className="text-xs text-ink-3">{formatTime(turn.created_at)}</span>
          {sentiment && (
            <StatusPill
              status={sentiment.label}
              label={`${humanize(sentiment.label)} ${Math.round(sentiment.confidence * 100)}%${sentiment.low_confidence ? ', unsure' : ''}`}
            />
          )}
        </div>
        <p className="mt-1 text-sm leading-6 whitespace-pre-wrap text-ink">{turn.text}</p>
        {!customer && <TurnTrace data={turn.data} />}
      </div>
    </li>
  )
}

/** How the customer sounded, message by message, as a strip of cells. */
function SentimentCard({ sentiment }: { sentiment: Sentiment[] }) {
  return (
    <Card title="Customer sentiment" description="One cell per customer message, in order.">
      {sentiment.length === 0 ? (
        <p className="text-[13px] text-ink-3">No readings yet.</p>
      ) : (
        <>
          <ol className="flex h-8 gap-1" aria-label="Sentiment by message">
            {sentiment.map((item, index) => (
              <li
                key={item.turn_seq}
                title={`Message ${index + 1}: ${item.label}, ${Math.round(item.confidence * 100)}%`}
                className={cx('flex-1 rounded-md', item.low_confidence && 'opacity-60 outline-1 outline-offset-1 outline-dashed outline-ink-3')}
                style={{ background: SENTIMENT_COLOR[item.label] ?? 'var(--line)' }}
              >
                <span className="sr-only">
                  Message {index + 1}: {item.label}
                </span>
              </li>
            ))}
          </ol>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-3">
            {(['positive', 'neutral', 'negative'] as const).map((label) => (
              <li key={label} className="flex items-center gap-1.5">
                <span aria-hidden className="size-2 rounded-sm" style={{ background: SENTIMENT_COLOR[label] }} />
                {humanize(label)} {sentiment.filter((item) => item.label === label).length}
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  )
}

type Event = { at: string; icon: ReactNode; text: ReactNode; tone?: 'bad' | 'good' }

function Timeline({ session }: { session: Session }) {
  const events: Event[] = [{ at: session.created_at, icon: <CircleDot className="size-3" />, text: `Started by ${channelLabel(session.channel).toLowerCase()}` }]
  for (const turn of session.turns) {
    if (turn.role !== 'assistant') continue
    const trace = buildTrace(turn.data)
    const agents = trace.lanes.filter((lane) => lane.kind === 'agent' && lane.status)
    for (const lane of agents) {
      if (lane.agent === 'booking' && lane.status === 'completed') events.push({ at: turn.created_at, icon: <Flag className="size-3" />, text: lane.message ?? 'Booking made', tone: 'good' })
    }
  }
  for (const escalation of session.escalations) {
    events.push({ at: escalation.created_at, icon: <Siren className="size-3" />, text: `Handed to your team (${escalation.reasons.map(humanize).join(', ').toLowerCase()})`, tone: 'bad' })
    if (escalation.status === 'resolved') events.push({ at: escalation.updated_at, icon: <Flag className="size-3" />, text: `Escalation resolved${escalation.note ? `: ${escalation.note}` : ''}`, tone: 'good' })
  }
  if (session.status === 'closed') events.push({ at: session.updated_at, icon: <CircleDot className="size-3" />, text: 'Closed' })
  events.sort((a, b) => a.at.localeCompare(b.at))

  return (
    <ol className="relative space-y-4 before:absolute before:top-2 before:bottom-2 before:inset-s-[9px] before:w-px before:bg-line">
      {events.map((event, index) => (
        <li key={index} className="relative flex gap-3">
          <span
            aria-hidden
            className={cx(
              'relative z-[1] grid size-[19px] shrink-0 place-items-center rounded-full ring-4 ring-surface',
              event.tone === 'bad' ? 'bg-bad-soft text-bad' : event.tone === 'good' ? 'bg-good-soft text-good' : 'bg-surface-3 text-ink-2',
            )}
          >
            {event.icon}
          </span>
          <div className="min-w-0">
            <p className="text-[13px] text-ink">{event.text}</p>
            <p className="text-xs text-ink-3">{formatDateTime(event.at)}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}
