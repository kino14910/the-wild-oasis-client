import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { and, eq } from 'drizzle-orm'
import { execRawSql, getDb } from '@/server/db/client'
import { bookings, cabins, profiles, settings } from '@/server/db/schema'

export const MIGRATIONS_DIR = join(process.cwd(), 'drizzle')

export const GUEST_ID = '11111111-1111-1111-1111-111111111111'
export const OTHER_GUEST_ID = '22222222-2222-2222-2222-222222222222'
export const ADMIN_ID = '33333333-3333-3333-3333-333333333333'

export async function resetDatabase() {
  for (const file of readdirSync(MIGRATIONS_DIR)
    .filter((name) => name.endsWith('.sql'))
    .sort()) {
    await execRawSql(readFileSync(join(MIGRATIONS_DIR, file), 'utf8'))
  }
}

export async function seedFixtures() {
  const db = await getDb()

  // Migration 0000 inserts a default settings row; tests need their own values.
  await db.delete(settings)
  await db.insert(settings).values({
    minBookingLength: 1,
    maxBookingLength: 21,
    maxGuestsPerBooking: 6,
    breakfastPrice: 1500,
  })

  await db
    .insert(cabins)
    .values([
      {
        id: 1,
        name: '001',
        maxCapacity: 2,
        regularPrice: 25000,
        discount: 5000,
        description: 'Cozy cabin for two.',
        image: '/cabins/cabin-001.jpg',
        isActive: true,
      },
      {
        id: 2,
        name: '002',
        maxCapacity: 4,
        regularPrice: 30000,
        discount: 0,
        description: 'Family cabin.',
        image: '/cabins/cabin-002.jpg',
        isActive: true,
      },
    ])
    .onConflictDoNothing()

  await db
    .insert(profiles)
    .values([
      { id: GUEST_ID, fullName: 'Guest One', email: 'guest1@test.local', role: 'guest' },
      { id: OTHER_GUEST_ID, fullName: 'Guest Two', email: 'guest2@test.local', role: 'guest' },
      { id: ADMIN_ID, fullName: 'Admin', email: 'admin@test.local', role: 'admin' },
    ])
    .onConflictDoNothing()
}

export function validBookingInput(overrides: Record<string, unknown> = {}) {
  return {
    cabinId: 1,
    startDate: '2027-06-10',
    endDate: '2027-06-13',
    numGuests: 2,
    hasBreakfast: false,
    idempotencyKey: crypto.randomUUID(),
    ...overrides,
  }
}

export async function countBookings(cabinId: number) {
  const db = await getDb()
  const rows = await db
    .select()
    .from(bookings)
    .where(eq(bookings.cabinId, cabinId))
  return rows.length
}

export async function getBookingOrNull(id: number) {
  const db = await getDb()
  const [row] = await db
    .select()
    .from(bookings)
    .where(and(eq(bookings.id, id)))
    .limit(1)
  return row ?? null
}

export async function countStatusLogs(bookingId: number) {
  const db = await getDb()
  const { bookingStatusLogs } = await import('@/server/db/schema')
  const rows = await db
    .select()
    .from(bookingStatusLogs)
    .where(eq(bookingStatusLogs.bookingId, bookingId))
  return rows.length
}
