import { expect, test } from 'vitest'

import { bestSentence, markedIn } from './marked'

const text = 'Getting here\n\nParking is free behind\nthe building (24 h).\nA lift serves both floors.'

test('marks the part an answer came from, whatever the line breaks', () => {
  expect(markedIn(text, 'Parking is free behind the building (24 h).')).toEqual(['Getting here\n\n', 'Parking is free behind\nthe building (24 h).', '\nA lift serves both floors.'])
  expect(markedIn(text, 'We have a gym.')).toBeNull()
  expect(markedIn(text, '  ')).toBeNull()
})

test('finds the sentence an answer used', () => {
  expect(bestSentence('Parking is free behind the building. A lift serves both floors.', 'Yes, there is a lift to both floors.')).toBe('A lift serves both floors.')
  expect(bestSentence('Parking is free.', 'xyz')).toBe('Parking is free.')
})
