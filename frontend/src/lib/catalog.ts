// The names behind the ids a booking carries, and how this business takes bookings. All of
// it comes from the profile: the screens never ask which kind of business it is.
import type { Schemas } from '../api/client'
import { t } from '../i18n'
import { formatNumber } from './format'

export type Config = Schemas['BusinessProfileConfig-Output']
export type Resource = Schemas['Resource']
export type Service = Schemas['Service-Output']

export function serviceName(config: Config, id: string | null | undefined): string {
  return config.services.find((service) => service.id === id)?.name ?? t('bookings.removedService')
}

export function resourceName(config: Config, id: string | null | undefined): string {
  return config.resources.find((resource) => resource.id === id)?.name ?? t('bookings.removedResource')
}

export function byNight(config: Config): boolean {
  return config.booking_rules.mode === 'overnight'
}

/** What a service can be booked with. An empty list on a resource means every service. */
export function resourcesFor(config: Config, serviceId: string): Resource[] {
  return config.resources.filter((resource) => !resource.service_ids?.length || resource.service_ids.includes(serviceId))
}

export function price(config: Config, amount: number | string | null | undefined): string | null {
  if (amount === null || amount === undefined || amount === '') return null
  return `${config.currency ?? 'PKR'} ${formatNumber(Number(amount))}`
}

const LANES = ['bg-lane-1', 'bg-lane-2', 'bg-lane-3', 'bg-lane-4', 'bg-lane-5']

/** The colour of a doctor, table or room. It stays the same wherever it is shown; the name
 *  is always beside it, so the colour is only a helper. */
export function laneColor(config: Config, resourceId: string): string {
  const index = config.resources.findIndex((resource) => resource.id === resourceId)
  return index < 0 ? LANES[4] : LANES[index % LANES.length]
}

/** How far apart to offer start times: as long as the visit, but a dinner of 90 minutes can
 *  still start on the half hour. The API rounds it to the business's own steps. */
export function stepOf(config: Config, serviceId: string): number {
  return Math.min(30, lengthOf(config, serviceId))
}

/** How long a visit is, in minutes. */
export function lengthOf(config: Config, serviceId: string): number {
  return config.services.find((service) => service.id === serviceId)?.duration_minutes ?? config.booking_rules.default_duration_minutes ?? 30
}
