import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { TriangleAlert, BellRing, CalendarCheck, CalendarX, Mail, MessageSquareHeart, Search, Send, Siren, Smartphone, CircleX } from 'lucide-react'
import { useDeferredValue, useState } from 'react'
import type { ReactNode } from 'react'

import { api, unwrap, type Schemas } from '../../api/client'
import { Button, Card, ConfirmDialog, EmptyState, ErrorState, Input, Loading, Notice, PageHeader, Pagination, Segmented, Select, StatusPill, TD, Table, cx, useToast } from '../../components/ui'
import { formatDateTime, formatRelative } from '../../lib/format'
import { errorText } from '../../lib/status'
import { useProfile } from './useProfile'

type FollowUp = Schemas['FollowUpOut']
type Status = 'pending' | 'sent' | 'logged' | 'failed' | 'cancelled' | ''
type Kind = FollowUp['kind'] | ''
const PAGE_SIZE = 25

const KINDS: Record<string, { label: string; icon: ReactNode }> = {
  confirmation: { label: 'Confirmation', icon: <CalendarCheck aria-hidden className="size-3.5" /> },
  cancellation: { label: 'Cancellation', icon: <CalendarX aria-hidden className="size-3.5" /> },
  reminder: { label: 'Reminder', icon: <BellRing aria-hidden className="size-3.5" /> },
  feedback: { label: 'Feedback request', icon: <MessageSquareHeart aria-hidden className="size-3.5" /> },
  escalation: { label: 'Team alert', icon: <Siren aria-hidden className="size-3.5" /> },
}

/** Confirmations, reminders and feedback requests, sent and scheduled (FR-07). */
export function FollowUpsPage() {
  const profile = useProfile()
  const queryClient = useQueryClient()
  const toast = useToast()
  const [status, setStatus] = useState<Status>('')
  const [kind, setKind] = useState<Kind>('')
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const query = useDeferredValue(search.trim().toLowerCase())
  const [cancelling, setCancelling] = useState<FollowUp | null>(null)

  const followUps = useQuery({
    queryKey: ['follow-ups', profile.id, status, kind, page],
    queryFn: () =>
      unwrap(
        api.GET('/api/v1/profiles/{profile_id}/follow-ups', {
          params: {
            path: { profile_id: profile.id },
            query: { ...(status ? { status } : {}), ...(kind ? { kind } : {}), limit: PAGE_SIZE + 1, offset: page * PAGE_SIZE },
          },
        }),
      ),
    placeholderData: keepPreviousData,
  })

  const cancel = useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.POST('/api/v1/profiles/{profile_id}/follow-ups/{follow_up_id}/cancel', {
          params: { path: { profile_id: profile.id, follow_up_id: id } },
        }),
      ),
    onSuccess: async () => {
      toast.success('Follow-up cancelled', "It won't be sent.")
      setCancelling(null)
      await queryClient.invalidateQueries({ queryKey: ['follow-ups', profile.id] })
    },
  })

  const rows = (followUps.data ?? []).slice(0, PAGE_SIZE)
  const shown = query ? rows.filter((item) => `${item.recipient} ${item.body}`.toLowerCase().includes(query)) : rows
  const anyLogged = rows.some((item) => item.status === 'logged')

  return (
    <>
      <PageHeader title="Follow-ups" description="Messages the assistant sends on its own: booking confirmations, reminders and feedback requests." />
      {anyLogged && (
        <Notice tone="info" className="mb-4" title="Some messages were only logged">
          SMS or email isn&apos;t set up on the server yet, so those messages were written to the server log instead of being sent.
        </Notice>
      )}
      <Card flush>
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
          <Segmented
            label="Status"
            value={status}
            options={[
              { value: '', label: 'All' },
              { value: 'pending', label: 'Scheduled' },
              { value: 'sent', label: 'Sent' },
              { value: 'logged', label: 'Logged' },
              { value: 'failed', label: 'Failed' },
              { value: 'cancelled', label: 'Cancelled' },
            ]}
            onChange={(value) => {
              setStatus(value)
              setPage(0)
            }}
          />
          <Select
            aria-label="Kind of message"
            value={kind}
            onChange={(e) => {
              setKind(e.target.value as Kind)
              setPage(0)
            }}
            className="h-9 w-auto py-0"
          >
            <option value="">Every kind</option>
            {Object.entries(KINDS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          <div className="relative ms-auto w-full sm:w-60">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 inset-s-3 size-4 -translate-y-1/2 text-ink-3" />
            <Input aria-label="Search follow-ups" placeholder="Recipient or text" value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 ps-9" />
          </div>
        </div>
        {followUps.isPending && <Loading className="p-5" rows={5} />}
        {followUps.isError && <ErrorState className="m-5" error={followUps.error} onRetry={() => void followUps.refetch()} />}
        {cancel.isError && <Notice className="m-4">{errorText(cancel.error)}</Notice>}
        {followUps.data && shown.length === 0 && (
          <EmptyState compact icon={<Send />} title={query ? 'Nothing matches your search' : 'No follow-ups here'}>
            {query ? 'Search by phone number, email or words in the message.' : 'Follow-ups start with the first booking.'}
          </EmptyState>
        )}
        {shown.length > 0 && (
          <div className={cx('transition-opacity', followUps.isPlaceholderData && 'opacity-60')}>
            <Table head={['Message', 'To', 'Due', 'Status', '']} label="Follow-ups">
              {shown.map((item) => (
                <tr key={item.id} className="align-top hover:bg-surface-2/50">
                  <td className={cx(TD, 'max-w-md')}>
                    <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink">
                      {KINDS[item.kind]?.icon}
                      {KINDS[item.kind]?.label ?? item.kind}
                    </span>
                    <p className="mt-1 line-clamp-2 text-[13px] text-ink-2" title={item.body}>
                      {item.body}
                    </p>
                    {item.last_error && (
                      <p className="mt-1 flex items-center gap-1 text-xs text-bad">
                        <TriangleAlert aria-hidden className="size-3.5" />
                        Last try failed: {item.last_error} ({item.attempts} of 2 tries)
                      </p>
                    )}
                  </td>
                  <td className={cx(TD, 'whitespace-nowrap text-ink-2')}>
                    <span className="inline-flex items-center gap-1.5">
                      {item.channel === 'email' ? <Mail aria-hidden className="size-3.5" /> : <Smartphone aria-hidden className="size-3.5" />}
                      {item.recipient}
                    </span>
                  </td>
                  <td className={cx(TD, 'whitespace-nowrap text-ink-2')} title={formatDateTime(item.due_at)}>
                    {item.status === 'pending' ? formatRelative(item.due_at) : formatDateTime(item.sent_at ?? item.due_at)}
                  </td>
                  <td className={TD}>
                    <StatusPill status={item.status} />
                  </td>
                  <td className={cx(TD, 'text-end')}>
                    {item.status === 'pending' && (
                      <Button size="sm" variant="ghost" icon={<CircleX aria-hidden className="size-3.5" />} onClick={() => setCancelling(item)} aria-label={`Cancel ${KINDS[item.kind]?.label ?? item.kind} to ${item.recipient}`}>
                        Cancel
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </Table>
          </div>
        )}
        <Pagination page={page} hasNext={(followUps.data?.length ?? 0) > PAGE_SIZE} onPage={setPage} />
      </Card>
      <ConfirmDialog
        open={cancelling !== null}
        title="Cancel this follow-up?"
        description={cancelling ? `The ${KINDS[cancelling.kind]?.label.toLowerCase() ?? 'message'} to ${cancelling.recipient}, due ${formatDateTime(cancelling.due_at)}, won't be sent. This can't be undone.` : undefined}
        confirmLabel="Cancel follow-up"
        cancelLabel="Keep it scheduled"
        busy={cancel.isPending}
        onConfirm={() => cancelling && cancel.mutate(cancelling.id)}
        onCancel={() => setCancelling(null)}
      />
    </>
  )
}
