import { eq } from 'drizzle-orm'
import { getDb } from '@/server/db/client'
import { profiles, settings } from '@/server/db/schema'
import { NotFoundError } from '@/lib/errors'
import type { UpdateSettingsInput } from '@/modules/shared/schemas'

export async function getAppSettings() {
  const db = await getDb()
  const [row] = await db.select().from(settings).limit(1)
  if (row) return row
  const [created] = await db
    .insert(settings)
    .values({
      minBookingLength: 1,
      maxBookingLength: 21,
      maxGuestsPerBooking: 10,
      breakfastPrice: 0,
    })
    .returning()
  if (!created) throw new Error('Settings could not be initialized')
  return created
}

export async function updateAppSettings(input: UpdateSettingsInput) {
  const db = await getDb()
  const current = await getAppSettings()
  const [updated] = await db
    .update(settings)
    .set(input)
    .where(eq(settings.id, current.id))
    .returning()
  return updated
}

export async function updateProfile(
  profileId: string,
  input: {
    fullName?: string
    nationality?: string | null
    countryFlag?: string | null
    nationalId?: string | null
  },
) {
  const db = await getDb()
  const [updated] = await db
    .update(profiles)
    .set({
      fullName: input.fullName,
      nationality: input.nationality ?? null,
      countryFlag: input.countryFlag ?? null,
      nationalId: input.nationalId || null,
    })
    .where(eq(profiles.id, profileId))
    .returning()
  if (!updated) throw new NotFoundError('Profile not found')
  return updated
}
