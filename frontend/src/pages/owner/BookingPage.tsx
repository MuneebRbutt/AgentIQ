import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useParams } from 'react-router'

import { ApiError, api, unwrap } from '../../api/client'
import { useBookingEventsQuery, useBookingQuery, useDayQuery, useFollowUpsQuery, type Booking } from '../../api/operations'
import { Landing } from '../../components/bookings/Landing'
import { Stepper } from '../../components/bookings/Stepper'
import { TimeGrid } from '../../components/bookings/TimeGrid'
import { BackLink, Button, Card, Detail, EmptyState, ErrorState, Field, Loading, Notice, PageHeader, Segmented, StatusPill, choice, cx, useToast } from '../../components/ui'
import { t, tn } from '../../i18n'
import { historyOf } from '../../lib/booking-history'
import { businessDay, nightsOf } from '../../lib/calendar'
import { byNight, resourceName, resourcesFor, serviceName, stepOf } from '../../lib/catalog'
import { addDays, clock, dayOf, formatDay, isDay, minutesOf } from '../../lib/days'
import { formatBookingTime, formatClock, humanize } from '../../lib/format'
import { at } from '../../lib/nav'
import { errorText } from '../../lib/status'
import { useNow } from '../../lib/useNow'
import { useProfile } from './profile-context'

type Tab = 'details' | 'move' | 'cancel'
const TABS: { value: Tab; label: string }[] = [
  { value: 'details', label: t('bookings.details') },
  { value: 'move', label: t('bookings.move') },
  { value: 'cancel', label: t('bookings.cancel') },
]

/** One booking: where it sits in the day, its details, and moving or cancelling it. Staff may
 *  do both at any notice; the customer is told by the follow-up messages (FR-04-04, FR-07-02). */
export function BookingPage() {
  const { id, config } = useProfile()
  const { bookingId = '' } = useParams()
  const booking = useBookingQuery(id, bookingId)

  if (booking.isPending) return <Loading rows={6} />
  if (booking.isError) {
    if (booking.error instanceof ApiError && (booking.error.status === 404 || booking.error.status === 422)) {
      return (
        <>
          <BackLink to={at(id, 'bookings')}>{t('bookings.back')}</BackLink>
          <EmptyState title={t('bookings.missing')}>{t('bookings.missingDetail')}</EmptyState>
        </>
      )
    }
    return <ErrorState error={booking.error} onRetry={() => void booking.refetch()} />
  }
  const item = booking.data
  const when = formatBookingTime(item.starts_at, config.timezone)
  return (
    <>
      <PageHeader
        back={<BackLink to={`${at(id, 'bookings')}?day=${businessDay(config, item.starts_at)}`}>{t('bookings.back')}</BackLink>}
        title={item.customer.name}
        description={t('bookings.withWhom', { when, whom: resourceName(config, item.resource_id) })}
        actions={<StatusPill status={item.status} />}
      />
      <Body booking={item} />
    </>
  )
}

function Body({ booking }: { booking: Booking }) {
  const { id, config } = useProfile()
  const queryClient = useQueryClient()
  const toast = useToast()
  const now = useNow(60_000)
  const [tab, setTab] = useState<Tab>('details')
  const nightly = byNight(config)
  const { timezone } = config
  const cancelled = booking.status === 'cancelled'
  const today = dayOf(now, timezone)
  // A guest may still arrive this evening, so a stay can be changed all arrival day.
  const started = nightly ? dayOf(booking.starts_at, timezone) < today : new Date(booking.starts_at).getTime() <= now

  const [day, setDay] = useState(() => (nightly ? dayOf(booking.starts_at, timezone) : businessDay(config, booking.starts_at)))
  const [nights, setNights] = useState(() => nightsOf(booking, timezone))
  const [resourceId, setResourceId] = useState(booking.resource_id)
  const [start, setStart] = useState<string | null>(null)
  const moving = tab === 'move'
  const options = useDayQuery(
    id,
    moving ? { service_id: booking.service_id, day, party_size: booking.party_size, booking_id: booking.id, ...(nightly ? { nights } : { step_minutes: stepOf(config, booking.service_id) }) } : null,
  )
  const resources = resourcesFor(config, booking.service_id).filter((resource) => resource.capacity >= booking.party_size)
  // Its own time is free for it, but moving it there would change nothing.
  const sameTime = (a: string, b: string) => new Date(a).getTime() === new Date(b).getTime()
  const same = (option: { starts_at: string; ends_at: string }) =>
    resourceId === booking.resource_id && sameTime(option.starts_at, booking.starts_at) && sameTime(option.ends_at, booking.ends_at)
  const list = (options.data ?? []).filter((option) => !same(option))
  const free = list.filter((option) => option.resource_ids.includes(resourceId))
  const target = nightly ? free[0] : free.find((option) => option.starts_at === start)

  async function changed() {
    await queryClient.invalidateQueries({ queryKey: ['bookings', id] })
    await queryClient.invalidateQueries({ queryKey: ['follow-ups', id] })
    await queryClient.invalidateQueries({ queryKey: ['day', id] })
  }

  const move = useMutation({
    mutationFn: (to: { starts_at: string }) =>
      unwrap(
        api.PATCH('/api/v1/profiles/{profile_id}/bookings/{booking_id}', {
          params: { path: { profile_id: id, booking_id: booking.id } },
          body: {
            start: nightly ? `${day}T00:00` : `${dayOf(to.starts_at, timezone)}T${clock(minutesOf(to.starts_at, timezone))}`,
            resource_id: resourceId,
            ...(nightly ? { nights } : {}),
          },
        }),
      ),
    onSuccess: async (moved) => {
      await changed()
      setTab('details')
      setStart(null)
      toast.success(t('bookings.movedToast', { when: formatBookingTime(moved.starts_at, timezone) }), config.follow_up?.confirmation === false ? undefined : t('bookings.told'))
    },
    onError: () => void options.refetch(),
  })
  const cancel = useMutation({
    mutationFn: () => unwrap(api.POST('/api/v1/profiles/{profile_id}/bookings/{booking_id}/cancel', { params: { path: { profile_id: id, booking_id: booking.id } } })),
    onSuccess: async () => {
      await changed()
      setTab('details')
      toast.success(t('bookings.cancelledToast', { code: booking.reference }), tellsOnCancel ? t('bookings.told') : undefined)
    },
  })
  const tellsOnCancel = config.follow_up?.cancellation !== false

  function choose(next: Tab) {
    move.reset()
    cancel.reset()
    setStart(null)
    setTab(next)
  }

  const first = booking.customer.name.split(' ')[0]
  const label = (startsAt: string) => (nightly ? first : `${first} ${formatClock(startsAt, timezone)}`)
  const here = { resourceId: booking.resource_id, startsAt: booking.starts_at, endsAt: booking.ends_at, label: label(booking.starts_at) }
  const there = target && { resourceId, startsAt: target.starts_at, endsAt: target.ends_at, label: label(target.starts_at) }
  const story = cancelled ? t('bookings.freeAgain') : tab === 'cancel' ? t('bookings.freesTime') : moving ? t('bookings.watchMove') : nightly ? t('bookings.sitsNights') : t('bookings.sits')
  // Lanes for the others only while choosing; otherwise just the one it is in.
  const lanes = moving && resources.length > 0 ? resources : config.resources.filter((resource) => resource.id === booking.resource_id)
  const shownDay = moving ? day : nightly ? dayOf(booking.starts_at, timezone) : businessDay(config, booking.starts_at)

  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="min-w-0 space-y-5">
        <Card>
          <div className="mb-3 flex flex-wrap justify-between gap-x-4 gap-y-1">
            <strong aria-live="polite">{story}</strong>
            <span className="text-ink-2">{formatDay(shownDay)}</span>
          </div>
          {lanes.length > 0 && (
            <Landing
              profileId={id}
              config={config}
              day={shownDay}
              resources={lanes}
              ignore={booking.id}
              spot={cancelled ? null : (there ?? here)}
              was={there ? here : null}
              freed={cancelled ? { ...here, label: t('bookings.free') } : null}
            />
          )}
        </Card>
        {!cancelled && !started && <Segmented label={t('bookings.views')} value={tab} options={TABS} onChange={choose} />}
        {!cancelled && started && <p className="text-ink-2">{t('bookings.started')}</p>}
        {tab === 'details' && <Facts booking={booking} />}
        {moving && (
          <Card title={t('bookings.newTime')} description={t('bookings.newTimeDetail')}>
            <div className="space-y-5">
              <div className="flex flex-wrap items-end gap-x-8 gap-y-4">
                <Field label={t('bookings.day')} className="w-48">
                  {(props) => (
                    <input
                      {...props}
                      type="date"
                      min={today}
                      max={addDays(today, config.booking_rules.max_advance_days ?? 90)}
                      value={day}
                      onChange={(event) => {
                        if (!isDay(event.target.value)) return
                        setDay(event.target.value)
                        setStart(null)
                      }}
                    />
                  )}
                </Field>
                {nightly && (
                  <Stepper label={t('bookings.howManyNights')} value={nights} min={1} max={config.booking_rules.max_nights ?? 365} words={tn('bookings.nights', nights)} onChange={setNights} />
                )}
              </div>
              {resources.length > 1 && (
                <div role="group" aria-label={t('bookings.with')} className="flex flex-wrap gap-2">
                  {resources.map((resource) => (
                    <button key={resource.id} type="button" aria-pressed={resource.id === resourceId} className={choice(resource.id === resourceId)} onClick={() => setResourceId(resource.id)}>
                      {resource.name}
                    </button>
                  ))}
                </div>
              )}
              {options.isPending && <Loading rows={2} />}
              {options.isError && <ErrorState error={options.error} onRetry={() => void options.refetch()} />}
              {options.data && free.length === 0 && <p className="font-semibold text-ink-2">{nightly ? t('bookings.stayFull') : t('bookings.noTimes')}</p>}
              {!nightly && <TimeGrid onlyFree options={list} resourceId={resourceId} chosen={start} timeZone={timezone} onChoose={setStart} />}
              {move.isError && <Notice title={move.error instanceof ApiError && move.error.status === 409 ? t('bookings.justTaken') : undefined}>{errorText(move.error)}</Notice>}
              <Button disabled={!target} loading={move.isPending} onClick={() => target && move.mutate(target)}>
                {target ? t('bookings.moveTo', { when: formatBookingTime(target.starts_at, timezone) }) : t('bookings.pickNew')}
              </Button>
            </div>
          </Card>
        )}
        {tab === 'cancel' && (
          <section className="space-y-3 rounded-2xl bg-bad-soft p-6">
            <h2 className="text-xl">{t('bookings.confirmCancel')}</h2>
            <p className="text-ink-2">{tellsOnCancel ? t('bookings.confirmCancelTold', { name: first }) : t('bookings.confirmCancelDetail')}</p>
            {cancel.isError && <Notice>{errorText(cancel.error)}</Notice>}
            <div className="flex flex-wrap gap-2">
              <Button variant="danger" loading={cancel.isPending} onClick={() => cancel.mutate()}>
                {t('bookings.yesCancel')}
              </Button>
              <Button variant="secondary" onClick={() => choose('details')}>
                {t('common.keepIt')}
              </Button>
            </div>
          </section>
        )}
      </div>
      <History booking={booking} />
    </div>
  )
}

function Facts({ booking }: { booking: Booking }) {
  const { config } = useProfile()
  const label = (key: string) => config.booking_rules.custom_fields?.find((field) => field.key === key)?.label ?? humanize(key.replaceAll('-', '_'))
  return (
    <Card>
      <dl className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-5">
        <Detail label={t('bookings.service')}>{serviceName(config, booking.service_id)}</Detail>
        <Detail label={t('bookings.code')}>
          <span className="font-mono">{booking.reference}</span>
        </Detail>
        {byNight(config) && <Detail label={t('bookings.whenNight')}>{tn('bookings.nights', nightsOf(booking, config.timezone))}</Detail>}
        {booking.party_size > 1 && <Detail label={t('bookings.howMany')}>{booking.party_size}</Detail>}
        <Detail label={t('bookings.phone')}>
          <a href={`tel:${booking.customer.phone.replace(/[^\d+]/g, '')}`} className="hover:underline">
            {booking.customer.phone}
          </a>
        </Detail>
        {booking.customer.email && <Detail label={t('bookings.email')}>{booking.customer.email}</Detail>}
        {Object.entries(booking.details).map(([key, value]) => (
          <Detail key={key} label={label(key)}>
            {String(value)}
          </Detail>
        ))}
        <Detail label={t('bookings.bookedBy')}>{booking.source === 'dashboard' ? t('bookings.byTeam') : t('bookings.byAssistant')}</Detail>
        {booking.notes && <Detail label={t('bookings.notes')}>{booking.notes}</Detail>}
      </dl>
    </Card>
  )
}

function History({ booking }: { booking: Booking }) {
  const { id, config } = useProfile()
  const events = useBookingEventsQuery(id, booking.id)
  const messages = useFollowUpsQuery(id, { booking_id: booking.id })
  return (
    <Card title={t('bookings.history')}>
      {events.isPending || messages.isPending ? (
        <Loading rows={2} />
      ) : (
        <ol className="space-y-4">
          {historyOf(events.data ?? [], messages.data ?? [], config).map((item) => (
            <li key={item.key} className="flex gap-3.5">
              <span aria-hidden className={cx('mt-1.5 size-3.5 shrink-0 rounded-full border-2', item.planned ? 'border-line-strong' : 'border-brand bg-brand')} />
              <span>
                <strong className="block leading-snug">{item.title}</strong>
                <span className="text-[13.5px] text-ink-3">{item.note}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}
