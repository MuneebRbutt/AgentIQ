// The arithmetic behind the booking calendar: opening hours as minutes of a day, which
// bookings sit side by side, and when something is full. Pure, so it is easy to test.
import { byNight, type Config, type Resource } from './catalog'
import { addDays, dayOf, daysBetween, minutesOf, toMinutes, weekdayOf } from './days'

/** From and to, in minutes since the day began (more than 1440 is after midnight). */
export type Range = [from: number, to: number]
type Timed = { starts_at: string; ends_at: string }

export const DAY = 24 * 60

/** When the business is open that day. A night that ends at 00:30 runs to 24:30. */
export function openRanges(config: Config, day: string): Range[] {
  return (config.opening_hours[weekdayOf(day)] ?? []).map((hours) => {
    const from = toMinutes(hours.opens)
    const to = toMinutes(hours.closes)
    return [from, to < from ? to + DAY : to]
  })
}

/** A moment, counted from the start of `day` on the business's clock. */
export function minutesFrom(day: string, moment: string, timeZone: string): number {
  return daysBetween(day, dayOf(moment, timeZone)) * DAY + minutesOf(moment, timeZone)
}

export function rangeOn(day: string, item: Timed, timeZone: string): Range {
  return [minutesFrom(day, item.starts_at, timeZone), minutesFrom(day, item.ends_at, timeZone)]
}

/** The day a booking belongs to: a table at 00:15 belongs to the evening before, if that
 *  evening was still open. */
export function businessDay(config: Config, moment: string): string {
  const day = dayOf(moment, config.timezone)
  if (byNight(config)) return day
  const before = addDays(day, -1)
  const late = minutesOf(moment, config.timezone) + DAY
  return openRanges(config, before).some(([from, to]) => from <= late && late < to) ? before : day
}

/** The parts of a day worth drawing: opening hours, plus the hours around any booking that
 *  is outside them (the hours may have changed since it was made). */
export function shownRanges(open: Range[], booked: Range[]): Range[] {
  const outside = booked
    .filter(([from, to]) => !open.some(([opens, closes]) => opens <= from && to <= closes))
    .map(([from, to]): Range => [Math.floor(from / 60) * 60, Math.ceil(to / 60) * 60])
  const merged: Range[] = []
  for (const [from, to] of [...open, ...outside].sort((a, b) => a[0] - b[0])) {
    const last = merged[merged.length - 1]
    if (last && from <= last[1]) last[1] = Math.max(last[1], to)
    else merged.push([from, to])
  }
  return merged
}

export type Placed<T> = { item: T; range: Range; lane: number; lanes: number }

/** Bookings that overlap go side by side, so none hides another. */
export function sideBySide<T>(items: { item: T; range: Range }[]): Placed<T>[] {
  const sorted = [...items].sort((a, b) => a.range[0] - b.range[0] || a.range[1] - b.range[1])
  const placed: Placed<T>[] = []
  let group: Placed<T>[] = []
  let ends: number[] = []
  function close() {
    for (const entry of group) entry.lanes = ends.length
    placed.push(...group)
    group = []
    ends = []
  }
  for (const { item, range } of sorted) {
    if (group.length > 0 && ends.every((end) => end <= range[0])) close()
    const free = ends.findIndex((end) => end <= range[0])
    const lane = free === -1 ? ends.length : free
    ends[lane] = range[1]
    group.push({ item, range, lane, lanes: 1 })
  }
  close()
  return placed
}

/** When every unit is taken: with 8 tables for two, only the times all 8 are booked. */
export function fullRanges(booked: Range[], units: number): Range[] {
  const changes = booked.flatMap(([from, to]) => [
    { at: from, by: 1 },
    { at: to, by: -1 },
  ])
  // An end comes before a start at the same moment: back to back is not an overlap.
  changes.sort((a, b) => a.at - b.at || a.by - b.by)
  const full: Range[] = []
  let used = 0
  let since: number | null = null
  for (const { at, by } of changes) {
    used += by
    if (used >= units && since === null) since = at
    else if (used < units && since !== null) {
      if (at > since) full.push([since, at])
      since = null
    }
  }
  return full
}

/** How many units of a room type are taken on the night of `day`. */
export function takenOn(day: string, resource: Resource, bookings: (Timed & { resource_id: string })[], timeZone: string): number {
  return bookings.filter((booking) => booking.resource_id === resource.id && sleepsOn(day, booking, timeZone)).length
}

/** In the house on the night of `day`: the day of leaving is not a night. */
export function sleepsOn(day: string, booking: Timed, timeZone: string): boolean {
  return dayOf(booking.starts_at, timeZone) <= day && day < dayOf(booking.ends_at, timeZone)
}

export function nightsOf(booking: Timed, timeZone: string): number {
  return Math.max(1, daysBetween(dayOf(booking.starts_at, timeZone), dayOf(booking.ends_at, timeZone)))
}
