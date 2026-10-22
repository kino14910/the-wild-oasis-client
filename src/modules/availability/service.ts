import { and, eq, ne, sql } from 'drizzle-orm'
import { getDb } from '@/server/db/client'
import type { DbExecutor } from '@/server/db/types'
import { bookings } from '@/server/db/schema'
import { ConflictError } from '@/lib/errors'
import { stayDays } from '@/modules/bookings/dates'
import type { BookingStatus } from '@/modules/bookings/state'

function overlapCondition(cabinId: number, startDate: string, endDate: string) {
  return and(
    eq(bookings.cabinId, cabinId),
    ne(bookings.status, 'cancelled'),
    sql`daterange(${bookings.startDate}, ${bookings.endDate}, '[)') && daterange(${startDate}, ${endDate}, '[)')`,
  )
}

export async function findOverlappingBooking(
  tx: DbExecutor,
  cabinId: number,
  startDate: string,
  endDate: string,
  excludeBookingId?: number,
) {
  const conditions = [overlapCondition(cabinId, startDate, endDate)]
  if (excludeBookingId) {
    conditions.push(sql`${bookings.id} <> ${excludeBookingId}`)
  }
  const rows = await tx
    .select({ id: bookings.id, status: bookings.status })
    .from(bookings)
    .where(and(...conditions))
    .limit(1)
  return rows[0] ?? null
}

export async function isCabinAvailable(
  cabinId: number,
  startDate: string,
  endDate: string,
): Promise<boolean> {
  const db = await getDb()
  const conflict = await findOverlappingBooking(db, cabinId, startDate, endDate)
  return !conflict
}

// Calendar days already occupied by active bookings, used by the date picker.
export async function getBookedDates(
  cabinId: number,
  fromDate: string,
): Promise<string[]> {
  const db = await getDb()
  const rows = await db
    .select({ startDate: bookings.startDate, endDate: bookings.endDate })
    .from(bookings)
    .where(
      and(
        eq(bookings.cabinId, cabinId),
        ne(bookings.status, 'cancelled'),
        sql`${bookings.endDate} >= ${fromDate}`,
      ),
    )

  const days = new Set<string>()
  for (const row of rows) {
    for (const day of stayDays(row.startDate, row.endDate)) {
      if (day >= fromDate) days.add(day)
    }
  }
  return [...days].sort()
}

export function assertNoOverlap(conflict: { id: number } | null) {
  if (conflict) {
    throw new ConflictError('Selected dates are no longer available')
  }
}

export const EXCLUSION_VIOLATION = '23P01'

export function isExclusionViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === EXCLUSION_VIOLATION
  )
}

export type { BookingStatus }