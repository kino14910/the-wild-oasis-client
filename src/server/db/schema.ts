import { relations, sql } from 'drizzle-orm'
import {
  boolean,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

export const userRole = pgEnum('user_role', ['guest', 'admin'])

export const bookingStatus = pgEnum('booking_status', [
  'pending',
  'confirmed',
  'checked_in',
  'checked_out',
  'cancelled',
])

export const profiles = pgTable(
  'profiles',
  {
    id: uuid('id').primaryKey(),
    fullName: text('full_name').notNull(),
    email: text('email').notNull(),
    role: userRole('role').notNull().default('guest'),
    nationality: text('nationality'),
    countryFlag: text('country_flag'),
    nationalId: text('national_id'),
    avatarUrl: text('avatar_url'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [uniqueIndex('profiles_email_key').on(table.email)],
)

export const guests = pgTable('guests', {
  id: serial('id').primaryKey(),
  fullName: text('fullName'),
  email: text('email'),
  nationality: text('nationality'),
  countryFlag: text('countryFlag'),
  nationalId: text('nationalID'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const cabins = pgTable(
  'cabins',
  {
    id: serial('id').primaryKey(),
    name: text('name').notNull(),
    maxCapacity: integer('maxCapacity').notNull(),
    regularPrice: integer('regularPrice').notNull(),
    discount: integer('discount').notNull().default(0),
    description: text('description').notNull(),
    image: text('image'),
    isActive: boolean('isActive').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('cabins_is_active_idx').on(table.isActive)],
)

export const settings = pgTable('settings', {
  id: serial('id').primaryKey(),
  minBookingLength: integer('minBookingLength').notNull().default(1),
  maxBookingLength: integer('maxBookingLength').notNull().default(21),
  maxGuestsPerBooking: integer('maxGuestsPerBooking')
    .notNull()
    .default(10),
  breakfastPrice: integer('breakfastPrice').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const bookings = pgTable(
  'bookings',
  {
    id: serial('id').primaryKey(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    startDate: date('startDate', { mode: 'string' }).notNull(),
    endDate: date('endDate', { mode: 'string' }).notNull(),
    numNights: integer('numNights').notNull(),
    numGuests: integer('numGuests').notNull(),
    cabinId: integer('cabinId')
      .notNull()
      .references(() => cabins.id, { onDelete: 'restrict' }),
    profileId: uuid('profileId').references(() => profiles.id, {
      onDelete: 'restrict',
    }),
    guestId: integer('guestId').references(() => guests.id, {
      onDelete: 'set null',
    }),
    cabinPrice: integer('cabinPrice').notNull(),
    extrasPrice: integer('extrasPrice').notNull().default(0),
    totalPrice: integer('totalPrice').notNull(),
    status: bookingStatus('status').notNull().default('pending'),
    hasBreakfast: boolean('hasBreakfast').notNull().default(false),
    isPaid: boolean('isPaid').notNull().default(false),
    observations: text('observations'),
    idempotencyKey: uuid('idempotencyKey'),
  },
  (table) => [
    index('bookings_cabin_id_idx').on(table.cabinId),
    index('bookings_profile_id_idx').on(table.profileId),
    index('bookings_status_idx').on(table.status),
    index('bookings_start_date_idx').on(table.startDate),
    uniqueIndex('bookings_idempotency_key_key').on(table.idempotencyKey),
  ],
)

export const bookingStatusLogs = pgTable(
  'booking_status_logs',
  {
    id: serial('id').primaryKey(),
    bookingId: integer('bookingId')
      .notNull()
      .references(() => bookings.id, { onDelete: 'cascade' }),
    fromStatus: bookingStatus('fromStatus'),
    toStatus: bookingStatus('toStatus').notNull(),
    changedBy: uuid('changedBy'),
    reason: text('reason'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index('booking_status_logs_booking_id_idx').on(table.bookingId)],
)

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  bookingId: integer('bookingId')
    .notNull()
    .references(() => bookings.id, { onDelete: 'cascade' }),
  provider: text('provider').notNull(),
  externalId: text('externalId'),
  amount: integer('amount').notNull(),
  currency: text('currency').notNull().default('USD'),
  status: text('status').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const schemaMigrations = pgTable('schema_migrations', {
  filename: text('filename').primaryKey(),
  appliedAt: timestamp('applied_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
})

export const profilesRelations = relations(profiles, ({ many }) => ({
  bookings: many(bookings),
}))

export const cabinsRelations = relations(cabins, ({ many }) => ({
  bookings: many(bookings),
}))

export const bookingsRelations = relations(bookings, ({ one }) => ({
  cabin: one(cabins, {
    fields: [bookings.cabinId],
    references: [cabins.id],
  }),
  profile: one(profiles, {
    fields: [bookings.profileId],
    references: [profiles.id],
  }),
}))

export const stayRange = sql`daterange(${bookings.startDate}, ${bookings.endDate}, '[)')`
