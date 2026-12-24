import type { Schemas } from '../api/client'
import { t } from '../i18n'
import { formatBookingTime } from './format'

type Session = Pick<Schemas['SessionOut'], 'customer_name' | 'customer_phone' | 'customer_email' | 'summary'>

/** Who the conversation is with: the name if they gave one, else how they reached us. */
export function customerLabel(session: Session): string {
  return session.customer_name ?? session.customer_phone ?? session.customer_email ?? t('conversations.unknownCustomer')
}

/** What the conversation was about, in one line; null before the first message. */
export function summaryLine({ summary }: Session, timeZone: string): string | null {
  if (!summary) return null
  const when = summary.starts_at ? formatBookingTime(summary.starts_at, timeZone) : ''
  const question = summary.question ?? ''
  switch (summary.kind) {
    case 'booked':
      return t('conversations.summary.booked', { when })
    case 'changed':
      return t('conversations.summary.changed', { when })
    case 'cancelled':
      return t('conversations.summary.cancelled', { when })
    case 'asked_booking':
      return t('conversations.summary.askedBooking')
    case 'asked':
      return t('conversations.summary.asked', { question })
    case 'message':
      return t('conversations.summary.message', { question })
  }
}
