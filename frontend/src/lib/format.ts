import { locale, t } from '../i18n'

// 24 hours everywhere, like the calendar and the messages customers get.
const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short', hourCycle: 'h23' })
const dateOnly = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' })
const timeOnly = new Intl.DateTimeFormat(locale, { timeStyle: 'short', hourCycle: 'h23' })
const relative = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
const number = new Intl.NumberFormat(locale)

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  return dateTime.format(new Date(value))
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  return dateOnly.format(new Date(value))
}

export function formatTime(value: string | null | undefined): string {
  if (!value) return '—'
  return timeOnly.format(new Date(value))
}

/** "Thu 22 Oct, 10:00" on the business's own clock, wherever the operator is. */
export function formatBookingTime(value: string, timeZone: string): string {
  const options: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone }
  return new Intl.DateTimeFormat(locale, options).format(new Date(value))
}

/** "10:00" on the business's own clock, for calendars and lists of one day. */
export function formatClock(value: string, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone }).format(new Date(value))
}

/** A running time: 72 seconds → "01:12". */
export function formatElapsed(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 3600],
  ['month', 30 * 24 * 3600],
  ['week', 7 * 24 * 3600],
  ['day', 24 * 3600],
  ['hour', 3600],
  ['minute', 60],
]

/** "5 minutes ago", "in 2 days"; under a minute is "just now". */
export function formatRelative(value: string | null | undefined, now: number = Date.now()): string {
  if (!value) return '—'
  const seconds = (new Date(value).getTime() - now) / 1000
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return relative.format(Math.round(seconds / size), unit)
  }
  return t('common.justNow')
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return number.format(value)
}

export function formatPercent(part: number, whole: number): string {
  if (!whole) return '—'
  return `${Math.round((part / whole) * 100)}%`
}

export function formatMs(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return value >= 1000 ? `${(value / 1000).toFixed(1)} s` : `${Math.round(value)} ms`
}

export function formatBytes(value: number): string {
  if (value < 1024) return `${value} B`
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(0)} KB`
  return `${(value / 1024 / 1024).toFixed(1)} MB`
}

/** "handed_off" → "Handed off". */
export function humanize(value: string): string {
  const words = value.replaceAll('_', ' ')
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** "Sara Khan" → "SK". */
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join('')
}
