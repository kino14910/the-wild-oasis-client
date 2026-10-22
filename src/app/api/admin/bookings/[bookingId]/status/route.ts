import { jsonBadRequest, jsonOk, parseWith } from '@/server/http/api'
import { adminRoute } from '@/server/http/guards'
import { transitionBooking } from '@/modules/bookings/service'
import { bookingActionSchema } from '@/modules/shared/schemas'

export const dynamic = 'force-dynamic'

export const PATCH = adminRoute(async (request, { params, profile }) => {
  const id = Number(params.bookingId)
  if (!Number.isInteger(id) || id <= 0) {
    return jsonBadRequest('Invalid booking id')
  }
  const body = await request.json()
  const input = parseWith(bookingActionSchema, body)
  const booking = await transitionBooking(id, input, {
    profileId: profile.id,
    isAdmin: true,
  })
  return jsonOk(booking)
})
