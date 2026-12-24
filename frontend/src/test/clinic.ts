// A small clinic on a quiet Thursday, typed with the API's own shapes: when the API changes,
// these stop compiling before a test can pass on something that is no longer true.
import { vi } from 'vitest'

import type { Schemas } from '../api/client'
import type { Config } from '../lib/catalog'
import config from './clinic.json'
import { fakeApi, reply } from './fakeApi'
import { OPERATOR } from './renderApp'

/** Thursday 24 December 2026, 12:00 in Lahore. */
export const NOON = '2026-12-24T07:00:00Z'
const EARLIER = '2026-12-24T06:40:00Z'

/** Only the date stands still. Timers run, or nothing on a page would ever finish. */
export function stopTheClock(at: string = NOON): void {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(at) })
}

export const CONFIG = config as Config
export const CLINIC: Schemas['ProfileOut'] = { id: 'p1', name: CONFIG.name, domain: 'clinic', version: 3, created_at: EARLIER, updated_at: EARLIER, config: CONFIG }
export const HOME = '/app/profiles/p1'

export function aSession(changes: Partial<Schemas['SessionOut']> = {}): Schemas['SessionOut'] {
  return {
    id: 's1',
    profile_id: 'p1',
    channel: 'voice',
    customer_phone: '+92 300 1112233',
    customer_email: null,
    customer_name: 'Ali Khan',
    summary: { kind: 'asked', question: 'How much is a consultation?', service_id: null, starts_at: null, booking_id: null },
    status: 'closed',
    turn_count: 2,
    needs_review: false,
    escalation_status: null,
    created_at: EARLIER,
    updated_at: '2026-12-24T06:44:00Z',
    ...changes,
  }
}

export function anEscalation(changes: Partial<Schemas['EscalationOut']> = {}): Schemas['EscalationOut'] {
  return {
    id: 'e1',
    profile_id: 'p1',
    session_id: 's1',
    turn_seq: 3,
    reasons: ['negative_sentiment'],
    customer_message: 'Nobody called me back. This is terrible.',
    customer_name: 'Ali Khan',
    customer_phone: '+92 300 1112233',
    channel: 'voice',
    sentiment_label: 'negative',
    sentiment_confidence: 0.91,
    status: 'open',
    notification: 'sent',
    notified_at: '2026-12-24T06:44:00Z',
    note: null,
    handled_by: null,
    created_at: '2026-12-24T06:44:00Z',
    updated_at: '2026-12-24T06:44:00Z',
    ...changes,
  }
}

const read = (turn_seq: number, label: 'positive' | 'neutral' | 'negative', confidence: number) => ({
  turn_seq,
  label,
  confidence,
  scores: { [label]: confidence },
  model: 'lexicon',
  low_confidence: false,
  complaint: label === 'negative',
  reasons: [],
})

/** Two messages: a question that was answered, then a complaint that called the team in. */
export function aConversation(changes: Partial<Schemas['SessionDetail']> = {}): Schemas['SessionDetail'] {
  const answered = {
    outcome: 'answered',
    understanding: { subtasks: [{ id: 'k1', agent: 'knowledge' }], confidence: 0.95 },
    results: [{ agent: 'knowledge', status: 'completed', message: 'It is PKR 2,000.', missing: [], alternatives: [], data: { mode: 'generated', sources: [] } }],
    timings: { understand: 420, 'agent.sentiment': 60, 'agent.knowledge.k1': 510, reply: 4, total: 940 },
  }
  const handedOver = { outcome: 'handoff', results: [], escalation: ['negative_sentiment'], timings: { understand: 400, 'agent.sentiment': 55, total: 405 } }
  return {
    ...aSession({ status: 'handed_off', turn_count: 4, escalation_status: 'open' }),
    turns: [
      { seq: 1, role: 'customer', text: 'How much is a consultation?', data: {}, created_at: EARLIER },
      { seq: 2, role: 'assistant', text: 'A general consultation is PKR 2,000.', data: answered, created_at: EARLIER },
      { seq: 3, role: 'customer', text: 'Nobody called me back. This is terrible.', data: {}, created_at: '2026-12-24T06:44:00Z' },
      { seq: 4, role: 'assistant', text: 'I’ve passed this to our reception team.', data: handedOver, created_at: '2026-12-24T06:44:00Z' },
    ],
    sentiment: [read(1, 'neutral', 0.88), read(3, 'negative', 0.91)],
    escalations: [anEscalation()],
    ...changes,
  }
}

export function aBooking(changes: Partial<Schemas['BookingOut']> = {}): Schemas['BookingOut'] {
  return {
    id: 'b1',
    reference: 'K7M2Q9',
    profile_id: 'p1',
    service_id: 'general-consultation',
    resource_id: 'dr-ayesha',
    party_size: 1,
    starts_at: '2026-12-24T12:30:00Z', // 17:30 in Lahore
    ends_at: '2026-12-24T12:45:00Z',
    status: 'confirmed',
    details: { patient_age: '34', reason_for_visit: 'Headache' },
    notes: null,
    source: 'agent',
    created_at: EARLIER,
    updated_at: EARLIER,
    cancelled_at: null,
    customer: { id: 'c1', name: 'Ali Khan', phone: '+92 300 1112233', email: null },
    ...changes,
  }
}

export function aFollowUp(changes: Partial<Schemas['FollowUpOut']> = {}): Schemas['FollowUpOut'] {
  return {
    id: 'f1',
    profile_id: 'p1',
    kind: 'reminder',
    booking_id: 'b1',
    session_id: null,
    escalation_id: null,
    channel: 'sms',
    recipient: '+92 300 1112233',
    customer_name: 'Ali Khan',
    subject: 'reminder',
    body: 'Reminder from CareWell Family Clinic: General consultation, Thu 24 Dec at 17:30.',
    due_at: '2026-12-24T10:30:00Z',
    status: 'pending',
    attempts: 0,
    last_error: null,
    sent_at: null,
    created_at: EARLIER,
    updated_at: EARLIER,
    ...changes,
  }
}

const ANALYTICS: Schemas['Analytics'] = {
  period_days: 7,
  since: '2026-12-17T07:00:00Z',
  conversations: { total: 28, handed_off: 3, open: 2, closed: 23, needs_review: 1 },
  customer_messages: 52,
  outcomes: { handoff: 3, answered: 49 },
  agents: [
    { agent: 'booking', status: 'completed', count: 12 },
    { agent: 'booking', status: 'needs_info', count: 2 },
    { agent: 'knowledge', status: 'completed', count: 13 },
  ],
  latency: { replies: 52, average_ms: 1009, p50_ms: 956, p95_ms: 1509 },
  sentiment: { positive: 9, neutral: 38, negative: 5 },
  escalations: { total: 3, open: 1 },
  bookings: { total: 15, cancelled: 2, confirmed: 13 },
  follow_ups: { total: 6, sent: 6 },
}

type Routes = Parameters<typeof fakeApi>[0]
const P = '/api/v1/profiles/:profile'

/** The owner's API with this clinic in it. `routes` replace or add answers. */
export function clinicApi(routes: Routes = {}) {
  const only = (answer: unknown) => (_: unknown, { profile }: Record<string, string>) => (profile === 'p1' ? answer : reply(404, { title: 'Not Found', status: 404, detail: 'Profile not found' }))
  return fakeApi({
    'GET /api/v1/auth/me': () => OPERATOR,
    'GET /api/v1/profiles': () => [{ id: 'p1', name: CLINIC.name, domain: 'clinic', version: 3, updated_at: EARLIER }],
    [`GET ${P}`]: only(CLINIC),
    [`GET ${P}/channels`]: () => ({ phone_numbers: [{ id: 'n1', number: '+924235904400', created_at: EARLIER }], email_addresses: [], calls_enabled: true, email_enabled: false }),
    [`GET ${P}/escalations`]: () => [],
    [`GET ${P}/calls/live`]: () => [],
    [`GET ${P}/sessions`]: () => [aSession()],
    [`GET ${P}/bookings`]: () => [],
    [`GET ${P}/follow-ups`]: () => [],
    [`GET ${P}/analytics`]: () => ANALYTICS,
    'POST /api/v1/profiles/validate': () => ({ valid: true, errors: [] }),
    ...routes,
  })
}
