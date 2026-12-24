import { Play } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { useFollowUpsQuery, useLiveCallsQuery, useSessionQuery, type SessionDetail } from '../../api/operations'
import { Bubble } from '../../components/conversation/Bubble'
import { HandOff } from '../../components/conversation/HandOff'
import { LiveCall, LiveClock } from '../../components/conversation/LiveCall'
import { MoodCards } from '../../components/conversation/MoodCards'
import { ReplyTimeline } from '../../components/conversation/ReplyTimeline'
import { Button, Card, CardLink, ErrorState, Face, Loading, Notice, Row, Segmented, StatusPill } from '../../components/ui'
import { t } from '../../i18n'
import { channelLabel } from '../../lib/channels'
import { customerLabel, summaryLine } from '../../lib/conversations'
import { exchangesOf, moodStory, type Exchange } from '../../lib/exchanges'
import { formatBookingTime, formatClock, formatDateTime } from '../../lib/format'
import { moodWord } from '../../lib/mood'
import { at } from '../../lib/nav'
import { buildTrace } from '../../lib/trace'
import { useProfile } from './profile-context'

/** One conversation: what the customer needs from the team, how they felt and how every
 *  reply was made. A call that is going on right now is shown live (FR-08-03, FR-06-04). */
export function ConversationView({ sessionId }: { sessionId: string }) {
  const profile = useProfile()
  const { timezone } = profile.config
  const detail = useSessionQuery(profile.id, sessionId)
  const live = useLiveCallsQuery(profile.id)

  if (detail.isPending) return <Loading rows={6} />
  if (detail.isError) return <ErrorState error={detail.error} onRetry={() => void detail.refetch()} />
  const session = detail.data
  const call = live.data?.find((item) => item.session_id === session.id)
  const name = customerLabel(session)

  if (call) {
    return (
      <>
        <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-[26px] leading-tight">{name}</h2>
            <p className="text-ink-2">{t('conversations.liveNow')}</p>
          </div>
          <LiveClock since={call.started_at} />
        </header>
        <LiveCall session={session} call={call} config={profile.config} />
      </>
    )
  }

  const contact = [session.customer_phone, session.customer_email].filter((value) => value && value !== name).join(' · ')
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-[26px] leading-tight break-words">{name}</h2>
          <p className="text-[13.5px] text-ink-3">{[channelLabel(session.channel), formatDateTime(session.created_at), lasted(session), contact].filter(Boolean).join(' · ')}</p>
          <p className="mt-1 text-ink-2">
            {summaryLine(session, timezone)}{' '}
            {session.summary?.booking_id && <CardLink to={at(profile.id, 'bookings', session.summary.booking_id)}>{t('conversations.openBooking')}</CardLink>}
          </p>
        </div>
      </header>
      {session.escalations.length > 0 && (
        <HandOff key={session.escalations[0].id} escalation={session.escalations[0]} name={name} email={session.customer_email} timeZone={timezone} />
      )}
      {session.needs_review && session.escalations.length === 0 && (
        <Notice tone="warn" title={t('conversations.review')}>
          {t('conversations.reviewDetail')}
        </Notice>
      )}
      <Story session={session} timeZone={timezone} />
      <Afterwards session={session} timeZone={timezone} />
    </div>
  )
}

function lasted(session: SessionDetail): string {
  const minutes = Math.round((new Date(session.updated_at).getTime() - new Date(session.created_at).getTime()) / 60_000)
  return minutes < 1 ? t('conversations.under') : t('conversations.lasted', { minutes })
}

type Mode = 'steps' | 'words'
const MODES: { value: Mode; label: string }[] = [
  { value: 'steps', label: t('conversations.steps') },
  { value: 'words', label: t('conversations.words') },
]
const PAUSE_MS = 1600

function Story({ session, timeZone }: { session: SessionDetail; timeZone: string }) {
  const exchanges = useMemo(() => exchangesOf(session), [session])
  const [mode, setMode] = useState<Mode>('steps')
  // A customer who needs a person: start at the message that called the team in.
  const alarm = session.escalations[0]?.turn_seq
  const [chosen, setChosen] = useState(() => Math.max(0, exchanges.findIndex((item) => item.seq === alarm)))
  const [replaying, setReplaying] = useState(false)
  const exchange = exchanges[Math.min(chosen, exchanges.length - 1)]
  const trace = useMemo(() => buildTrace(exchange?.reply?.data ?? {}), [exchange])

  // A replay goes through the messages in order, each as long as its timeline plays.
  const next = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => {
    if (!replaying) return
    const stay = Math.min(4500, Math.max(1800, trace.total * 3)) + PAUSE_MS
    next.current = setTimeout(() => (chosen < exchanges.length - 1 ? setChosen(chosen + 1) : setReplaying(false)), stay)
    return () => clearTimeout(next.current)
  }, [replaying, chosen, exchanges.length, trace.total])

  if (!exchange) return <p className="text-ink-2">{t('conversations.noMessages')}</p>
  return (
    <>
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex-[1_1_260px]">
            <h3 className="text-[22px]">{t('conversations.felt')}</h3>
            <p className="text-ink-2">
              {moodStory(exchanges)} {mode === 'steps' && t('conversations.feltHint')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'steps' && exchanges.length > 1 && (
              <Button
                variant="secondary"
                icon={<Play aria-hidden className="size-3 fill-current" />}
                onClick={() => {
                  setChosen(0)
                  setReplaying(!replaying)
                }}
              >
                {replaying ? t('conversations.replaying') : t('conversations.replay')}
              </Button>
            )}
            <Segmented label={t('conversations.view')} value={mode} options={MODES} onChange={setMode} />
          </div>
        </div>
        {mode === 'steps' ? (
          <MoodCards
            exchanges={exchanges}
            chosen={chosen}
            timeZone={timeZone}
            onChoose={(index) => {
              setReplaying(false)
              setChosen(index)
            }}
          />
        ) : (
          <Transcript exchanges={exchanges} timeZone={timeZone} />
        )}
      </Card>
      {mode === 'steps' && (
        <Card flush>
          <div className="flex flex-col gap-3 border-b border-line px-5 py-5 sm:px-6">
            <Bubble who={t('conversations.customer')}>{exchange.said}</Bubble>
            {exchange.reply && (
              <Bubble who="AgentIQ" ours>
                {exchange.reply.text}
              </Bubble>
            )}
          </div>
          <ReplyTimeline key={exchange.seq} trace={trace} />
        </Card>
      )}
    </>
  )
}

/** Every word, in order, with the mood beside each message of the customer. */
function Transcript({ exchanges, timeZone }: { exchanges: Exchange[]; timeZone: string }) {
  return (
    <div className="flex flex-col gap-4 border-t border-line pt-4">
      {exchanges.flatMap((exchange) => [
        <Bubble
          key={exchange.seq}
          who={`${t('conversations.customer')} · ${formatClock(exchange.at, timeZone)}`}
          foot={
            exchange.mood && (
              <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-2">
                <Face mood={exchange.mood} className="size-5.5" />
                {moodWord(exchange.mood)}
              </span>
            )
          }
        >
          {exchange.said}
        </Bubble>,
        exchange.reply && (
          <Bubble key={exchange.reply.seq} who="AgentIQ" ours>
            {exchange.reply.text}
          </Bubble>
        ),
      ])}
    </div>
  )
}

/** Confirmations and reminders this conversation led to: the work done after the reply. */
function Afterwards({ session, timeZone }: { session: SessionDetail; timeZone: string }) {
  const booking = session.summary?.booking_id
  const sent = useFollowUpsQuery(session.profile_id, booking ? { booking_id: booking } : { session_id: session.id })
  if (!sent.data?.length) return null
  return (
    <Card flush title={t('conversations.afterwards')} actions={<CardLink to={at(session.profile_id, 'follow-ups')}>{t('common.viewAll')}</CardLink>}>
      {[...sent.data].reverse().map((item) => (
        <Row key={item.id} title={t(`followUps.kind.${item.kind}`)} detail={formatBookingTime(item.sent_at ?? item.due_at, timeZone)} end={<StatusPill status={item.status} />} />
      ))}
    </Card>
  )
}
