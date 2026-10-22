import { ValidationError } from '@/lib/errors'

export type CabinPriceInput = {
  regularPrice: number
  discount: number
  maxCapacity: number
}

export type PriceSettingsInput = {
  breakfastPrice: number
  maxGuestsPerBooking: number
}

export type BookingPriceInput = {
  numNights: number
  numGuests: number
  hasBreakfast: boolean
}

export type BookingPrice = {
  cabinPrice: number
  extrasPrice: number
  totalPrice: number
}

export function nightlyPrice(cabin: CabinPriceInput): number {
  const nightly = cabin.regularPrice - cabin.discount
  if (nightly < 0) {
    throw new ValidationError('Cabin discount cannot exceed the regular price')
  }
  return nightly
}

export function calcBookingPrice(
  cabin: CabinPriceInput,
  settings: PriceSettingsInput,
  input: BookingPriceInput,
): BookingPrice {
  const { numNights, numGuests, hasBreakfast } = input

  if (!Number.isInteger(numNights) || numNights <= 0) {
    throw new ValidationError('Number of nights must be a positive integer')
  }
  if (!Number.isInteger(numGuests) || numGuests <= 0) {
    throw new ValidationError('Number of guests must be a positive integer')
  }
  if (numGuests > cabin.maxCapacity) {
    throw new ValidationError(
      `This cabin accommodates at most ${cabin.maxCapacity} guests`,
    )
  }
  if (numGuests > settings.maxGuestsPerBooking) {
    throw new ValidationError(
      `A booking can include at most ${settings.maxGuestsPerBooking} guests`,
    )
  }

  const cabinPrice = nightlyPrice(cabin) * numNights
  const extrasPrice = hasBreakfast
    ? settings.breakfastPrice * numGuests * numNights
    : 0

  return { cabinPrice, extrasPrice, totalPrice: cabinPrice + extrasPrice }
}
