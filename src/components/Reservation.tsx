import { getTranslations } from 'next-intl/server'
import { getCurrentProfile } from '@/server/auth/session'
import DateSelector from './DateSelector'
import LoginMessage from './LoginMessage'
import ReservationForm from './ReservationForm'
import { getSettings } from '@/modules/bookings/service'
import { getBookedDates } from '@/modules/availability/service'
import { parseCalendarDate, todayInTimezone } from '@/modules/bookings/dates'
import type { Cabin } from '@/modules/cabins/service'
import type { settings as settingsTable } from '@/server/db/schema'

type Settings = typeof settingsTable.$inferSelect

async function Reservation({
  cabin,
  settings,
}: {
  cabin: Cabin
  settings: Settings
}) {
  const t = await getTranslations('Reservation')
  const profile = await getCurrentProfile()

  const today = todayInTimezone('Europe/Rome')
  const bookedDates = (await getBookedDates(cabin.id, today)).map(
    parseCalendarDate,
  )

  return (
    <div>
      <h2 className='text-4xl sm:text-5xl font-semibold text-center mb-10 text-accent-400'>
        {t('title')}
      </h2>
      <div className='grid grid-cols-1 lg:grid-cols-2 border border-primary-800'>
        <DateSelector settings={settings} bookedDates={bookedDates} cabin={cabin} />

        {profile ? (
          <ReservationForm cabin={cabin} settings={settings} user={profile} />
        ) : (
          <LoginMessage />
        )}
      </div>
      <p className='text-sm text-primary-400 mt-4'>
        {t('minStay', { nights: settings.minBookingLength })} ·{' '}
        {t('maxStay', { nights: settings.maxBookingLength })}
      </p>
    </div>
  )
}

export default Reservation
