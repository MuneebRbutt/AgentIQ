// The messages sent after a booking or a conversation (FR-07), in the order a customer
// gets them, and what they look like once their details are filled in.
import type { Config } from './catalog'
import { byNight } from './catalog'
import { t } from '../i18n'
import { addDays, dayOf } from './days'
import { formatBookingTime } from './format'

export const MESSAGES = ['confirmation', 'feedback', 'reminder', 'update', 'cancellation'] as const
export type Message = (typeof MESSAGES)[number]

const FEEDBACK_WORDS = ['name', 'business', 'business_phone'] as const
const BOOKING_WORDS = ['name', 'business', 'service', 'when', 'party_size', 'reference', 'business_phone'] as const
export type Word = (typeof BOOKING_WORDS)[number]

/** The details a message may use; the API refuses any other. */
export function wordsFor(message: Message): readonly Word[] {
  return message === 'feedback' ? FEEDBACK_WORDS : BOOKING_WORDS
}

export function isOn(config: Config, message: Message): boolean {
  const rules = config.follow_up
  if (message === 'reminder') return (rules?.reminder_hours_before ?? [24]).length > 0
  if (message === 'feedback') return rules?.feedback === true
  if (message === 'cancellation') return rules?.cancellation !== false
  return rules?.confirmation !== false // a change goes with the confirmation
}

/** A message as a customer would read it, for a made-up booking of this business. */
export function filled(config: Config, text: string): string {
  const start = config.booking_rules.check_in_time?.slice(0, 5) ?? '10:00'
  const day = addDays(dayOf(Date.now(), 'UTC'), 1)
  const values: Record<Word, string> = {
    name: t('setup.messages.sample'),
    business: config.name,
    service: byNight(config) ? (config.resources[0]?.name ?? '') : (config.services[0]?.name ?? ''),
    when: formatBookingTime(`${day}T${start}:00Z`, 'UTC'),
    party_size: String(Math.max(config.booking_rules.min_party_size ?? 1, Math.min(2, config.booking_rules.max_party_size))),
    reference: 'K7M2Q9',
    business_phone: config.contact?.phone ?? '',
  }
  return text.replace(/\{(\w+)\}/g, (whole, word: string) => (Object.hasOwn(values, word) ? values[word as Word] : whole))
}
