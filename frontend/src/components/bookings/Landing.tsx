import { useBookingsQuery, type Booking } from '../../api/operations'
import { fullRanges, openRanges, rangeOn, type Range } from '../../lib/calendar'
import { byNight, type Config, type Resource } from '../../lib/catalog'
import { addDays, clock, dayOf, daysBetween, formatDay } from '../../lib/days'
import { Loading } from '../ui'
import { Strip, type StripBlock } from './Strip'

type Spot = { resourceId: string; startsAt: string; endsAt: string; label: string }

/** The day (or the nights) around a booking: what is taken, and where this one goes. Used to
 *  add, to move and to look at a booking. */
export function Landing({
  profileId,
  config,
  day,
  resources,
  spot,
  was = null,
  freed = null,
  ignore,
  near,
}: {
  profileId: string
  config: Config
  day: string
  resources: Resource[]
  spot: Spot | null
  was?: Spot | null
  freed?: Spot | null
  /** The booking being moved: its own time is not "taken". */
  ignore?: string
  /** Without a spot: show the opening this moment is in, say the next free time. */
  near?: string
}) {
  const nightly = byNight(config)
  const { timezone } = config
  const first = nightly ? addDays(day, -2) : day
  const earlier = nightly ? (config.booking_rules.max_nights ?? 30) + 1 : 1
  const shownDays = nightly ? Math.max(9, spot ? daysBetween(first, dayOf(spot.endsAt, timezone)) + 2 : 0) : 1
  const bookings = useBookingsQuery(profileId, {
    starts_from: `${addDays(first, -earlier)}T00:00:00Z`,
    starts_before: `${addDays(first, shownDays + 1)}T00:00:00Z`,
    status: 'confirmed',
  })
  if (!bookings.data) return <Loading rows={2} />

  // Nights are drawn from day to day, visits from minute to minute.
  const place = (item: { starts_at: string; ends_at: string }): Range =>
    nightly ? [daysBetween(first, dayOf(item.starts_at, timezone)), daysBetween(first, dayOf(item.ends_at, timezone))] : rangeOn(day, item, timezone)
  const block = (from: Spot | null): StripBlock | null =>
    from && { lane: from.resourceId, range: place({ starts_at: from.startsAt, ends_at: from.endsAt }), label: from.label }

  const others = bookings.data.filter((item: Booking) => item.id !== ignore)
  const lanes = resources.map((resource) => ({
    id: resource.id,
    name: resource.name,
    taken: fullRanges(
      others.filter((item) => item.resource_id === resource.id).map(place),
      resource.quantity,
    ),
  }))

  const span: Range = nightly ? [0, shownDays] : openingAround(config, day, block(spot)?.range ?? block(freed)?.range ?? (near ? rangeOn(day, { starts_at: near, ends_at: near }, timezone) : null))
  return <Strip span={span} ticks={nightly ? dayTicks(first, shownDays) : hourTicks(span)} lanes={lanes} block={block(spot)} was={block(was)} freed={block(freed)} />
}

/** The opening the booking falls in, so a morning visit is not lost in a whole day. */
function openingAround(config: Config, day: string, range: Range | null): Range {
  const open = openRanges(config, day)
  if (!range) return open[0] ?? [9 * 60, 17 * 60]
  const [from, to] = range
  const around = open.find(([opens, closes]) => opens <= from && from < closes)
  return around ?? [Math.floor(from / 60) * 60 - 60, Math.ceil(to / 60) * 60 + 60]
}

function hourTicks([from, to]: Range) {
  const hours = (to - from) / 60
  const step = (hours > 8 ? 3 : hours > 5 ? 2 : 1) * 60
  const ticks: { at: number; label: string }[] = []
  for (let at = Math.ceil(from / 60) * 60; at < to; at += step) ticks.push({ at, label: clock(at) })
  return ticks
}

function dayTicks(first: string, count: number) {
  const step = count > 24 ? 7 : count > 10 ? 3 : 1
  return Array.from({ length: Math.ceil(count / step) }, (_, index) => ({
    at: index * step,
    label: formatDay(addDays(first, index * step), step > 1 ? { day: 'numeric', month: 'short' } : { day: 'numeric' }),
  }))
}
