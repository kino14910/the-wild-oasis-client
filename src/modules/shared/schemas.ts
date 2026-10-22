import { z } from 'zod'

export const calendarDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD format')

export const createBookingSchema = z.object({
  cabinId: z.number().int().positive(),
  startDate: calendarDate,
  endDate: calendarDate,
  numGuests: z.number().int().positive(),
  hasBreakfast: z.boolean().default(false),
  observations: z.string().max(1000).optional(),
  idempotencyKey: z.string().uuid(),
})

export type CreateBookingInput = z.infer<typeof createBookingSchema>

export const updateBookingSchema = z.object({
  numGuests: z.number().int().positive().optional(),
  hasBreakfast: z.boolean().optional(),
  observations: z.string().max(1000).optional(),
})

export type UpdateBookingInput = z.infer<typeof updateBookingSchema>

export const bookingActionSchema = z.object({
  action: z.enum(['confirm', 'check_in', 'check_out', 'cancel']),
  reason: z.string().max(500).optional(),
})

export type BookingActionInput = z.infer<typeof bookingActionSchema>

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(120),
  nationality: z.string().max(80).optional(),
  countryFlag: z.string().max(8).optional(),
  nationalId: z
    .string()
    .regex(/^[a-zA-Z0-9]{6,12}$/, 'National ID must be 6-12 letters or digits')
    .optional()
    .or(z.literal('')),
})

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>

export const createCabinSchema = z
  .object({
    name: z.string().min(1).max(120),
    maxCapacity: z.number().int().positive().max(50),
    regularPrice: z.number().int().nonnegative(),
    discount: z.number().int().nonnegative().default(0),
    description: z.string().min(1).max(2000),
    image: z.string().url().max(500),
    isActive: z.boolean().default(true),
  })
  .refine((data) => data.discount <= data.regularPrice, {
    message: 'Discount cannot exceed the regular price',
    path: ['discount'],
  })

export type CreateCabinInput = z.infer<typeof createCabinSchema>

export const updateCabinSchema = z
  .object({
    name: z.string().min(1).max(120).optional(),
    maxCapacity: z.number().int().positive().max(50).optional(),
    regularPrice: z.number().int().nonnegative().optional(),
    discount: z.number().int().nonnegative().optional(),
    description: z.string().min(1).max(2000).optional(),
    image: z.string().url().max(500).nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (data) =>
      data.regularPrice === undefined ||
      data.discount === undefined ||
      data.discount <= data.regularPrice,
    { message: 'Discount cannot exceed the regular price', path: ['discount'] },
  )

export type UpdateCabinInput = z.infer<typeof updateCabinSchema>

export const updateSettingsSchema = z.object({
  minBookingLength: z.number().int().positive().max(30),
  maxBookingLength: z.number().int().positive().max(365),
  maxGuestsPerBooking: z.number().int().positive().max(50),
  breakfastPrice: z.number().int().nonnegative(),
})

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>

export const listBookingsQuerySchema = z.object({
  status: z
    .enum(['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled', 'all'])
    .default('all'),
  sortBy: z.enum(['startDate', 'created_at', 'totalPrice']).default('startDate'),
  direction: z.enum(['asc', 'desc']).default('desc'),
  page: z.coerce.number().int().positive().default(1),
  pageSize: z.coerce.number().int().positive().max(100).default(10),
})

export type ListBookingsQuery = z.infer<typeof listBookingsQuerySchema>
