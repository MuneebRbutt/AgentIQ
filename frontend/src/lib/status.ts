import { lookup, t } from '../i18n'
import { humanize } from './format'

export type Tone = 'neutral' | 'good' | 'warn' | 'bad' | 'brand'

const TONES: Record<string, Tone> = {
  sent: 'good',
  confirmed: 'good',
  resolved: 'good',
  completed: 'good',
  handled: 'good',
  pending: 'brand',
  open: 'brand',
  acknowledged: 'brand',
  handed_off: 'warn',
  new: 'warn',
  logged: 'warn',
  needs_review: 'warn',
  failed: 'bad',
}

/** Status words used across the API, mapped to a colour. */
export function toneFor(status: string): Tone {
  return TONES[status] ?? 'neutral'
}

/** The word for a status from the API; one we have no word for is made readable. */
export function labelFor(status: string): string {
  return lookup('status', status) ?? humanize(status)
}

/** A message fit to show the operator for any failure. */
export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : t('common.somethingWrong')
}
