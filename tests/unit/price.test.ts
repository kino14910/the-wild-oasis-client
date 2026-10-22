import { describe, expect, it } from 'vitest'
import { calcBookingPrice, nightlyPrice } from '@/modules/bookings/price'
import { ValidationError } from '@/lib/errors'

const cabin = { regularPrice: 25000, discount: 5000, maxCapacity: 4 }
const settings = { breakfastPrice: 1500, maxGuestsPerBooking: 10 }

describe('calcBookingPrice', () => {
  it('multiplies the discounted nightly price by nights', () => {
    const price = calcBookingPrice(cabin, settings, {
      numNights: 3,
      numGuests: 2,
      hasBreakfast: false,
    })
    expect(price).toEqual({
      cabinPrice: 60000,
      extrasPrice: 0,
      totalPrice: 60000,
    })
  })

  it('adds breakfast per guest per night', () => {
    const price = calcBookingPrice(cabin, settings, {
      numNights: 3,
      numGuests: 2,
      hasBreakfast: true,
    })
    expect(price.cabinPrice).toBe(60000)
    expect(price.extrasPrice).toBe(9000)
    expect(price.totalPrice).toBe(69000)
  })

  it('works with zero discount', () => {
    const price = calcBookingPrice(
      { regularPrice: 30000, discount: 0, maxCapacity: 2 },
      settings,
      { numNights: 1, numGuests: 1, hasBreakfast: false },
    )
    expect(price.totalPrice).toBe(30000)
  })

  it('rejects more guests than the cabin capacity', () => {
    expect(() =>
      calcBookingPrice(cabin, settings, {
        numNights: 2,
        numGuests: 5,
        hasBreakfast: false,
      }),
    ).toThrow(ValidationError)
  })

  it('rejects more guests than the booking limit', () => {
    expect(() =>
      calcBookingPrice(cabin, { breakfastPrice: 0, maxGuestsPerBooking: 2 }, {
        numNights: 2,
        numGuests: 3,
        hasBreakfast: false,
      }),
    ).toThrow(ValidationError)
  })

  it('rejects non-positive nights and guests', () => {
    expect(() =>
      calcBookingPrice(cabin, settings, {
        numNights: 0,
        numGuests: 1,
        hasBreakfast: false,
      }),
    ).toThrow(ValidationError)
    expect(() =>
      calcBookingPrice(cabin, settings, {
        numNights: 2,
        numGuests: 0,
        hasBreakfast: false,
      }),
    ).toThrow(ValidationError)
  })

  it('never produces floating point amounts', () => {
    const price = calcBookingPrice(
      { regularPrice: 9999, discount: 3333, maxCapacity: 4 },
      { breakfastPrice: 499, maxGuestsPerBooking: 10 },
      { numNights: 7, numGuests: 3, hasBreakfast: true },
    )
    expect(Number.isInteger(price.cabinPrice)).toBe(true)
    expect(Number.isInteger(price.extrasPrice)).toBe(true)
    expect(Number.isInteger(price.totalPrice)).toBe(true)
    expect(price.totalPrice).toBe(price.cabinPrice + price.extrasPrice)
  })
})

describe('nightlyPrice', () => {
  it('subtracts the discount', () => {
    expect(nightlyPrice(cabin)).toBe(20000)
  })

  it('rejects a discount larger than the regular price', () => {
    expect(() =>
      nightlyPrice({ regularPrice: 1000, discount: 2000, maxCapacity: 2 }),
    ).toThrow(ValidationError)
  })
})
