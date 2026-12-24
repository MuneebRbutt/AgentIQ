import type { Escalation } from '../api/profiles'
import { lookup, t } from '../i18n'
import { humanize } from './format'

/** Why the team was called in: "sounded very upset, used a word on your alert list". */
export function reasonLine(reasons: string[]): string {
  return reasons.map((reason) => lookup('reasons', reason) ?? humanize(reason).toLowerCase()).join(', ')
}

export function waitingName(escalation: Pick<Escalation, 'customer_name' | 'customer_phone'>): string {
  return escalation.customer_name ?? escalation.customer_phone ?? t('conversations.unknownCustomer')
}
