import { t, tn } from '../i18n'

/** A length of time in words: 90 → "1 h 30 min", 120 → "2 hours", 2880 → "2 days". */
export function lengthWords(minutes: number): string {
  const whole = Math.round(minutes)
  if (whole >= 2880 && whole % 1440 === 0) return tn('time.days', whole / 1440)
  if (whole >= 60 && whole % 60 === 0) return tn('time.hours', whole / 60)
  if (whole > 60) return t('time.hoursMinutes', { hours: Math.floor(whole / 60), minutes: whole % 60 })
  return tn('time.minutes', whole)
}

/** The same, rounded to what a person would say: "3 hours", "12 days". */
export function roughly(minutes: number): string {
  if (minutes < 60) return tn('time.minutes', Math.round(minutes))
  if (minutes < 36 * 60) return tn('time.hours', Math.round(minutes / 60))
  return tn('time.days', Math.round(minutes / 1440))
}
