import { jsonOk, parseWith } from '@/server/http/api'
import { adminRoute } from '@/server/http/guards'
import { createCabin, listCabinsForAdmin } from '@/modules/cabins/service'
import { createCabinSchema } from '@/modules/shared/schemas'

export const dynamic = 'force-dynamic'

export const GET = adminRoute(async () => {
  const cabins = await listCabinsForAdmin()
  return jsonOk(cabins)
})

export const POST = adminRoute(async (request) => {
  const body = await request.json()
  const input = parseWith(createCabinSchema, body)
  const cabin = await createCabin(input)
  return jsonOk(cabin)
})
