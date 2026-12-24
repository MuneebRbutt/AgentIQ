import { describe, expect, it } from 'vitest'

import { businessDay, fullRanges, nightsOf, openRanges, shownRanges, sideBySide, sleepsOn, type Range } from './calendar'
import type { Config } from './catalog'

const config = (mode: 'time_slot' | 'overnight') =>
  ({
    timezone: 'Asia/Karachi',
    booking_rules: { mode },
    opening_hours: { friday: [{ opens: '12:00:00', closes: '15:30:00' }, { opens: '19:00:00', closes: '00:30:00' }] },
  }) as unknown as Config
const restaurant = config('time_slot')

describe('the booking calendar', () => {
  it('lets an evening run past midnight', () => {
    expect(openRanges(restaurant, '2026-12-25')).toEqual([[720, 930], [1140, 1470]])
    expect(openRanges(restaurant, '2026-12-26')).toEqual([])
    // 00:15 on Saturday in Lahore belongs to Friday evening; a guest arriving then does not.
    expect(businessDay(restaurant, '2026-12-25T19:15:00Z')).toBe('2026-12-25')
    expect(businessDay(restaurant, '2026-12-25T19:45:00Z')).toBe('2026-12-26')
    expect(businessDay(config('overnight'), '2026-12-25T19:15:00Z')).toBe('2026-12-26')
  })

  it('shows a booking that is now outside the opening hours', () => {
    expect(shownRanges([[540, 780]], [[600, 615]])).toEqual([[540, 780]])
    expect(shownRanges([[540, 780]], [[1090, 1110]])).toEqual([[540, 780], [1080, 1140]])
    expect(shownRanges([[540, 780]], [[770, 800]])).toEqual([[540, 840]])
  })

  it('puts overlapping bookings side by side', () => {
    const at = (item: string, range: Range) => ({ item, range })
    const placed = sideBySide([at('a', [0, 60]), at('b', [30, 90]), at('c', [60, 120]), at('d', [120, 150])])
    expect(placed.map(({ item, lane, lanes }) => [item, lane, lanes])).toEqual([
      ['a', 0, 2],
      ['b', 1, 2],
      ['c', 0, 2],
      ['d', 0, 1],
    ])
  })

  it('is full only when every unit is taken', () => {
    expect(fullRanges([[0, 60], [60, 90]], 1)).toEqual([[0, 60], [60, 90]])
    expect(fullRanges([[0, 60], [30, 90]], 2)).toEqual([[30, 60]])
    expect(fullRanges([[0, 60]], 2)).toEqual([])
  })

  it('does not count the day a guest leaves', () => {
    const stay = { starts_at: '2026-12-24T09:00:00Z', ends_at: '2026-12-26T07:00:00Z' }
    expect(['2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26'].map((day) => sleepsOn(day, stay, 'Asia/Karachi'))).toEqual([false, true, true, false])
    expect(nightsOf(stay, 'Asia/Karachi')).toBe(2)
  })
})
