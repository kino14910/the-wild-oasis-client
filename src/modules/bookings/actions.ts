'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { getCurrentProfile, requireProfile } from '@/server/auth/session'
import {
  cancelBooking,
  createBooking,
  updateBooking,
} from './service'
import {
  createBookingSchema,
  updateBookingSchema,
  updateProfileSchema,
} from '@/modules/shared/schemas'
import { updateProfile } from '@/modules/guests/service'
import { findCountry } from '@/lib/countries'

export type ActionState = { error: string; fields?: Record<string, string> } | null

function readIdempotencyKey(formData: FormData): string {
  const existing = formData.get('idempotencyKey')
  if (typeof existing === 'string' && z.uuid().safeParse(existing).success) {
    return existing
  }
  return crypto.randomUUID()
}

export async function createBookingAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const profile = await getCurrentProfile()
  if (!profile) redirect('/login?next=/cabins')

  const parsed = createBookingSchema.safeParse({
    cabinId: Number(formData.get('cabinId')),
    startDate: formData.get('startDate'),
    endDate: formData.get('endDate'),
    numGuests: Number(formData.get('numGuests')),
    hasBreakfast: formData.get('hasBreakfast') === 'on',
    observations: formData.get('observations') || undefined,
    idempotencyKey: readIdempotencyKey(formData),
  })

  if (!parsed.success) {
    const fields: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      fields[issue.path.join('.')] = issue.message
    }
    return {
      error: parsed.error.issues[0]?.message ?? 'Invalid reservation data',
      fields,
    }
  }

  await createBooking(parsed.data, { profileId: profile.id })

  revalidatePath('/account/reservations')
  redirect('/cabins/thankyou')
}

export async function updateBookingAction(
  bookingId: number,
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const profile = await requireProfile()

  const parsed = updateBookingSchema.safeParse({
    numGuests: formData.get('numGuests')
      ? Number(formData.get('numGuests'))
      : undefined,
    hasBreakfast:
      formData.get('hasBreakfast') === null
        ? undefined
        : formData.get('hasBreakfast') === 'on',
    observations: formData.get('observations') || undefined,
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? 'Invalid reservation data' }
  }

  await updateBooking(bookingId, parsed.data, {
    profileId: profile.id,
    isAdmin: profile.role === 'admin',
  })

  revalidatePath('/account/reservations')
  redirect('/account/reservations')
}

export async function cancelBookingAction(bookingId: number): Promise<void> {
  const profile = await requireProfile()
  await cancelBooking(bookingId, {
    profileId: profile.id,
    isAdmin: profile.role === 'admin',
  })
  revalidatePath('/account/reservations')
  revalidatePath(`/account/reservations/${bookingId}`)
}

export async function updateProfileAction(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const profile = await requireProfile()

  const parsed = updateProfileSchema.safeParse({
    fullName: formData.get('fullName'),
    nationality: formData.get('nationality') || undefined,
    countryFlag: formData.get('countryFlag') || undefined,
    nationalId: formData.get('nationalId') || '',
  })

  if (!parsed.success) {
    const fields: Record<string, string> = {}
    for (const issue of parsed.error.issues) {
      fields[issue.path.join('.')] = issue.message
    }
    return {
      error: parsed.error.issues[0]?.message ?? 'Invalid profile data',
      fields,
    }
  }

  const country = parsed.data.nationality
    ? findCountry(parsed.data.nationality)
    : undefined

  await updateProfile(profile.id, {
    fullName: parsed.data.fullName,
    nationality: country?.name ?? null,
    countryFlag: country?.flag ?? null,
    nationalId: parsed.data.nationalId,
  })

  revalidatePath('/account/profile')
  return null
}
