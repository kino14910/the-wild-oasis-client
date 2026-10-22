import { jsonOk, parseWith } from '@/server/http/api'
import { adminRoute } from '@/server/http/guards'
import {
  getAppSettings,
  updateAppSettings,
} from '@/modules/guests/service'
import { updateSettingsSchema } from '@/modules/shared/schemas'

export const dynamic = 'force-dynamic'

export const GET = adminRoute(async () => {
  const settings = await getAppSettings()
  return jsonOk(settings)
})

export const PATCH = adminRoute(async (request) => {
  const body = await request.json()
  const input = parseWith(updateSettingsSchema, body)
  const settings = await updateAppSettings(input)
  return jsonOk(settings)
})
