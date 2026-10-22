import { describe, expect, it } from 'vitest'
import { GET as listBookings } from '@/app/api/admin/bookings/route'
import { GET as getBooking } from '@/app/api/admin/bookings/[bookingId]/route'
import { PATCH as updateStatus } from '@/app/api/admin/bookings/[bookingId]/status/route'
import { GET as listCabins } from '@/app/api/admin/cabins/route'
import { GET as analytics } from '@/app/api/admin/analytics/route'

function request(path: string, init?: RequestInit) {
  return new Request(`http://localhost${path}`, init)
}

function routeContext(params: Record<string, string>) {
  return { params: Promise.resolve(params) }
}

// These tests run without Supabase credentials, so every admin route must
// reject the request. The authenticated + non-admin (403) path requires a
// real Supabase token and is covered by the service-level authorization
// tests plus the role check in server/http/guards.ts.
describe('admin API authorization', () => {
  it('rejects unauthenticated booking lists', async () => {
    const response = await listBookings(request('/api/admin/bookings'))
    expect(response.status).toBe(401)
    const body = await response.json()
    expect(body.error.code).toBe('UNAUTHORIZED')
  })

  it('rejects requests with a malformed bearer token', async () => {
    const response = await listBookings(
      request('/api/admin/bookings', {
        headers: { Authorization: 'Basic not-a-token' },
      }),
    )
    expect(response.status).toBe(401)
  })

  it('rejects unauthenticated booking reads', async () => {
    const response = await getBooking(
      request('/api/admin/bookings/1'),
      routeContext({ bookingId: '1' }),
    )
    expect(response.status).toBe(401)
  })

  it('rejects unauthenticated status updates', async () => {
    const response = await updateStatus(
      request('/api/admin/bookings/1/status', {
        method: 'PATCH',
        body: JSON.stringify({ action: 'confirm' }),
      }),
      routeContext({ bookingId: '1' }),
    )
    expect(response.status).toBe(401)
  })

  it('rejects unauthenticated cabin writes', async () => {
    const response = await listCabins(request('/api/admin/cabins'))
    expect(response.status).toBe(401)
  })

  it('rejects unauthenticated analytics', async () => {
    const response = await analytics(request('/api/admin/analytics'))
    expect(response.status).toBe(401)
  })
})
