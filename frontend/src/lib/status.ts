import { lookup, t } from '../i18n'
import { humanize } from './format'

export type Tone = 'neutral' | 'good' | 'warn' | 'bad' | 'info' | 'brand'

const GOOD = ['sent', 'confirmed', 'resolved', 'closed', 'completed', 'positive', 'answered', 'booked', 'ok']
const INFO = ['pending', 'acknowledged', 'logged', 'open', 'needs_info', 'needs_confirmation']
const BAD = ['failed', 'handed_off', 'handoff', 'negative', 'rejected', 'unavailable', 'degraded']
const WARN = ['cancelled', 'no_answer', 'clarify', 'needs_review']

/** Status words used across the API, mapped to a colour. */
export function toneFor(status: string): Tone {
  if (GOOD.includes(status)) return 'good'
  if (INFO.includes(status)) return 'info'
  if (BAD.includes(status)) return 'bad'
  if (WARN.includes(status)) return 'warn'
  return 'neutral'
}

/** The word for a status from the API; one we have no word for is made readable. */
export function labelFor(status: string): string {
  return lookup('status', status) ?? humanize(status)
}

/** A message fit to show the operator for any failure. */
export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : t('common.somethingWrong')
}
