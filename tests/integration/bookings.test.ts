import { beforeAll, describe, expect, it } from 'vitest'
import {
  ADMIN_ID,
  GUEST_ID,
  OTHER_GUEST_ID,
  countBookings,
  countStatusLogs,
  getBookingOrNull,
  resetDatabase,
  seedFixtures,
  validBookingInput,
} from './helpers'
import {
  cancelBooking,
  createBooking,
  listUserBookings,
  transitionBooking,
  updateBooking,
} from '@/modules/bookings/service'
import { ConflictError, ForbiddenError, ValidationError } from '@/lib/errors'

beforeAll(async () => {
  await resetDatabase()
  await seedFixtures()
})

describe('createBooking', () => {
  it('computes the price on the server from trusted cabin data', async () => {
    const booking = await createBooking(validBookingInput(), {
      profileId: GUEST_ID,
    })

    expect(booking.status).toBe('pending')
    expect(booking.numNights).toBe(3)
    // (25000 - 5000) * 3 nights
    expect(booking.cabinPrice).toBe(60000)
    expect(booking.extrasPrice).toBe(0)
    expect(booking.totalPrice).toBe(60000)
    expect(booking.profileId).toBe(GUEST_ID)
    expect(await countStatusLogs(booking.id)).toBe(1)
  })

  it('adds breakfast to the server-computed price', async () => {
    const booking = await createBooking(
      validBookingInput({
        startDate: '2027-07-10',
        endDate: '2027-07-12',
        numGuests: 2,
        hasBreakfast: true,
      }),
      { profileId: GUEST_ID },
    )

    expect(booking.cabinPrice).toBe(40000)
    expect(booking.extrasPrice).toBe(6000)
    expect(booking.totalPrice).toBe(46000)
  })

  it('is idempotent for a repeated idempotency key', async () => {
    const key = crypto.randomUUID()
    const first = await createBooking(
      validBookingInput({ startDate: '2027-08-01', endDate: '2027-08-04', idempotencyKey: key }),
      { profileId: GUEST_ID },
    )
    const second = await createBooking(
      validBookingInput({ startDate: '2027-08-01', endDate: '2027-08-04', idempotencyKey: key }),
      { profileId: GUEST_ID },
    )

    expect(second.id).toBe(first.id)
    expect(await countBookings(1)).toBe(3)
    expect(await countStatusLogs(first.id)).toBe(1)
  })

  it('rejects overlapping stays and leaves no partial data', async () => {
    const before = await countBookings(1)
    await expect(
      createBooking(
        validBookingInput({ startDate: '2027-06-11', endDate: '2027-06-14' }),
        { profileId: OTHER_GUEST_ID },
      ),
    ).rejects.toThrow(ConflictError)

    expect(await countBookings(1)).toBe(before)
  })

  it('allows back-to-back stays (check-out day is free)', async () => {
    const booking = await createBooking(
      validBookingInput({ startDate: '2027-06-13', endDate: '2027-06-15' }),
      { profileId: OTHER_GUEST_ID },
    )
    expect(booking.status).toBe('pending')
  })

  it('rejects stays longer than the maximum length', async () => {
    await expect(
      createBooking(
        validBookingInput({ startDate: '2027-09-01', endDate: '2027-10-30' }),
        { profileId: GUEST_ID },
      ),
    ).rejects.toThrow(ValidationError)
  })

  it('rejects more guests than the cabin capacity', async () => {
    await expect(
      createBooking(
        validBookingInput({
          startDate: '2027-11-01',
          endDate: '2027-11-03',
          numGuests: 5,
        }),
        { profileId: GUEST_ID },
      ),
    ).rejects.toThrow(ValidationError)
  })

  it('rejects check-in in the past', async () => {
    await expect(
      createBooking(
        validBookingInput({ startDate: '2020-01-01', endDate: '2020-01-05' }),
        { profileId: GUEST_ID },
      ),
    ).rejects.toThrow(ValidationError)
  })
})

describe('cancelBooking', () => {
  it('cancels a pending booking and logs the transition', async () => {
    const booking = await createBooking(
      validBookingInput({ startDate: '2027-12-01', endDate: '2027-12-03' }),
      { profileId: GUEST_ID },
    )

    const cancelled = await cancelBooking(booking.id, {
      profileId: GUEST_ID,
      isAdmin: false,
    })
    expect(cancelled.status).toBe('cancelled')
    expect(await countStatusLogs(booking.id)).toBe(2)
  })

  it('is safe to call twice', async () => {
    const booking = await createBooking(
      validBookingInput({ startDate: '2028-01-01', endDate: '2028-01-03' }),
      { profileId: GUEST_ID },
    )
    await cancelBooking(booking.id, { profileId: GUEST_ID, isAdmin: false })
    const again = await cancelBooking(booking.id, {
      profileId: GUEST_ID,
      isAdmin: false,
    })
    expect(again.status).toBe('cancelled')
    expect(await countStatusLogs(booking.id)).toBe(2)
  })

  it('releases the dates for other guests', async () => {
    const booking = await createBooking(
      validBookingInput({ startDate: '2028-02-01', endDate: '2028-02-04' }),
      { profileId: GUEST_ID },
    )
    await cancelBooking(booking.id, { profileId: GUEST_ID, isAdmin: false })

    const rebooked = await createBooking(
      validBookingInput({ startDate: '2028-02-02', endDate: '2028-02-04' }),
      { profileId: OTHER_GUEST_ID },
    )
    expect(rebooked.status).toBe('pending')
  })

  it('cannot cancel another guest reservation', async () => {
    const booking = await createBooking(
      validBookingInput({ startDate: '2028-03-01', endDate: '2028-03-03' }),
      { profileId: GUEST_ID },
    )
    await expect(
      cancelBooking(booking.id, { profileId: OTHER_GUEST_ID, isAdmin: false }),
    ).rejects.toThrow(ForbiddenError)
  })
})

describe('transitionBooking', () => {
  it('walks the full admin lifecycle', async () => {
    const booking = await createBooking(
      validBookingInput({ startDate: '2028-04-01', endDate: '2028-04-03' }),
      { profileId: GUEST_ID },
    )

    const confirmed = await transitionBooking(
      booking.id,
      { action: 'confirm' },
      { profileId: ADMIN_ID, isAdmin: true },
    )
    expect(confirmed.status).toBe('confirmed')

    const checkedIn = await transitionBooking(
      booking.id,
      { action: 'check_in' },
      { profileId: ADMIN_ID, isAdmin: true },
    )
    expect(checkedIn.status).toBe('checked_in')

    const checkedOut = await transitionBooking(
      booking.id,
      { action: 'check_out' },
      { profileId: ADMIN_ID, isAdmin: true },
    )
    expect(checkedOut.status).toBe('checked_out')
    expect(await countStatusLogs(booking.id)).toBe(4)
  })

  it('blocks guests from admin actions', async () => {
    const booking = await createBooking(
      validBookingInput({ startDate: '2028-05-01', endDate: '2028-05-03' }),
      { profileId: GUEST_ID },
    )
    await expect(
      transitionBooking(
        booking.id,
        { action: 'confirm' },
        { profileId: GUEST_ID, isAdmin: false },
      ),
    ).rejects.toThrow(ForbiddenError)
  })

  it('blocks illegal transitions', async () => {
    const booking = await createBooking(
      validBookingInput({ startDate: '2028-06-01', endDate: '2028-06-03' }),
      { profileId: GUEST_ID },
    )
    await expect(
      transitionBooking(
        booking.id,
        { action: 'check_in' },
        { profileId: ADMIN_ID, isAdmin: true },
      ),
    ).rejects.toThrow(ConflictError)
  })
})

describe('updateBooking', () => {
  it('recalculates the price when breakfast is added', async () => {
    const booking = await createBooking(
      validBookingInput({ startDate: '2028-07-01', endDate: '2028-07-04' }),
      { profileId: GUEST_ID },
    )

    const updated = await updateBooking(
      booking.id,
      { hasBreakfast: true },
      { profileId: GUEST_ID, isAdmin: false },
    )
    expect(updated.extrasPrice).toBe(9000)
    expect(updated.totalPrice).toBe(69000)
  })

  it('refuses edits after check-in', async () => {
    const booking = await createBooking(
      validBookingInput({ startDate: '2028-08-01', endDate: '2028-08-03' }),
      { profileId: GUEST_ID },
    )
    await transitionBooking(
      booking.id,
      { action: 'confirm' },
      { profileId: ADMIN_ID, isAdmin: true },
    )
    await transitionBooking(
      booking.id,
      { action: 'check_in' },
      { profileId: ADMIN_ID, isAdmin: true },
    )

    await expect(
      updateBooking(
        booking.id,
        { numGuests: 1 },
        { profileId: GUEST_ID, isAdmin: false },
      ),
    ).rejects.toThrow(ConflictError)
  })
})

describe('data isolation', () => {
  it('only lists the current guest reservations', async () => {
    const own = await listUserBookings(OTHER_GUEST_ID)
    expect(own.length).toBeGreaterThan(0)
    expect(own.every((booking) => booking.profileId === OTHER_GUEST_ID)).toBe(true)
  })

  it('hides other guests bookings from reads', async () => {
    const booking = await createBooking(
      validBookingInput({ startDate: '2028-09-01', endDate: '2028-09-03' }),
      { profileId: GUEST_ID },
    )
    await expect(
      updateBooking(
        booking.id,
        { observations: 'hijacked' },
        { profileId: OTHER_GUEST_ID, isAdmin: false },
      ),
    ).rejects.toThrow(ForbiddenError)

    const after = await getBookingOrNull(booking.id)
    expect(after?.observations).toBeNull()
  })
})

describe('concurrent booking creation', () => {
  it('rejects the second of two overlapping requests', async () => {
    const input = {
      startDate: '2028-10-01',
      endDate: '2028-10-05',
      cabinId: 2,
      numGuests: 2,
      hasBreakfast: false,
    }

    const results = await Promise.allSettled([
      createBooking(validBookingInput({ ...input, idempotencyKey: crypto.randomUUID() }), {
        profileId: GUEST_ID,
      }),
      createBooking(validBookingInput({ ...input, idempotencyKey: crypto.randomUUID() }), {
        profileId: OTHER_GUEST_ID,
      }),
    ])

    const fulfilled = results.filter((result) => result.status === 'fulfilled')
    const rejected = results.filter((result) => result.status === 'rejected')
    expect(fulfilled).toHaveLength(1)
    expect(rejected).toHaveLength(1)
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(ConflictError)
    expect(await countBookings(2)).toBe(1)
  })
})
