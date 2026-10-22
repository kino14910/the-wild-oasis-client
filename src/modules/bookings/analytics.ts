import { and, desc, eq, gte, ne, sql } from 'drizzle-orm'
import { getDb } from '@/server/db/client'
import { bookings, cabins, profiles } from '@/server/db/schema'

export type AnalyticsRange = 7 | 30 | 90

export async function getAnalytics(rangeDays: AnalyticsRange = 30) {
  const db = await getDb()

  const [salesRow] = await db
    .select({
      total: sql<number>`coalesce(sum("totalPrice"), 0)::int`,
      extras: sql<number>`coalesce(sum("extrasPrice"), 0)::int`,
      count: sql<number>`count(*)::int`,
    })
    .from(bookings)
    .where(
      and(
        gte(bookings.createdAt, sql`current_date - ${rangeDays}::int`),
        ne(bookings.status, 'cancelled'),
      ),
    )

  const [staysRow] = await db
    .select({
      count: sql<number>`count(*)::int`,
      nights: sql<number>`coalesce(sum("numNights"), 0)::int`,
    })
    .from(bookings)
    .where(
      and(
        gte(bookings.startDate, sql`current_date - ${rangeDays}::int`),
        sql`${bookings.startDate} <= current_date`,
        ne(bookings.status, 'cancelled'),
      ),
    )

  const dailySales = await db
    .select({
      date: sql<string>`to_char(created_at, 'YYYY-MM-DD')`,
      total: sql<number>`coalesce(sum("totalPrice"), 0)::int`,
      extras: sql<number>`coalesce(sum("extrasPrice"), 0)::int`,
      count: sql<number>`count(*)::int`,
    })
    .from(bookings)
    .where(
      and(
        gte(bookings.createdAt, sql`current_date - ${rangeDays}::int`),
        ne(bookings.status, 'cancelled'),
      ),
    )
    .groupBy(sql`to_char(created_at, 'YYYY-MM-DD')`)
    .orderBy(sql`to_char(created_at, 'YYYY-MM-DD')`)

  const durationDistribution = await db
    .select({
      nights: bookings.numNights,
      count: sql<number>`count(*)::int`,
    })
    .from(bookings)
    .where(
      and(
        gte(bookings.createdAt, sql`current_date - ${rangeDays}::int`),
        ne(bookings.status, 'cancelled'),
      ),
    )
    .groupBy(bookings.numNights)
    .orderBy(bookings.numNights)

  const todayActivity = await db
    .select({
      booking: bookings,
      cabinName: cabins.name,
      guestName: profiles.fullName,
      guestEmail: profiles.email,
      guestNationality: profiles.nationality,
      guestCountryFlag: profiles.countryFlag,
    })
    .from(bookings)
    .leftJoin(cabins, eq(bookings.cabinId, cabins.id))
    .leftJoin(profiles, eq(bookings.profileId, profiles.id))
    .where(
      sql`(status = 'confirmed' AND "startDate" = current_date)
          OR (status = 'checked_in' AND "endDate" = current_date)`,
    )
    .orderBy(desc(bookings.createdAt))

  const recentBookings = await db
    .select({
      booking: bookings,
      cabinName: cabins.name,
    })
    .from(bookings)
    .leftJoin(cabins, eq(bookings.cabinId, cabins.id))
    .orderBy(desc(bookings.createdAt))
    .limit(5)

  const [occupancyRow] = await db
    .select({
      bookedNights: sql<number>`coalesce(sum("numNights"), 0)::int`,
    })
    .from(bookings)
    .where(
      and(
        gte(bookings.startDate, sql`current_date - ${rangeDays}::int`),
        sql`${bookings.startDate} <= current_date`,
        ne(bookings.status, 'cancelled'),
      ),
    )

  const [cabinCountRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(cabins)
    .where(eq(cabins.isActive, true))

  const capacityNights = (cabinCountRow?.count ?? 0) * rangeDays

  return {
    rangeDays,
    sales: {
      total: salesRow?.total ?? 0,
      extras: salesRow?.extras ?? 0,
      count: salesRow?.count ?? 0,
    },
    stays: {
      count: staysRow?.count ?? 0,
      nights: staysRow?.nights ?? 0,
    },
    occupancy: {
      bookedNights: occupancyRow?.bookedNights ?? 0,
      capacityNights,
      rate:
        capacityNights > 0
          ? (occupancyRow?.bookedNights ?? 0) / capacityNights
          : 0,
    },
    dailySales,
    durationDistribution,
    todayActivity: todayActivity.map(
      ({ booking, cabinName, guestName, guestEmail, guestNationality, guestCountryFlag }) => ({
        ...booking,
        cabinName,
        guestName,
        guestEmail,
        guestNationality,
        guestCountryFlag,
      }),
    ),
    recentBookings: recentBookings.map(({ booking, cabinName }) => ({
      ...booking,
      cabinName,
    })),
  }
}
