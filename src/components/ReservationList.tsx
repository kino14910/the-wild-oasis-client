'use client'

import { useOptimistic } from 'react'
import ReservationCard from './ReservationCard'
import type { UserBooking } from '@/modules/bookings/service'

export default function ReservationList({
  bookings,
}: {
  bookings: UserBooking[]
}) {
  const [optimisticBookings, optimisticCancel] = useOptimistic(
    bookings,
    (current: UserBooking[], bookingId: number) =>
      current.map((booking) =>
        booking.id === bookingId
          ? { ...booking, status: 'cancelled' as const }
          : booking,
      ),
  )

  function handleCancel(bookingId: number) {
    optimisticCancel(bookingId)
  }

  return (
    <ul className='space-y-6'>
      {optimisticBookings.map((booking) => (
        <li key={booking.id}>
          <ReservationCard booking={booking} onCancel={handleCancel} />
        </li>
      ))}
    </ul>
  )
}
