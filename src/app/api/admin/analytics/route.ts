import { jsonOk } from '@/server/http/api'
import { adminRoute } from '@/server/http/guards'
import { getAnalytics } from '@/modules/bookings/analytics'

export const dynamic = 'force-dynamic'

export const GET = adminRoute(async (request) => {
  const url = new URL(request.url)
  const days = Number(url.searchParams.get('days') ?? 30)
  const range = days === 7 || days === 90 ? days : 30
  const analytics = await getAnalytics(range)
  return jsonOk(analytics)
})
