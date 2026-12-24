// Calendar days on the business's own clock, as "2026-12-24", whatever clock the owner's
// computer is on. Bookings are sent as the business's wall-clock time (no offset), which
// the API reads in the business's time zone.
import { locale } from '../i18n'

const DAY_MS = 86_400_000

export function dayOf(moment: string | number | Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(moment))
}

/** Minutes since midnight at the business. */
export function minutesOf(moment: string | number | Date, timeZone: string): number {
  const [hours, minutes] = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .format(new Date(moment))
    .split(':')
  return Number(hours) * 60 + Number(minutes)
}

// Days are handled as UTC midnights, so summer time never adds or drops one.
function utc(day: string): Date {
  return new Date(`${day}T00:00:00Z`)
}

export function addDays(day: string, count: number): string {
  return new Date(utc(day).getTime() + count * DAY_MS).toISOString().slice(0, 10)
}

export function daysBetween(from: string, to: string): number {
  return Math.round((utc(to).getTime() - utc(from).getTime()) / DAY_MS)
}

export const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const
export type Weekday = (typeof WEEKDAYS)[number]

export function weekdayOf(day: string): Weekday {
  return WEEKDAYS[(utc(day).getUTCDay() + 6) % 7]
}

/** Monday to Sunday of the week the day is in. */
export function weekOf(day: string): string[] {
  const monday = addDays(day, -WEEKDAYS.indexOf(weekdayOf(day)))
  return WEEKDAYS.map((_, index) => addDays(monday, index))
}

export function formatDay(day: string, options: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' }): string {
  return new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(utc(day))
}

/** "monday" in the words of the screen's language. */
export function weekdayName(day: Weekday, width: 'long' | 'short' = 'long'): string {
  return formatDay(addDays('2024-01-01', WEEKDAYS.indexOf(day)), { weekday: width }) // a Monday
}

/** 570 → "09:30", also for opening hours, which the API writes the same way. */
export function clock(minutes: number): string {
  return `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
}

/** "09:30" or "09:30:00" → 570. */
export function toMinutes(time: string): number {
  const [hours, minutes] = time.split(':')
  return Number(hours) * 60 + Number(minutes)
}

/** Whether an address bar or a date field really holds a day. */
export function isDay(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
}
