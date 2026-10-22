import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import ReservationList from '@/components/ReservationList'
import { getCurrentProfile } from '@/server/auth/session'
import { listUserBookings } from '@/modules/bookings/service'

export const dynamic = 'force-dynamic'

export default async function ReservationsPage() {
  const profile = await getCurrentProfile()
  if (!profile) return null

  const [bookings, t] = await Promise.all([
    listUserBookings(profile.id),
    getTranslations('Account'),
  ])

  return (
    <div>
      <h2 className='font-semibold text-2xl text-accent-400 mb-7'>
        {t('yourReservations')}
      </h2>

      {bookings.length === 0 ? (
        <p className='text-lg'>
          {t('noReservations')}{' '}
          <Link className='underline text-accent-500' href='/cabins'>
            {t('luxuryCabins')}
          </Link>
        </p>
      ) : (
        <ReservationList bookings={bookings} />
      )}
    </div>
  )
}
