import { jsonError } from './api'
import { getProfileFromBearer } from '@/server/auth/bearer'
import { ForbiddenError, UnauthorizedError } from '@/lib/errors'
import type { CurrentProfile } from '@/server/auth/session'

export type AdminContext = {
  profile: CurrentProfile
  params: Record<string, string>
}

export async function requireAdmin(request: Request): Promise<CurrentProfile> {
  const profile = await getProfileFromBearer(request)
  if (!profile) throw new UnauthorizedError('Authentication required')
  if (profile.role !== 'admin') {
    throw new ForbiddenError('Admin access required')
  }
  return profile
}

export function adminRoute(
  handler: (
    request: Request,
    context: AdminContext,
  ) => Promise<Response>,
) {
  return async function routeHandler(
    request: Request,
    routeContext?: { params: Promise<Record<string, string>> },
  ) {
    try {
      const profile = await requireAdmin(request)
      const params = routeContext?.params ? await routeContext.params : {}
      return await handler(request, { profile, params })
    } catch (error) {
      return jsonError(error)
    }
  }
}

export function noStoreHeaders() {
  return { 'Cache-Control': 'no-store' }
}
