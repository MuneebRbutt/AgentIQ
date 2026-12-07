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

// Words the operator sees where the API's own word would read oddly (NFR02).
const LABELS: Record<string, string> = {
  pending: 'Scheduled',
  handoff: 'Handed off',
  needs_info: 'Needs info',
  needs_confirmation: 'Awaiting yes',
  no_answer: 'No answer',
  follow_up: 'Follow-up',
  ok: 'Healthy',
  unavailable: 'Down',
}

/** "handed_off" → "Handed off"; a few words get a friendlier label. */
export function labelFor(status: string): string {
  return LABELS[status] ?? humanize(status)
}

/** A message fit to show the operator for any failure. */
export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}
