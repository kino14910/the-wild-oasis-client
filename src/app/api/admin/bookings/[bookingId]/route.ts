import { jsonBadRequest, jsonOk } from '@/server/http/api'
import { adminRoute } from '@/server/http/guards'
import { getBookingById } from '@/modules/bookings/service'

export const dynamic = 'force-dynamic'

export const GET = adminRoute(async (_request, { params }) => {
  const id = Number(params.bookingId)
  if (!Number.isInteger(id) || id <= 0) {
    return jsonBadRequest('Invalid booking id')
  }
  const booking = await getBookingById(id)
  return jsonOk(booking)
})
