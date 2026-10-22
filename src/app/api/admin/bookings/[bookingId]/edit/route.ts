import { jsonBadRequest, jsonOk, parseWith } from '@/server/http/api'
import { adminRoute } from '@/server/http/guards'
import { updateBooking } from '@/modules/bookings/service'
import { updateBookingSchema } from '@/modules/shared/schemas'

export const dynamic = 'force-dynamic'

export const PATCH = adminRoute(async (request, { params, profile }) => {
  const id = Number(params.bookingId)
  if (!Number.isInteger(id) || id <= 0) {
    return jsonBadRequest('Invalid booking id')
  }
  const body = await request.json()
  const input = parseWith(updateBookingSchema, body)
  const booking = await updateBooking(id, input, {
    profileId: profile.id,
    isAdmin: true,
  })
  return jsonOk(booking)
})
