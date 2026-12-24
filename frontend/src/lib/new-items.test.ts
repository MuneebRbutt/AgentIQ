import { expect, test } from 'vitest'

import type { Config } from './catalog'
import { nameNewItems, newId } from './new-items'

test('new items get an id from their name; saved ones keep theirs', () => {
  const service = newId()
  const other = newId()
  const config = {
    services: [
      { id: 'check-up', name: 'Renamed' },
      { id: service, name: 'Check up' },
      { id: other, name: 'دانت' },
    ],
    resources: [{ id: newId(), name: 'Dr. Ayesha Malik', service_ids: ['check-up', service] }],
    booking_rules: { custom_fields: [{ key: 'reason', label: 'Reason' }, { key: newId(), label: 'Patient’s age' }] },
  } as unknown as Config
  const named = nameNewItems(config)
  expect(named.services.map((item) => item.id)).toEqual(['check-up', 'check-up-2', 'service'])
  expect(named.resources[0]).toMatchObject({ id: 'dr-ayesha-malik', service_ids: ['check-up', 'check-up-2'] })
  expect(named.booking_rules.custom_fields?.map((field) => field.key)).toEqual(['reason', 'patient_s_age'])
})
