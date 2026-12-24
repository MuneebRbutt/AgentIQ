// What the admin console says about a business and the shared services (ADR-0015).
import type { AdminBusiness, ServiceStatus } from '../api/admin'
import { t } from '../i18n'
import type { Tone } from './status'

export type Readiness = 'ready' | 'noNumber' | 'noAssistant'

/** Whether customers can reach a business: it needs an assistant, and a number or an
 *  address for each one. */
export function readiness(business: Pick<AdminBusiness, 'profiles' | 'unreachable_profiles'>): Readiness {
  if (business.profiles === 0) return 'noAssistant'
  return business.unreachable_profiles > 0 ? 'noNumber' : 'ready'
}

export function readinessWord(state: Readiness): string {
  return t(`admin.${state}`)
}

export function readinessTone(state: Readiness): Tone {
  return state === 'ready' ? 'good' : 'warn'
}

export type Service = { name: string; on: boolean }

const GROUPS = {
  model: ['llm'],
  phone: ['twilio', 'public_url'],
  speech: ['stt', 'tts'],
  email: ['email'],
  mood: ['sentiment'],
} as const

/** The settings of the server, grouped into the services people know. */
export function servicesOf(statuses: ServiceStatus[]): Service[] {
  const set = new Set(statuses.filter((status) => status.configured).map((status) => status.key))
  return (Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((group) => ({
    name: t(`admin.services.${group}`),
    on: GROUPS[group].every((key) => set.has(key)),
  }))
}

// No 0, O, 1, l or I: somebody reads this password out or types it from paper.
const LETTERS = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'

/** A password nobody can guess, in groups of four that are easy to read out. */
export function suggestPassword(): string {
  const picked: string[] = []
  const bytes = new Uint8Array(1)
  while (picked.length < 12) {
    crypto.getRandomValues(bytes)
    // Skipping the last, incomplete range keeps every letter equally likely.
    if (bytes[0] < 256 - (256 % LETTERS.length)) picked.push(LETTERS[bytes[0] % LETTERS.length])
  }
  return [0, 4, 8].map((start) => picked.slice(start, start + 4).join('')).join('-')
}

export const MIN_PASSWORD = 8
