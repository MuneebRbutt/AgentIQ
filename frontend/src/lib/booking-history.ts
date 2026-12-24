// What happened to a booking, in order: who made or changed it and which messages went out.
import type { BookingEvent, FollowUp } from '../api/operations'
import { t } from '../i18n'
import { resourceName, type Config } from './catalog'
import { formatBookingTime } from './format'
import { labelFor } from './status'

export type Happened = { key: string; title: string; at: string; note: string; planned: boolean }

type Change = { from?: unknown; to?: unknown }

function changed(event: BookingEvent, field: string): string | null {
  const change = event.changes[field] as Change | undefined
  return typeof change?.to === 'string' ? change.to : null
}

function titleOf(event: BookingEvent, config: Config): string {
  // "customer" means the assistant did it for them, on a call or by text.
  const byCustomer = event.actor === 'customer'
  if (event.kind === 'created') return t('bookings.hBooked', { who: byCustomer ? t('bookings.byAssistant') : t('bookings.byYourTeam') })
  if (event.kind === 'cancelled') return t('bookings.hCancelled', { who: byCustomer ? t('bookings.byCustomer') : t('bookings.byYourTeam') })
  const start = changed(event, 'starts_at')
  if (start) return t('bookings.hMoved', { when: formatBookingTime(start, config.timezone) })
  const resource = changed(event, 'resource_id')
  if (resource) return t('bookings.hMovedWith', { whom: resourceName(config, resource) })
  return t('bookings.hChanged')
}

export function historyOf(events: BookingEvent[], messages: FollowUp[], config: Config): Happened[] {
  const when = (value: string) => formatBookingTime(value, config.timezone)
  const items: Happened[] = [
    ...events.map((event, index) => ({ key: `event ${index}`, title: titleOf(event, config), at: event.created_at, note: when(event.created_at), planned: false })),
    ...messages.map((message) => {
      const planned = message.status === 'pending'
      const at = planned ? message.due_at : (message.sent_at ?? message.updated_at)
      return {
        key: message.id,
        title: t('bookings.hMessage', { what: t(`followUps.kind.${message.kind}`), status: labelFor(message.status).toLowerCase() }),
        at,
        note: planned ? t('bookings.hDue', { when: when(at) }) : when(at),
        planned,
      }
    }),
  ]
  // Plans come last, whatever their time.
  return items.sort((a, b) => Number(a.planned) - Number(b.planned) || a.at.localeCompare(b.at))
}
