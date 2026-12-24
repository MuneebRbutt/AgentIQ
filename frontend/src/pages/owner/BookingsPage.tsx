import { CalendarPlus } from 'lucide-react'
import { useState } from 'react'
import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router'

import { useBookingsQuery, type Booking } from '../../api/operations'
import { DayCalendar } from '../../components/bookings/DayCalendar'
import { NightGrid, RoomBar, type Night } from '../../components/bookings/NightGrid'
import { WeekBar } from '../../components/bookings/WeekBar'
import { Button, ButtonLink, Card, ErrorState, Loading, PageHeader, Row, StatusPill, cx } from '../../components/ui'
import { t, tn } from '../../i18n'
import { businessDay, minutesFrom, nightsOf, openRanges, rangeOn, sleepsOn, takenOn } from '../../lib/calendar'
import { byNight, laneColor, resourceName, serviceName } from '../../lib/catalog'
import { addDays, clock, dayOf, formatDay, isDay, toMinutes, weekOf } from '../../lib/days'
import { formatNumber } from '../../lib/format'
import { at } from '../../lib/nav'
import { useNow } from '../../lib/useNow'
import { useProfile } from './profile-context'

const WAIT = { long: '…', short: '…' }

/** Bookings the way the business thinks of them: a day of times, or nights in a room
 *  (FR-04, FR-08-03). The profile's booking rules decide, never the kind of business. */
export function BookingsPage() {
  const { id, config } = useProfile()
  const now = useNow(60_000)
  const [params, setParams] = useSearchParams()
  const nightly = byNight(config)
  const today = businessDay(config, new Date(now).toISOString())
  const asked = params.get('day')
  const day = asked && isDay(asked) ? asked : today
  const week = weekOf(day)
  // A guest may have arrived long before this week. The API compares moments, so the days
  // are asked for with room for any time zone and sorted out here.
  const earlier = nightly ? (config.booking_rules.max_nights ?? 30) + 1 : 1
  const bookings = useBookingsQuery(id, { starts_from: `${addDays(week[0], -earlier)}T00:00:00Z`, starts_before: `${addDays(week[6], 2)}T00:00:00Z` })
  const ready = bookings.data !== undefined && !bookings.isPlaceholderData
  const all = ready ? bookings.data : []

  function open(next: string) {
    setParams(next === today ? {} : { day: next }, { replace: true })
  }

  return (
    <>
      <PageHeader
        title={t('bookings.title')}
        description={nightly ? t('bookings.nightsTitle') : day === today ? t('bookings.today', { day: formatDay(day) }) : formatDay(day)}
        actions={
          <ButtonLink to={`${at(id, 'bookings', 'new')}?day=${day < today ? today : day}`} icon={<CalendarPlus aria-hidden className="size-4" />}>
            {t('bookings.add')}
          </ButtonLink>
        }
      />
      {bookings.isError ? (
        <ErrorState error={bookings.error} onRetry={() => void bookings.refetch()} />
      ) : nightly ? (
        <Nights day={day} today={today} bookings={all.filter((item) => item.status === 'confirmed')} ready={ready} onDay={open} />
      ) : (
        <Day day={day} today={today} now={now} bookings={all} ready={ready} onDay={open} />
      )}
    </>
  )
}

function Day({ day, today, now, bookings, ready, onDay }: { day: string; today: string; now: number; bookings: Booking[]; ready: boolean; onDay: (day: string) => void }) {
  const { id, config } = useProfile()
  const [chosen, setChosen] = useState<string | null>(null)
  const confirmed = bookings.filter((item) => item.status === 'confirmed')
  const onThatDay = (list: Booking[], which: string) => list.filter((item) => businessDay(config, item.starts_at) === which)
  const items = onThatDay(confirmed, day)
  const cancelled = onThatDay(bookings, day).filter((item) => item.status === 'cancelled')
  // Without a choice, today starts at the next visit and other days at the first one.
  const one = items.find((item) => item.id === chosen) ?? items.find((item) => new Date(item.ends_at).getTime() > now) ?? items[0]

  function note(which: string) {
    if (!ready) return WAIT
    const count = onThatDay(confirmed, which).length
    if (count) return { long: tn('bookings.booked', count), short: formatNumber(count) }
    return openRanges(config, which).length ? { long: t('bookings.free'), short: t('bookings.free') } : { long: t('bookings.closed'), short: t('bookings.closedShort') }
  }

  return (
    <>
      <WeekBar day={day} today={today} note={note} onDay={onDay} />
      {!ready ? (
        <Loading rows={6} />
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-5">
            <Card flush className="max-sm:hidden">
              <DayCalendar
                profileId={id}
                config={config}
                day={day}
                bookings={items}
                chosenId={one?.id}
                now={day === today ? minutesFrom(day, new Date(now).toISOString(), config.timezone) : null}
                onChoose={setChosen}
              />
            </Card>
            {/* A phone has no room for columns, so it gets the same day as a list. */}
            <Card flush className="sm:hidden">
              {items.length === 0 && <Nobody closed={openRanges(config, day).length === 0} />}
              {items.map((item) => (
                <BookingRow key={item.id} booking={item} day={day} />
              ))}
            </Card>
            {cancelled.length > 0 && (
              <Card flush title={t('bookings.cancelledThatDay')}>
                {cancelled.map((item) => (
                  <BookingRow key={item.id} booking={item} day={day} />
                ))}
              </Card>
            )}
          </div>
          <aside aria-label={t('bookings.chosen')} className="rounded-3xl border border-line bg-surface-2 p-6 max-sm:hidden xl:sticky xl:top-6">
            {one ? <Chosen booking={one} day={day} /> : <Nobody closed={openRanges(config, day).length === 0} />}
          </aside>
        </div>
      )}
    </>
  )
}

function Nobody({ closed }: { closed: boolean }) {
  return (
    <div className="max-sm:p-5">
      <h2 className="text-[22px]">{t('bookings.nobody')}</h2>
      <p className="mt-1 text-ink-2">{closed ? t('bookings.closedDetail') : t('bookings.nobodyDetail')}</p>
    </div>
  )
}

function Chosen({ booking, day }: { booking: Booking; day: string }) {
  const { id, config } = useProfile()
  const [from, to] = rangeOn(day, booking, config.timezone)
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2.5">
        <h2 aria-live="polite" className="min-w-0 text-2xl leading-tight break-words">
          {booking.customer.name}
        </h2>
        <StatusPill status={booking.status} />
      </div>
      <div>
        <p className="font-display text-[28px] leading-tight font-bold">{t('bookings.time', { from: clock(from), to: clock(to) })}</p>
        <p className="text-sm text-ink-3">{tn('bookings.minutes', to - from)}</p>
      </div>
      <div>
        <p className="font-bold">{serviceName(config, booking.service_id)}</p>
        <p className="flex items-center gap-2 text-ink-2">
          <span aria-hidden className={cx('size-3 shrink-0 rounded', laneColor(config, booking.resource_id))} />
          {resourceName(config, booking.resource_id)}
        </p>
        {booking.party_size > 1 && <p className="text-ink-2">{tn('bookings.people', booking.party_size)}</p>}
      </div>
      <ButtonLink variant="secondary" to={at(id, 'bookings', booking.id)}>
        {t('bookings.openOne')}
      </ButtonLink>
    </div>
  )
}

function BookingRow({ booking, day }: { booking: Booking; day: string }) {
  const { id, config } = useProfile()
  return (
    <Row
      to={at(id, 'bookings', booking.id)}
      title={`${clock(rangeOn(day, booking, config.timezone)[0])} · ${booking.customer.name}`}
      detail={`${resourceName(config, booking.resource_id)} · ${serviceName(config, booking.service_id)}`}
      end={<StatusPill status={booking.status} />}
    />
  )
}

const GUESTS = 6

function Nights({ day, today, bookings, ready, onDay }: { day: string; today: string; bookings: Booking[]; ready: boolean; onDay: (day: string) => void }) {
  const { id, config } = useProfile()
  const [resourceId, setResourceId] = useState(config.resources[0].id)
  const [all, setAll] = useState(false)
  const { timezone } = config
  const resource = config.resources.find((item) => item.id === resourceId) ?? config.resources[0]
  const guests = bookings.filter((item) => item.resource_id === resource.id && sleepsOn(day, item, timezone))
  const shown = all ? guests : guests.slice(0, GUESTS)
  const arriving = bookings.filter((item) => dayOf(item.starts_at, timezone) === day)
  const leaving = bookings.filter((item) => dayOf(item.ends_at, timezone) === day)
  const named = day === today ? t('common.today').toLowerCase() : formatDay(day, { weekday: 'short', day: 'numeric', month: 'short' })
  const hour = (time: string | null | undefined) => clock(toMinutes(time ?? '00:00'))

  function choose(night: Night) {
    setResourceId(night.resourceId)
    setAll(false)
    if (night.day !== day) onDay(night.day)
  }

  function freeRooms(which: string) {
    if (!ready) return WAIT
    const free = config.resources.reduce((sum, item) => sum + Math.max(0, item.quantity - takenOn(which, item, bookings, timezone)), 0)
    return free ? { long: tn('bookings.left', free), short: formatNumber(free) } : { long: t('bookings.full'), short: t('bookings.full') }
  }

  return (
    <>
      <WeekBar day={day} today={today} note={freeRooms} onDay={onDay} />
      {!ready ? (
        <Loading rows={6} />
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-5">
            <Card flush className="max-sm:hidden">
              <NightGrid config={config} bookings={bookings} chosen={{ resourceId: resource.id, day }} today={today} onChoose={choose} />
              <p className="flex items-center gap-2 border-t border-line px-5 py-3 text-[13px] text-ink-2">
                <span aria-hidden className="h-2 w-9 overflow-hidden rounded-full bg-line">
                  <span className="block h-full w-5 rounded-full bg-brand" />
                </span>
                {t('bookings.barMeans')}
              </p>
            </Card>
            <ul className="space-y-3 sm:hidden">
              {config.resources.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-pressed={item.id === resource.id}
                    onClick={() => choose({ resourceId: item.id, day })}
                    className={cx('block w-full rounded-2xl border p-4 text-start', item.id === resource.id ? 'border-link bg-brand-soft' : 'border-line bg-surface')}
                  >
                    <span className="block font-semibold">{item.name}</span>
                    <RoomBar resource={item} taken={takenOn(day, item, bookings, timezone)} />
                  </button>
                </li>
              ))}
            </ul>
            <div className="grid gap-5 md:grid-cols-2">
              <Moves title={t('bookings.arriving', { day: named, time: hour(config.booking_rules.check_in_time) })} none={t('bookings.nobodyArriving')} bookings={arriving} />
              <Moves title={t('bookings.leaving', { day: named, time: hour(config.booking_rules.check_out_time) })} none={t('bookings.nobodyLeaving')} bookings={leaving} />
            </div>
          </div>
          <aside aria-label={t('bookings.chosenNight')} aria-live="polite" className="space-y-4 rounded-3xl border border-line bg-surface-2 p-6 max-sm:order-first xl:sticky xl:top-6">
            <div>
              <h2 className="text-[22px]">{resource.name}</h2>
              <p className="text-ink-2">{t('bookings.nightOf', { day: formatDay(day, { weekday: 'short', day: 'numeric', month: 'short' }) })}</p>
            </div>
            <div>
              <RoomBar big resource={resource} taken={guests.length} />
              <p className="mt-2 text-ink-2">{t('bookings.taken', { taken: guests.length, total: resource.quantity })}</p>
            </div>
            {guests.length >= resource.quantity && <p className="font-bold text-bad">{t('bookings.fullDetail')}</p>}
            {guests.length > 0 && (
              <ul className="divide-y divide-line border-t border-line">
                {shown.map((item) => (
                  <li key={item.id}>
                    <ButtonLink variant="ghost" to={at(id, 'bookings', item.id)} className="h-auto! w-full justify-between! gap-3 rounded-lg! px-2! py-2.5">
                      <span className="truncate text-ink">{item.customer.name}</span>
                      <span className="font-medium">{tn('bookings.nights', nightsOf(item, timezone))}</span>
                    </ButtonLink>
                  </li>
                ))}
              </ul>
            )}
            {guests.length > shown.length && (
              <Button variant="secondary" size="sm" onClick={() => setAll(true)}>
                {tn('bookings.showAll', guests.length)}
              </Button>
            )}
          </aside>
        </div>
      )}
    </>
  )
}

function Moves({ title, none, bookings }: { title: ReactNode; none: string; bookings: Booking[] }) {
  const { id, config } = useProfile()
  return (
    <Card flush title={title}>
      {bookings.length === 0 && <p className="px-5 py-4 text-ink-2">{none}</p>}
      {bookings.map((item) => (
        <Row
          key={item.id}
          to={at(id, 'bookings', item.id)}
          title={item.customer.name}
          detail={`${resourceName(config, item.resource_id)}, ${tn('bookings.nights', nightsOf(item, config.timezone))}`}
        />
      ))}
    </Card>
  )
}
