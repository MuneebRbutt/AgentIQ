import { describe, expect, it } from 'vitest'

import { addDays, clock, dayOf, daysBetween, formatDay, minutesOf, toMinutes, weekOf, weekdayName, weekdayOf } from './days'

describe('days on the business clock', () => {
  it('reads a moment in the time zone of the business', () => {
    // 20:30 on Wednesday in London is already Thursday in Lahore.
    expect(dayOf('2026-12-23T20:30:00Z', 'Asia/Karachi')).toBe('2026-12-24')
    expect(minutesOf('2026-12-23T20:30:00Z', 'Asia/Karachi')).toBe(90)
  })

  it('counts days across months and summer time', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-29', 1)).toBe('2026-03-30') // clocks change in Europe
    expect(daysBetween('2026-12-24', '2027-01-02')).toBe(9)
  })

  it('knows weeks from Monday to Sunday', () => {
    expect(weekOf('2026-12-24')).toEqual(['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27'])
    expect(weekdayOf('2026-12-27')).toBe('sunday')
    expect(weekdayName('sunday')).toBe('Sunday')
    expect(formatDay('2026-12-24')).toMatch(/Thursday/)
  })

  it('writes times the way opening hours are stored', () => {
    expect(clock(570)).toBe('09:30')
    expect(toMinutes('09:30:00')).toBe(570)
  })
})
