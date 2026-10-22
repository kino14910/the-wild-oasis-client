import { jsonBadRequest, jsonOk, parseWith } from '@/server/http/api'
import { adminRoute } from '@/server/http/guards'
import {
  deleteCabin,
  getCabinForAdmin,
  updateCabin,
} from '@/modules/cabins/service'
import { updateCabinSchema } from '@/modules/shared/schemas'

export const dynamic = 'force-dynamic'

function parseId(value: string | undefined) {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

export const PATCH = adminRoute(async (request, { params }) => {
  const id = parseId(params.cabinId)
  if (!id) return jsonBadRequest('Invalid cabin id')
  const body = await request.json()
  const input = parseWith(updateCabinSchema, body)
  const cabin = await updateCabin(id, input)
  return jsonOk(cabin)
})

export const DELETE = adminRoute(async (_request, { params }) => {
  const id = parseId(params.cabinId)
  if (!id) return jsonBadRequest('Invalid cabin id')
  await deleteCabin(id)
  return jsonOk({ deleted: id })
})

export const GET = adminRoute(async (_request, { params }) => {
  const id = parseId(params.cabinId)
  if (!id) return jsonBadRequest('Invalid cabin id')
  const cabin = await getCabinForAdmin(id)
  return jsonOk(cabin)
})
