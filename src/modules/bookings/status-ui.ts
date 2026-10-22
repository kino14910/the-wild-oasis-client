import type { BookingStatus } from '@/modules/bookings/state'

const statusVariant: Record<
  BookingStatus,
  'default' | 'accent' | 'success' | 'warning' | 'danger' | 'outline'
> = {
  pending: 'warning',
  confirmed: 'accent',
  checked_in: 'success',
  checked_out: 'outline',
  cancelled: 'danger',
}

export function bookingStatusVariant(status: string) {
  return statusVariant[status as BookingStatus] ?? 'default'
}
