// "Are you open?" for any moment of the week, from the opening hours on the screen.
import type { Config } from './catalog'
import { DAY, type Range } from './calendar'
import { toMinutes, WEEKDAYS, type Weekday } from './days'

export type Hours = Config['opening_hours']

/** The openings of a weekday in minutes; one that ends after midnight runs past 1440.
 *  An opening whose times are being typed is left out. */
export function rangesOf(hours: Hours, day: Weekday): Range[] {
  return (hours[day] ?? []).flatMap(({ opens, closes }) => {
    if (!opens || !closes || opens === closes) return []
    const from = toMinutes(opens)
    const to = toMinutes(closes)
    return [[from, to < from ? to + DAY : to] as Range]
  })
}

/** The part of the day worth drawing for a whole week, on round hours. */
export function scaleOf(hours: Hours): Range {
  const all = WEEKDAYS.flatMap((day) => rangesOf(hours, day))
  if (all.length === 0) return [8 * 60, 22 * 60]
  const from = Math.min(...all.map((range) => range[0]))
  const to = Math.max(...all.map((range) => range[1]))
  const end = Math.ceil(to / 60) * 60
  return [Math.max(0, Math.floor(from / 60) * 60 - 60), end >= DAY ? end : end + 60]
}

export type OpenState = { open: true; until: number; always: boolean } | { open: false; next: { day: Weekday; sameDay: boolean; at: number } | null }

/** `minutes` may run past midnight: 1470 on a Friday is Saturday, 00:30. */
export function openAt(hours: Hours, day: Weekday, minutes: number): OpenState {
  const index = WEEKDAYS.indexOf(day) + Math.floor(minutes / DAY)
  const at = minutes % DAY
  const dayAt = (offset: number) => WEEKDAYS[(((index + offset) % 7) + 7) % 7]
  const today = rangesOf(hours, dayAt(0))
  const lastNight = rangesOf(hours, dayAt(-1)).map(([from, to]) => [from - DAY, to - DAY] as Range)
  const now = [...lastNight, ...today].find(([from, to]) => from <= at && at < to)
  if (now) return { open: true, until: now[1] % DAY, always: now[1] - now[0] >= DAY - 1 }
  for (let offset = 0; offset <= 7; offset += 1) {
    const starts = rangesOf(hours, dayAt(offset))
      .map(([from]) => from)
      .filter((from) => offset > 0 || from > at)
    if (starts.length > 0) return { open: false, next: { day: dayAt(offset), sameDay: offset === 0, at: Math.min(...starts) } }
  }
  return { open: false, next: null }
}
