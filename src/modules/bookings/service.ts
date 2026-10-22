import { and, asc, desc, eq, sql } from 'drizzle-orm'
import { getDb } from '@/server/db/client'
import type { DbTx } from '@/server/db/types'
import {
  bookingStatusLogs,
  bookings,
  cabins,
  profiles,
  settings,
} from '@/server/db/schema'
import { ConflictError, ForbiddenError, NotFoundError } from '@/lib/errors'
import { assertActionAllowed, targetStatusOf } from './state'
import type { BookingAction, BookingStatus } from './state'
import { assertValidStay, todayInTimezone } from './dates'
import { calcBookingPrice } from './price'
import {
  assertNoOverlap,
  findOverlappingBooking,
  isExclusionViolation,
} from '@/modules/availability/service'
import type {
  BookingActionInput,
  CreateBookingInput,
  UpdateBookingInput,
} from '@/modules/shared/schemas'

export type Booking = typeof bookings.$inferSelect

export type BookingWithCabin = Booking & {
  cabin: typeof cabins.$inferSelect | null
  profile: {
    fullName: string
    email: string
    nationality: string | null
    countryFlag: string | null
  } | null
}

export type UserBooking = Booking & {
  cabinName: string | null
  cabinImage: string | null
}

export type AdminBooking = Booking & {
  cabinName: string | null
  guestName: string | null
  guestEmail: string | null
}

const RESORT_TIME_ZONE = 'Europe/Rome'

const DEFAULT_SETTINGS = {
  minBookingLength: 1,
  maxBookingLength: 21,
  maxGuestsPerBooking: 10,
  breakfastPrice: 0,
}

async function loadSettings(tx: DbTx) {
  const [row] = await tx.select().from(settings).limit(1)
  if (row) return row
  const [created] = await tx
    .insert(settings)
    .values(DEFAULT_SETTINGS)
    .returning()
  if (!created) throw new Error('Settings could not be initialized')
  return created
}

async function writeStatusLog(
  tx: DbTx,
  values: {
    bookingId: number
    fromStatus: BookingStatus | null
    toStatus: BookingStatus
    changedBy: string | null
    reason: string | null
  },
) {
  await tx.insert(bookingStatusLogs).values({
    bookingId: values.bookingId,
    fromStatus: values.fromStatus,
    toStatus: values.toStatus,
    changedBy: values.changedBy,
    reason: values.reason,
  })
}

export async function getSettings() {
  const db = await getDb()
  return loadSettings(db as unknown as DbTx)
}

export async function getBookingById(id: number): Promise<BookingWithCabin> {
  const db = await getDb()
  const [booking] = await db
    .select()
    .from(bookings)
    .where(eq(bookings.id, id))
    .limit(1)
  if (!booking) throw new NotFoundError('Booking not found')

  const [cabin] = await db
    .select()
    .from(cabins)
    .where(eq(cabins.id, booking.cabinId))
    .limit(1)

  const [profile] = booking.profileId
    ? await db
        .select({
          fullName: profiles.fullName,
          email: profiles.email,
          nationality: profiles.nationality,
          countryFlag: profiles.countryFlag,
        })
        .from(profiles)
        .where(eq(profiles.id, booking.profileId))
        .limit(1)
    : []

  return { ...booking, cabin: cabin ?? null, profile: profile ?? null }
}

export async function listUserBookings(
  profileId: string,
): Promise<UserBooking[]> {
  const db = await getDb()
  const rows = await db
    .select({
      booking: bookings,
      cabinName: cabins.name,
      cabinImage: cabins.image,
    })
    .from(bookings)
    .leftJoin(cabins, eq(bookings.cabinId, cabins.id))
    .where(eq(bookings.profileId, profileId))
    .orderBy(asc(bookings.startDate))

  return rows.map(({ booking, cabinName, cabinImage }) => ({
    ...booking,
    cabinName,
    cabinImage,
  }))
}

export async function listBookingsForAdmin(options: {
  status?: BookingStatus | 'all'
  sortBy?: 'startDate' | 'created_at' | 'totalPrice'
  direction?: 'asc' | 'desc'
  page?: number
  pageSize?: number
}): Promise<{ data: AdminBooking[]; count: number; page: number; pageSize: number }> {
  const db = await getDb()
  const {
    status = 'all',
    sortBy = 'startDate',
    direction = 'desc',
    page = 1,
    pageSize = 10,
  } = options

  const conditions =
    status === 'all' ? undefined : eq(bookings.status, status)

  const sortColumn =
    sortBy === 'created_at'
      ? bookings.createdAt
      : sortBy === 'totalPrice'
        ? bookings.totalPrice
        : bookings.startDate

  const rows = await db
    .select({
      booking: bookings,
      cabinName: cabins.name,
      guestName: profiles.fullName,
      guestEmail: profiles.email,
    })
    .from(bookings)
    .leftJoin(cabins, eq(bookings.cabinId, cabins.id))
    .leftJoin(profiles, eq(bookings.profileId, profiles.id))
    .where(conditions)
    .orderBy(direction === 'asc' ? asc(sortColumn) : desc(sortColumn))
    .limit(pageSize)
    .offset((page - 1) * pageSize)

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(bookings)
    .where(conditions)

  return {
    data: rows.map(({ booking, cabinName, guestName, guestEmail }) => ({
      ...booking,
      cabinName,
      guestName,
      guestEmail,
    })),
    count: countRow?.count ?? 0,
    page,
    pageSize,
  }
}

export async function createBooking(
  input: CreateBookingInput,
  actor: { profileId: string },
): Promise<Booking> {
  const db = await getDb()

  try {
    return await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(bookings)
        .where(eq(bookings.idempotencyKey, input.idempotencyKey))
        .limit(1)
      if (existing) return existing

      const [cabin] = await tx
        .select()
        .from(cabins)
        .where(and(eq(cabins.id, input.cabinId), eq(cabins.isActive, true)))
        .for('update')
        .limit(1)
      if (!cabin) throw new NotFoundError('Cabin not found')

      const currentSettings = await loadSettings(tx)
      const numNights = assertValidStay(input.startDate, input.endDate, {
        today: todayInTimezone(RESORT_TIME_ZONE),
        minNights: currentSettings.minBookingLength,
        maxNights: currentSettings.maxBookingLength,
      })

      const price = calcBookingPrice(cabin, currentSettings, {
        numNights,
        numGuests: input.numGuests,
        hasBreakfast: input.hasBreakfast,
      })

      const conflict = await findOverlappingBooking(
        tx,
        input.cabinId,
        input.startDate,
        input.endDate,
      )
      assertNoOverlap(conflict)

      const [booking] = await tx
        .insert(bookings)
        .values({
          startDate: input.startDate,
          endDate: input.endDate,
          numNights,
          numGuests: input.numGuests,
          cabinId: input.cabinId,
          profileId: actor.profileId,
          cabinPrice: price.cabinPrice,
          extrasPrice: price.extrasPrice,
          totalPrice: price.totalPrice,
          status: 'pending',
          hasBreakfast: input.hasBreakfast,
          observations: input.observations ?? null,
          idempotencyKey: input.idempotencyKey,
        })
        .returning()

      if (!booking) throw new Error('Booking could not be created')

      await writeStatusLog(tx, {
        bookingId: booking.id,
        fromStatus: null,
        toStatus: 'pending',
        changedBy: actor.profileId,
        reason: 'Booking created',
      })

      return booking
    })
  } catch (error) {
    if (isExclusionViolation(error)) {
      throw new ConflictError('Selected dates are no longer available')
    }
    throw error
  }
}

export async function updateBooking(
  bookingId: number,
  input: UpdateBookingInput,
  actor: { profileId: string; isAdmin: boolean },
): Promise<Booking> {
  const db = await getDb()
  return db.transaction(async (tx) => {
    const [booking] = await tx
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookingId))
      .for('update')
      .limit(1)
    if (!booking) throw new NotFoundError('Booking not found')

    if (!actor.isAdmin && booking.profileId !== actor.profileId) {
      throw new ForbiddenError('You cannot access this reservation')
    }
    if (booking.status !== 'pending' && booking.status !== 'confirmed') {
      throw new ConflictError('This reservation can no longer be edited')
    }

    const [cabin] = await tx
      .select()
      .from(cabins)
      .where(eq(cabins.id, booking.cabinId))
      .limit(1)
    if (!cabin) throw new NotFoundError('Cabin not found')

    const currentSettings = await loadSettings(tx)
    const numGuests = input.numGuests ?? booking.numGuests
    const hasBreakfast = input.hasBreakfast ?? booking.hasBreakfast

    const price = calcBookingPrice(cabin, currentSettings, {
      numNights: booking.numNights,
      numGuests,
      hasBreakfast,
    })

    const [updated] = await tx
      .update(bookings)
      .set({
        numGuests,
        hasBreakfast,
        observations:
          input.observations !== undefined
            ? (input.observations || null)
            : booking.observations,
        cabinPrice: price.cabinPrice,
        extrasPrice: price.extrasPrice,
        totalPrice: price.totalPrice,
      })
      .where(eq(bookings.id, bookingId))
      .returning()

    if (!updated) throw new NotFoundError('Booking not found')
    return updated
  })
}

export async function cancelBooking(
  bookingId: number,
  actor: { profileId: string; isAdmin: boolean },
): Promise<Booking> {
  return transitionBooking(bookingId, { action: 'cancel' }, actor)
}

export async function transitionBooking(
  bookingId: number,
  input: BookingActionInput,
  actor: { profileId: string; isAdmin: boolean },
): Promise<Booking> {
  const db = await getDb()
  return db.transaction(async (tx) => {
    const [booking] = await tx
      .select()
      .from(bookings)
      .where(eq(bookings.id, bookingId))
      .for('update')
      .limit(1)
    if (!booking) throw new NotFoundError('Booking not found')

    if (!actor.isAdmin && booking.profileId !== actor.profileId) {
      throw new ForbiddenError('You cannot access this reservation')
    }

    const action: BookingAction = input.action
    const target = targetStatusOf(action)

    if (booking.status === target) return booking

    if (!actor.isAdmin && action !== 'cancel') {
      throw new ForbiddenError('Only admins can perform this action')
    }

    assertActionAllowed(booking.status, action)

    const [updated] = await tx
      .update(bookings)
      .set({ status: target })
      .where(eq(bookings.id, bookingId))
      .returning()

    if (!updated) throw new NotFoundError('Booking not found')

    await writeStatusLog(tx, {
      bookingId,
      fromStatus: booking.status,
      toStatus: target,
      changedBy: actor.profileId,
      reason: input.reason ?? null,
    })

    return updated
  })
}
