import { expect, test } from 'vitest'

import { openAt, rangesOf, scaleOf } from './hours'

const hours = {
  monday: [
    { opens: '09:00:00', closes: '13:00:00' },
    { opens: '17:00:00', closes: '21:00:00' },
  ],
  friday: [{ opens: '19:00', closes: '01:00' }],
}

test('says until when, or when it opens again', () => {
  expect(openAt(hours, 'monday', 10 * 60)).toEqual({ open: true, until: 13 * 60, always: false })
  expect(openAt(hours, 'monday', 14 * 60)).toEqual({ open: false, next: { day: 'monday', sameDay: true, at: 17 * 60 } })
  expect(openAt(hours, 'monday', 22 * 60)).toEqual({ open: false, next: { day: 'friday', sameDay: false, at: 19 * 60 } })
  expect(openAt({}, 'monday', 600)).toEqual({ open: false, next: null })
})

test('a night that ends after midnight is still open on the next day', () => {
  expect(rangesOf(hours, 'friday')).toEqual([[1140, 1500]])
  expect(openAt(hours, 'saturday', 30)).toEqual({ open: true, until: 60, always: false })
  expect(openAt(hours, 'friday', 1470)).toEqual({ open: true, until: 60, always: false })
  expect(openAt(hours, 'saturday', 90)).toMatchObject({ open: false, next: { day: 'monday' } })
})

test('a business that never closes', () => {
  expect(openAt({ monday: [{ opens: '00:00', closes: '23:59' }] }, 'monday', 600)).toMatchObject({ open: true, always: true })
})

test('the week is drawn on round hours, and a time being typed is ignored', () => {
  expect(scaleOf(hours)).toEqual([8 * 60, 1500])
  expect(scaleOf({ monday: [{ opens: '09:15', closes: '17:10' }] })).toEqual([8 * 60, 19 * 60])
  expect(scaleOf({ monday: [{ opens: '09:15', closes: '' }] })).toEqual([8 * 60, 22 * 60])
})
