import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BellOff, BellRing, CheckCheck, Eye, MessagesSquare, PhoneCall, PhoneOff, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link } from 'react-router'

import { api, unwrap, type Schemas } from '../../api/client'
import { Button, EmptyState, ErrorState, Field, Loading, Notice, PageHeader, Pagination, Segmented, StatusPill, cx, useToast } from '../../components/ui'
import { formatDateTime, formatRelative, humanize } from '../../lib/format'
import { errorText } from '../../lib/status'
import { useProfile } from './useProfile'

type Status = Schemas['EscalationOut']['status']
type Escalation = Schemas['EscalationOut']
const PAGE_SIZE = 20

// Plain words for why a conversation was handed over (NFR02-02).
const REASONS: Record<string, string> = {
  negative_sentiment: 'The customer sounded very upset',
  keyword: 'The customer used one of your escalation keywords',
  repeated_negative: 'The customer was unhappy for several messages',
  unclear: "The assistant couldn't understand the customer",
}

const NOTIFICATION: Record<string, { text: string; icon: ReactNode }> = {
  none: { text: 'Nobody was notified: add a notify phone or email under Settings, Escalation.', icon: <BellOff aria-hidden className="size-3.5" /> },
  logged: { text: 'Written to the server log only: SMS and email are not set up yet.', icon: <BellOff aria-hidden className="size-3.5" /> },
  sent: { text: 'Your team was notified.', icon: <BellRing aria-hidden className="size-3.5" /> },
  failed: { text: 'Notifying your team failed; it is tried once more automatically.', icon: <BellOff aria-hidden className="size-3.5" /> },
}

const FILTERS: { value: Status | ''; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'acknowledged', label: 'Acknowledged' },
  { value: 'resolved', label: 'Resolved' },
  { value: '', label: 'All' },
]

/** Conversations handed to a person, to call back and mark handled (FR-06-04, FR-08-03). */
export function EscalationsPage() {
  const profile = useProfile()
  const [status, setStatus] = useState<Status | ''>('open')
  const [page, setPage] = useState(0)
  const escalations = useQuery({
    queryKey: ['escalations', profile.id, status, page],
    queryFn: () =>
      unwrap(
        api.GET('/api/v1/profiles/{profile_id}/escalations', {
          params: { path: { profile_id: profile.id }, query: { ...(status ? { status } : {}), limit: PAGE_SIZE + 1, offset: page * PAGE_SIZE } },
        }),
      ),
    placeholderData: keepPreviousData,
  })
  const items = (escalations.data ?? []).slice(0, PAGE_SIZE)

  return (
    <>
      <PageHeader
        title="Escalations"
        description="Customers the assistant handed to a person. Call them back, then mark the escalation handled."
        actions={
          <Segmented
            label="Filter escalations"
            value={status}
            options={FILTERS}
            onChange={(value) => {
              setStatus(value)
              setPage(0)
            }}
          />
        }
      />
      {escalations.isPending && <Loading rows={3} />}
      {escalations.isError && <ErrorState error={escalations.error} onRetry={() => void escalations.refetch()} />}
      {escalations.data && items.length === 0 && (
        <div className="rounded-xl border border-line bg-surface">
          <EmptyState icon={<ShieldCheck />} title="Nothing here">
            {status === 'open' ? 'No customer is waiting for a call-back. Escalations appear when a customer needs a person.' : 'Escalations appear when a customer needs a person.'}
          </EmptyState>
        </div>
      )}
      <ul className={cx('space-y-3 transition-opacity', escalations.isPlaceholderData && 'opacity-60')}>
        {items.map((escalation) => (
          <EscalationItem key={escalation.id} escalation={escalation} profileId={profile.id} />
        ))}
      </ul>
      {items.length > 0 && <Pagination className="mt-4 rounded-xl border" page={page} hasNext={(escalations.data?.length ?? 0) > PAGE_SIZE} onPage={setPage} />}
    </>
  )
}

function EscalationItem({ escalation, profileId }: { escalation: Escalation; profileId: string }) {
  const queryClient = useQueryClient()
  const toast = useToast()
  const [note, setNote] = useState(escalation.note ?? '')
  const update = useMutation({
    mutationFn: (status: Status) =>
      unwrap(
        api.PATCH('/api/v1/profiles/{profile_id}/escalations/{escalation_id}', {
          params: { path: { profile_id: profileId, escalation_id: escalation.id } },
          body: { status, ...(note.trim() ? { note: note.trim() } : {}) },
        }),
      ),
    onSuccess: (_, status) => {
      toast.success(status === 'resolved' ? 'Marked resolved' : 'Acknowledged', status === 'resolved' ? 'Moved to Resolved.' : 'Your team knows someone is on it.')
      return queryClient.invalidateQueries({ queryKey: ['escalations', profileId] })
    },
  })
  const notification = NOTIFICATION[escalation.notification]
  const urgent = escalation.status === 'open'

  return (
    <li className={cx('overflow-hidden rounded-xl border bg-surface shadow-card', urgent ? 'border-bad/30' : 'border-line')}>
      <div className="flex">
        <span aria-hidden className={cx('w-1 shrink-0', urgent ? 'bg-bad' : escalation.status === 'acknowledged' ? 'bg-info' : 'bg-good')} />
        <div className="min-w-0 flex-1 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={escalation.status} />
            {escalation.sentiment_label && (
              <StatusPill
                status={escalation.sentiment_label}
                label={`Sounded ${escalation.sentiment_label}${escalation.sentiment_confidence !== null ? ` ${Math.round(escalation.sentiment_confidence * 100)}%` : ''}`}
              />
            )}
            <span className="text-xs text-ink-3" title={formatDateTime(escalation.created_at)}>
              {formatRelative(escalation.created_at)}
            </span>
            <Link to={`/app/profiles/${profileId}/conversations/${escalation.session_id}`} className="ms-auto inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-ink hover:underline dark:text-brand">
              <MessagesSquare aria-hidden className="size-3.5" />
              Read the conversation
            </Link>
          </div>
          <p className="mt-3 text-sm font-semibold text-ink">{escalation.reasons.map((reason) => REASONS[reason] ?? humanize(reason)).join('. ')}.</p>
          <blockquote className="mt-2 border-s-2 border-line-strong ps-3 text-sm text-ink-2 italic">“{escalation.customer_message}”</blockquote>
          {notification && (
            <p className="mt-3 flex items-center gap-1.5 text-xs text-ink-3">
              {notification.icon}
              {notification.text}
            </p>
          )}
          {escalation.status === 'resolved' ? (
            escalation.note && <p className="mt-3 rounded-lg bg-surface-2 px-3 py-2 text-[13px] text-ink-2">Note: {escalation.note}</p>
          ) : (
            <div className="mt-4 flex flex-wrap items-end gap-2 border-t border-line pt-4">
              {escalation.customer_phone ? (
                <a
                  href={`tel:${escalation.customer_phone}`}
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-brand px-3.5 text-sm font-medium text-on-brand shadow-card hover:bg-brand-hover"
                >
                  <PhoneCall aria-hidden className="size-4" />
                  Call back {escalation.customer_phone}
                </a>
              ) : (
                <span className="inline-flex h-9 items-center gap-2 rounded-lg border border-dashed border-line-strong px-3 text-[13px] text-ink-3">
                  <PhoneOff aria-hidden className="size-4" />
                  No number given
                </span>
              )}
              <Field label="Note" className="min-w-56 flex-1">
                {(props) => <input {...props} value={note} placeholder="What you did, e.g. called back and rebooked" onChange={(e) => setNote(e.target.value)} />}
              </Field>
              {escalation.status === 'open' && (
                <Button variant="secondary" icon={<Eye aria-hidden className="size-4" />} onClick={() => update.mutate('acknowledged')} disabled={update.isPending}>
                  Acknowledge
                </Button>
              )}
              <Button variant="secondary" icon={<CheckCheck aria-hidden className="size-4" />} onClick={() => update.mutate('resolved')} loading={update.isPending && update.variables === 'resolved'} disabled={update.isPending}>
                Mark resolved
              </Button>
            </div>
          )}
          {update.isError && <Notice className="mt-3">{errorText(update.error)}</Notice>}
        </div>
      </div>
    </li>
  )
}
