import { describe, expect, it } from 'vitest'
import {
  bookingActionSchema,
  createBookingSchema,
  listBookingsQuerySchema,
  updateBookingSchema,
  updateProfileSchema,
  updateSettingsSchema,
} from '@/modules/shared/schemas'

const validBooking = {
  cabinId: 1,
  startDate: '2027-06-10',
  endDate: '2027-06-13',
  numGuests: 2,
  hasBreakfast: false,
  idempotencyKey: '3f8b2d1e-6c4a-4f2b-9d3e-7a1b5c8d9e0f',
}

describe('createBookingSchema', () => {
  it('accepts a valid payload', () => {
    const result = createBookingSchema.safeParse(validBooking)
    expect(result.success).toBe(true)
  })

  it('requires a uuid idempotency key', () => {
    const result = createBookingSchema.safeParse({
      ...validBooking,
      idempotencyKey: 'not-a-uuid',
    })
    expect(result.success).toBe(false)
  })

  it('rejects malformed dates', () => {
    const result = createBookingSchema.safeParse({
      ...validBooking,
      startDate: '10/06/2027',
    })
    expect(result.success).toBe(false)
  })

  it('rejects non-positive guests and unknown cabins', () => {
    expect(
      createBookingSchema.safeParse({ ...validBooking, numGuests: 0 }).success,
    ).toBe(false)
    expect(
      createBookingSchema.safeParse({ ...validBooking, cabinId: -1 }).success,
    ).toBe(false)
  })

  it('caps observations length', () => {
    expect(
      createBookingSchema.safeParse({
        ...validBooking,
        observations: 'x'.repeat(1001),
      }).success,
    ).toBe(false)
  })
})

describe('updateBookingSchema', () => {
  it('accepts partial updates', () => {
    expect(updateBookingSchema.safeParse({ numGuests: 3 }).success).toBe(true)
    expect(updateBookingSchema.safeParse({}).success).toBe(true)
  })
})

describe('bookingActionSchema', () => {
  it('accepts known actions only', () => {
    expect(bookingActionSchema.safeParse({ action: 'check_in' }).success).toBe(true)
    expect(bookingActionSchema.safeParse({ action: 'teleport' }).success).toBe(false)
  })
})

describe('updateProfileSchema', () => {
  it('validates the national id format', () => {
    expect(
      updateProfileSchema.safeParse({
        fullName: 'Ada Lovelace',
        nationalId: 'ABC123456',
      }).success,
    ).toBe(true)
    expect(
      updateProfileSchema.safeParse({
        fullName: 'Ada Lovelace',
        nationalId: 'short',
      }).success,
    ).toBe(false)
  })
})

describe('updateSettingsSchema', () => {
  it('rejects negative prices', () => {
    expect(
      updateSettingsSchema.safeParse({
        minBookingLength: 1,
        maxBookingLength: 21,
        maxGuestsPerBooking: 10,
        breakfastPrice: -1,
      }).success,
    ).toBe(false)
  })
})

describe('listBookingsQuerySchema', () => {
  it('applies defaults and caps page size', () => {
    const parsed = listBookingsQuerySchema.parse({})
    expect(parsed.status).toBe('all')
    expect(parsed.page).toBe(1)
    expect(parsed.pageSize).toBe(10)
    expect(listBookingsQuerySchema.safeParse({ pageSize: 500 }).success).toBe(false)
  })
})
