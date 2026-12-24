// Services, bookable things and questions added on the screen get their lasting id from the
// name they were given, when they are saved. The assistant reads these ids, so
// "general-consultation" serves it better than a random code. Saved ids never change.
import type { Config } from './catalog'

const NEW = 'new-'
const MAX_LENGTH = 50
let count = 0

/** A placeholder id, until the item has a name and is saved. */
export function newId(): string {
  count += 1
  return `${NEW}${count}`
}

export function isNew(id: string): boolean {
  return id.startsWith(NEW)
}

function slug(name: string, separator: '-' | '_', fallback: string, taken: Set<string>): string {
  const words = name.normalize('NFKD').toLowerCase().match(/[a-z0-9]+/g) ?? []
  // Room for a number at the end; names without Latin letters use the fallback.
  const base = words.join(separator).slice(0, MAX_LENGTH - 4).replace(/[-_]+$/, '') || fallback
  let id = base
  for (let next = 2; taken.has(id); next += 1) id = `${base}${separator}${next}`
  taken.add(id)
  return id
}

export function nameNewItems(config: Config): Config {
  const renamed = new Map<string, string>()
  const serviceIds = new Set(config.services.map((service) => service.id))
  const services = config.services.map((service) => {
    if (!isNew(service.id)) return service
    const id = slug(service.name ?? '', '-', 'service', serviceIds)
    renamed.set(service.id, id)
    return { ...service, id }
  })
  const resourceIds = new Set(config.resources.map((resource) => resource.id))
  const resources = config.resources.map((resource) => ({
    ...resource,
    id: isNew(resource.id) ? slug(resource.name ?? '', '-', 'resource', resourceIds) : resource.id,
    service_ids: resource.service_ids?.map((id) => renamed.get(id) ?? id),
  }))
  const keys = new Set(config.booking_rules.custom_fields?.map((field) => field.key))
  const fields = config.booking_rules.custom_fields?.map((field) => (isNew(field.key) ? { ...field, key: slug(field.label ?? '', '_', 'question', keys) } : field))
  return { ...config, services, resources, booking_rules: { ...config.booking_rules, custom_fields: fields } }
}
