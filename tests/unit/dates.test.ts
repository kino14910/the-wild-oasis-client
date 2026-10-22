import { describe, expect, it } from 'vitest'
import {
  assertValidStay,
  nightsBetween,
  parseCalendarDate,
  stayDays,
  toCalendarDate,
  todayInTimezone,
} from '@/modules/bookings/dates'
import { ValidationError } from '@/lib/errors'

describe('nightsBetween', () => {
  it('counts nights, not days (check-out day is free)', () => {
    expect(nightsBetween('2026-03-10', '2026-03-13')).toBe(3)
  })

  it('returns zero for same-day ranges', () => {
    expect(nightsBetween('2026-03-10', '2026-03-10')).toBe(0)
  })

  it('returns negative for inverted ranges', () => {
    expect(nightsBetween('2026-03-13', '2026-03-10')).toBe(-3)
  })
})

describe('parseCalendarDate', () => {
  it('parses valid dates', () => {
    expect(parseCalendarDate('2028-02-29')).toBeInstanceOf(Date)
  })

  it('rejects impossible dates', () => {
    expect(() => parseCalendarDate('2026-02-30')).toThrow(ValidationError)
    expect(() => parseCalendarDate('10/03/2026')).toThrow(ValidationError)
    expect(() => parseCalendarDate('not-a-date')).toThrow(ValidationError)
  })
})

describe('toCalendarDate', () => {
  it('formats local date parts without timezone drift', () => {
    expect(toCalendarDate(new Date(2026, 0, 5))).toBe('2026-01-05')
  })
})

describe('todayInTimezone', () => {
  it('returns a calendar date in the requested timezone', () => {
    const date = todayInTimezone('Europe/Rome')
    expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })
})

describe('stayDays', () => {
  it('expands a stay into calendar days including check-out', () => {
    expect(stayDays('2026-03-10', '2026-03-13')).toEqual([
      '2026-03-10',
      '2026-03-11',
      '2026-03-12',
      '2026-03-13',
    ])
  })
})

describe('assertValidStay', () => {
  const options = { today: '2026-06-01', minNights: 1, maxNights: 21 }

  it('accepts a valid future stay', () => {
    expect(assertValidStay('2026-06-10', '2026-06-13', options)).toBe(3)
  })

  it('rejects check-out before check-in', () => {
    expect(() => assertValidStay('2026-06-13', '2026-06-10', options)).toThrow(
      ValidationError,
    )
  })

  it('rejects stays shorter than the minimum', () => {
    expect(() => assertValidStay('2026-06-10', '2026-06-10', options)).toThrow(
      ValidationError,
    )
  })

  it('rejects stays longer than the maximum', () => {
    expect(() =>
      assertValidStay('2026-06-10', '2026-08-10', options),
    ).toThrow(/at most 21 night/)
  })

  it('rejects check-in in the past', () => {
    expect(() => assertValidStay('2026-05-30', '2026-06-02', options)).toThrow(
      /past/,
    )
  })
})
