import { jsonOk, parseWith } from '@/server/http/api'
import { adminRoute } from '@/server/http/guards'
import { listBookingsForAdmin } from '@/modules/bookings/service'
import { listBookingsQuerySchema } from '@/modules/shared/schemas'

export const dynamic = 'force-dynamic'

export const GET = adminRoute(async (request) => {
  const url = new URL(request.url)
  const query = parseWith(
    listBookingsQuerySchema,
    Object.fromEntries(url.searchParams),
  )
  const result = await listBookingsForAdmin(query)
  return jsonOk(result)
})
