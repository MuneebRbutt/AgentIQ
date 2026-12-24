import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Bot, CalendarDays, CalendarX2, LayoutDashboard, Search } from 'lucide-react'
import { useDeferredValue, useMemo, useState } from 'react'

import { api, unwrap, type Schemas } from '../../api/client'
import {
  Button,
  Card,
  ConfirmDialog,
  Detail,
  Drawer,
  EmptyState,
  ErrorState,
  Input,
  Loading,
  PageHeader,
  Segmented,
  StatusPill,
  TD,
  Table,
  cx,
  useToast,
} from '../../components/ui'
import { formatDate, formatDateTime, formatTime, humanize } from '../../lib/format'
import { errorText } from '../../lib/status'
import { useProfile } from './useProfile'

type Booking = Schemas['BookingOut']
type When = 'upcoming' | 'past' | 'all'
type Status = 'confirmed' | 'cancelled' | ''

/** Bookings made by the assistant or on the dashboard (FR-04, FR-09-01). */
export function BookingsPage() {
  const profile = useProfile()
  const queryClient = useQueryClient()
  const toast = useToast()
  const [when, setWhen] = useState<When>('upcoming')
  const [status, setStatus] = useState<Status>('')
  const [search, setSearch] = useState('')
  const query = useDeferredValue(search.trim().toLowerCase())
  const [cancelling, setCancelling] = useState<Booking | null>(null)
  const [viewing, setViewing] = useState<Booking | null>(null)
  const services = useMemo(() => new Map(profile.config.services.map((service) => [service.id, service.name])), [profile.config.services])
  // Fixed when the filter is chosen, so the query key stays stable between renders.
  const [now] = useState(() => new Date().toISOString())

  const bookings = useQuery({
    queryKey: ['bookings', profile.id, when, status],
    queryFn: () =>
      unwrap(
        api.GET('/api/v1/profiles/{profile_id}/bookings', {
          params: {
            path: { profile_id: profile.id },
            query: {
              ...(status ? { status } : {}),
              ...(when === 'upcoming' ? { starts_from: now } : when === 'past' ? { starts_before: now } : {}),
            },
          },
        }),
      ),
  })

  const cancel = useMutation({
    mutationFn: (id: string) =>
      unwrap(
        api.POST('/api/v1/profiles/{profile_id}/bookings/{booking_id}/cancel', {
          params: { path: { profile_id: profile.id, booking_id: id } },
        }),
      ),
    onSuccess: async (booking) => {
      toast.success(`Booking ${booking.reference} cancelled`, 'The customer is told if follow-ups are on.')
      setCancelling(null)
      await queryClient.invalidateQueries({ queryKey: ['bookings', profile.id] })
    },
    onError: (error) => toast.error("The booking wasn't cancelled", errorText(error)),
  })

  const rows = (bookings.data ?? [])
    .filter((booking) => !query || `${booking.reference} ${booking.customer.name ?? ''} ${booking.customer.phone ?? ''}`.toLowerCase().includes(query))
    .sort((a, b) => (when === 'past' ? b.starts_at.localeCompare(a.starts_at) : a.starts_at.localeCompare(b.starts_at)))

  return (
    <>
      <PageHeader title="Bookings" description="Every booking, whether the assistant made it or your team did." />
      <Card flush>
        <div className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
          <Segmented
            label="When"
            value={when}
            options={[
              { value: 'upcoming', label: 'Upcoming' },
              { value: 'past', label: 'Past' },
              { value: 'all', label: 'All' },
            ]}
            onChange={setWhen}
          />
          <Segmented
            label="Status"
            size="sm"
            value={status}
            options={[
              { value: '', label: 'Any status' },
              { value: 'confirmed', label: 'Confirmed' },
              { value: 'cancelled', label: 'Cancelled' },
            ]}
            onChange={setStatus}
          />
          <div className="relative ms-auto w-full sm:w-64">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 inset-s-3 size-4 -translate-y-1/2 text-ink-3" />
            <Input aria-label="Search bookings" placeholder="Reference, name or phone" value={search} onChange={(e) => setSearch(e.target.value)} className="h-9 ps-9" />
          </div>
        </div>
        {bookings.isPending && <Loading className="p-5" rows={5} />}
        {bookings.isError && <ErrorState className="m-5" error={bookings.error} onRetry={() => void bookings.refetch()} />}
        {bookings.data && rows.length === 0 && (
          <EmptyState compact icon={<CalendarDays />} title={query ? 'No booking matches your search' : when === 'upcoming' ? 'No upcoming bookings' : 'No bookings here'}>
            {query ? 'Try a reference like K7M2Q9, or part of a name or number.' : 'Bookings appear as customers book through the assistant.'}
          </EmptyState>
        )}
        {rows.length > 0 && (
          <Table head={['When', 'Reference', 'Customer', 'Service', 'Party', 'Made by', 'Status', '']} label="Bookings">
            {rows.map((booking) => (
              <tr key={booking.id} className={cx('hover:bg-surface-2/50', booking.status === 'cancelled' && 'text-ink-3')}>
                <td className={cx(TD, 'whitespace-nowrap')}>
                  <span className="block font-medium text-ink">{formatDate(booking.starts_at)}</span>
                  <span className="text-xs text-ink-3">
                    {formatTime(booking.starts_at)} to {formatTime(booking.ends_at)}
                  </span>
                </td>
                <td className={TD}>
                  <button type="button" onClick={() => setViewing(booking)} className="rounded font-mono text-[13px] font-semibold tracking-wide text-brand-ink hover:underline dark:text-brand" aria-label={`Booking ${booking.reference} details`}>
                    {booking.reference}
                  </button>
                </td>
                <td className={TD}>
                  <span className="block text-ink">{booking.customer.name ?? '—'}</span>
                  <span className="text-xs text-ink-3">{booking.customer.phone}</span>
                </td>
                <td className={cx(TD, 'text-ink-2')}>{services.get(booking.service_id) ?? booking.service_id}</td>
                <td className={cx(TD, 'text-ink-2 tabular-nums')}>{booking.party_size}</td>
                <td className={cx(TD, 'text-ink-2')}>
                  <span className="inline-flex items-center gap-1.5">
                    {booking.source === 'agent' ? <Bot aria-hidden className="size-3.5" /> : <LayoutDashboard aria-hidden className="size-3.5" />}
                    {booking.source === 'agent' ? 'Assistant' : 'Dashboard'}
                  </span>
                </td>
                <td className={TD}>
                  <StatusPill status={booking.status} />
                </td>
                <td className={cx(TD, 'text-end')}>
                  {booking.status === 'confirmed' && (
                    <Button size="sm" variant="ghost" icon={<CalendarX2 aria-hidden className="size-3.5" />} onClick={() => setCancelling(booking)} aria-label={`Cancel booking ${booking.reference}`}>
                      Cancel
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      <ConfirmDialog
        open={cancelling !== null}
        title={`Cancel booking ${cancelling?.reference ?? ''}?`}
        description={cancelling ? `${cancelling.customer.name ?? 'The customer'}, ${formatDateTime(cancelling.starts_at)}, party of ${cancelling.party_size}. This can't be undone; the slot becomes free again.` : undefined}
        confirmLabel="Cancel booking"
        cancelLabel="Keep booking"
        busy={cancel.isPending}
        onConfirm={() => cancelling && cancel.mutate(cancelling.id)}
        onCancel={() => setCancelling(null)}
      />
      <BookingDrawer profileId={profile.id} booking={viewing} serviceName={viewing ? (services.get(viewing.service_id) ?? viewing.service_id) : ''} onClose={() => setViewing(null)} />
    </>
  )
}

function BookingDrawer({ profileId, booking, serviceName, onClose }: { profileId: string; booking: Booking | null; serviceName: string; onClose: () => void }) {
  const events = useQuery({
    queryKey: ['booking-events', profileId, booking?.id],
    queryFn: () =>
      unwrap(
        api.GET('/api/v1/profiles/{profile_id}/bookings/{booking_id}/events', {
          params: { path: { profile_id: profileId, booking_id: booking?.id ?? '' } },
        }),
      ),
    enabled: booking !== null,
  })
  return (
    <Drawer open={booking !== null} onClose={onClose} title={`Booking ${booking?.reference ?? ''}`} description={booking ? formatDateTime(booking.starts_at) : undefined}>
      {booking && (
        <div className="space-y-6">
          <dl className="divide-y divide-line">
            <Detail label="Status">
              <StatusPill status={booking.status} />
            </Detail>
            <Detail label="Customer">{booking.customer.name ?? '—'}</Detail>
            <Detail label="Phone">{booking.customer.phone ?? '—'}</Detail>
            <Detail label="Service">{serviceName}</Detail>
            <Detail label="Party">{booking.party_size}</Detail>
            <Detail label="Ends">{formatDateTime(booking.ends_at)}</Detail>
            <Detail label="Made by">{booking.source === 'agent' ? 'Assistant' : 'Dashboard'}</Detail>
            {Object.entries(booking.details ?? {}).map(([key, value]) => (
              <Detail key={key} label={humanize(key)}>
                {String(value)}
              </Detail>
            ))}
            {booking.notes && <Detail label="Notes">{booking.notes}</Detail>}
          </dl>
          <div>
            <h3 className="mb-3 text-[13px] font-semibold text-ink">History</h3>
            {events.isPending && <Loading rows={2} />}
            {events.isError && <ErrorState error={events.error} onRetry={() => void events.refetch()} />}
            {events.data && (
              <ol className="space-y-3">
                {events.data.map((event, index) => (
                  <li key={index} className="rounded-lg border border-line px-3 py-2">
                    <p className="text-[13px] font-medium text-ink">
                      {humanize(event.kind)} <span className="font-normal text-ink-3">by {event.actor}</span>
                    </p>
                    <p className="text-xs text-ink-3">{formatDateTime(event.created_at)}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </Drawer>
  )
}
