import { describe, expect, it } from 'vitest'

import type { Config } from './catalog'
import { fromTemplate, sameAs, startsWith } from './templates'

const clinic = {
  name: 'CareWell Family Clinic',
  domain: 'clinic',
  description: 'Outpatient clinic.',
  timezone: 'Asia/Karachi',
  contact: { phone: '+92 42 3590 4400' },
  opening_hours: { monday: [{ opens: '09:00:00', closes: '13:00:00' }], friday: [{ opens: '09:00:00', closes: '12:00:00' }] },
  services: [{ id: 'visit', name: 'Visit', duration_minutes: 15 }],
  resources: [{ id: 'dr-a', name: 'Dr. A', kind: 'doctor', quantity: 1, capacity: 1 }],
  booking_rules: { mode: 'time_slot', slot_minutes: 5, max_party_size: 1 },
  policies: [{ title: 'Late', text: '15 minutes' }],
  faqs: [{ question: 'Parking?', answer: 'Yes' }],
  escalation: { keywords: ['manager'], notify_phone: '+92 321 7654321', handoff_message: 'CareWell Family Clinic will call you.' },
  follow_up: { reminder_hours_before: [24, 2] },
  assistant: { greeting: 'Thank you for calling CareWell Family Clinic.' },
} as unknown as Config

describe('starting from an example (FR-08-04)', () => {
  const mine = fromTemplate(clinic, 'City Dental', 'Asia/Dubai')

  it('says the new name and nothing that is only true for the example', () => {
    expect(JSON.stringify(mine)).not.toContain('CareWell')
    expect(mine.assistant.greeting).toBe('Thank you for calling City Dental.')
    expect(mine).toMatchObject({ name: 'City Dental', timezone: 'Asia/Dubai', contact: {}, faqs: [], policies: [], description: null })
    // An alert must never go to the example's phone.
    expect(mine.escalation).toMatchObject({ notify_phone: null, transfer_phone: null, keywords: ['manager'] })
  })

  it('knows which parts nobody has changed yet', () => {
    expect(sameAs(mine, clinic, 'services')).toBe(true)
    const { monday, friday } = mine.opening_hours
    expect(sameAs({ ...mine, opening_hours: { friday, monday } }, clinic, 'opening_hours')).toBe(true)
    expect(sameAs({ ...mine, services: [{ id: 'visit', name: 'Check-up' }] }, clinic, 'services')).toBe(false)
  })

  it('sums up an example in short lines', () => {
    expect(startsWith(clinic)).toEqual({ services: 'Visit', resources: 'Dr. A', hours: '2', reminders: 'Reminders 24 and 2 hours before' })
  })
})
