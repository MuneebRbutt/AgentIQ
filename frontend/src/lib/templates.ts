// Starting a business from an example: keep what is useful to edit (services, hours, rules,
// wording), drop what is only true for the example (its phone number, address, answers).
import type { Schemas } from '../api/client'
import { t, tn } from '../i18n'
import { byNight, type Config } from './catalog'
import { toMinutes, clock, WEEKDAYS } from './days'

export type Kind = Schemas['Domain']

function rename<T>(value: T, from: string, to: string): T {
  if (typeof value === 'string') return value.replaceAll(from, to) as T
  if (Array.isArray(value)) return value.map((item: unknown) => rename(item, from, to)) as T
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, rename(item, from, to)])) as T
  return value
}

/** Answers and numbers of the example must never be told to a real customer as this
 *  business's own, so they are emptied and shown as steps still to do. */
export function fromTemplate(template: Config, name: string, timeZone: string): Config {
  const { assistant, escalation, follow_up, ...rest } = template
  return {
    ...rest,
    name,
    timezone: timeZone,
    description: null,
    contact: {},
    faqs: [],
    policies: [],
    assistant: rename(assistant, template.name, name),
    escalation: escalation && { ...rename(escalation, template.name, name), notify_email: null, notify_phone: null, transfer_phone: null },
    follow_up: rename(follow_up, template.name, name),
  }
}

/** What an example brings, in four short lines. */
export function startsWith(template: Config): { services: string; resources: string; hours: string; reminders: string | null } {
  const rules = template.booking_rules
  const open = WEEKDAYS.filter((day) => template.opening_hours[day]?.length).length
  const hours = [...(template.follow_up?.reminder_hours_before ?? [])].map(String)
  return {
    services: template.services.map((service) => service.name).join(', '),
    resources: template.resources.map((resource) => (resource.quantity > 1 ? `${resource.quantity} × ${resource.name}` : resource.name)).join(', '),
    hours: byNight(template)
      ? t('businesses.nights', { arrive: clock(toMinutes(rules.check_in_time ?? '14:00')), leave: clock(toMinutes(rules.check_out_time ?? '12:00')) })
      : String(open),
    reminders: hours.length ? t('businesses.reminders', { hours: hours.length > 1 ? t('businesses.and', { first: hours.slice(0, -1).join(', '), last: hours[hours.length - 1] }) : hours[0] }) : null,
  }
}

/** The same, as lines to show under each other. */
export function bringsLines(template: Config): string[] {
  const start = startsWith(template)
  return [
    tn('businesses.services', template.services.length, { names: start.services }),
    t('businesses.resources', { names: start.resources }),
    byNight(template) ? start.hours : tn('businesses.hours', Number(start.hours)),
    start.reminders,
  ].filter((line) => line !== null)
}

/** Whether a part of the profile is still word for word the example. */
export function sameAs(config: Config, template: Config, part: 'services' | 'resources' | 'opening_hours'): boolean {
  return inOrder(config[part]) === inOrder(template[part])
}

/** The database gives the days of the week back in its own order, so keys are sorted. */
function inOrder(value: unknown): string {
  return JSON.stringify(value, (_, item: unknown) =>
    item && typeof item === 'object' && !Array.isArray(item) ? Object.fromEntries(Object.entries(item).sort(([a], [b]) => (a < b ? -1 : 1))) : item,
  )
}
