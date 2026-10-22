'use client'

import { differenceInDays, isPast, isSameDay, isWithinInterval } from 'date-fns'
import { DayPicker } from 'react-day-picker'
import 'react-day-picker/style.css'
import { useTranslations } from 'next-intl'
import { useReservation, type DateRange } from './ReservationContext'
import { formatCents } from '@/lib/format'

function isAlreadyBooked(range: DateRange, datesArr: Date[]) {
  return (
    !!range.from &&
    !!range.to &&
    datesArr.some((date) => isWithinInterval(date, { start: range.from!, end: range.to! }))
  )
}
type DateSelectorProps = {
  settings: {
    minBookingLength: number
    maxBookingLength: number
  }
  bookedDates: Date[]
  cabin: { regularPrice: number; discount: number }
}

export default function DateSelector({
  settings,
  bookedDates,
  cabin,
}: DateSelectorProps) {
  const { range, setRange, resetRange } = useReservation()
  const t = useTranslations('Reservation')

  const displayRange: DateRange = isAlreadyBooked(range, bookedDates)
    ? { from: undefined, to: undefined }
    : range

  const numNights =
    displayRange.from && displayRange.to
      ? differenceInDays(displayRange.to, displayRange.from)
      : 0
  const cabinPrice = numNights * (cabin.regularPrice - cabin.discount)

  return (
    <div className='flex flex-col justify-between'>
      <DayPicker
        className='pt-12 place-self-center'
        mode='range'
        min={settings.minBookingLength + 1}
        max={settings.maxBookingLength}
        selected={range}
        onSelect={(value) => setRange(value ?? { from: undefined })}
        startMonth={new Date()}
        endMonth={new Date(new Date().getFullYear() + 5, new Date().getMonth())}
        captionLayout='dropdown'
        numberOfMonths={2}
        disabled={(curDate) =>
          isPast(curDate) || bookedDates.some((date) => isSameDay(date, curDate))
        }
      />

      <div className='flex flex-wrap items-center justify-between gap-4 px-6 sm:px-8 bg-accent-500 text-primary-800 min-h-18 py-3'>
        <div className='flex flex-wrap items-baseline gap-6'>
          <p className='flex gap-2 items-baseline'>
            {cabin.discount > 0 ? (
              <>
                <span className='text-2xl font-semibold'>
                  {formatCents(cabin.regularPrice - cabin.discount)}
                </span>
                <span className='line-through font-semibold text-primary-700'>
                  {formatCents(cabin.regularPrice)}
                </span>
              </>
            ) : (
              <span className='text-2xl font-semibold'>
                {formatCents(cabin.regularPrice)}
              </span>
            )}
            <span>{t('perNight')}</span>
          </p>
          {numNights > 0 && (
            <>
              <p className='bg-accent-600 px-3 py-2 text-2xl'>
                <span aria-hidden>&times;</span>{' '}
                <span>
                  {numNights} {t('nights')}
                </span>
              </p>
              <p>
                <span className='text-lg font-bold uppercase'>{t('total')}</span>{' '}
                <span className='text-2xl font-semibold'>
                  {formatCents(cabinPrice)}
                </span>
              </p>
            </>
          )}
        </div>

        {(range.from || range.to) && (
          <button
            type='button'
            className='border border-primary-800 py-2 px-4 text-sm font-semibold hover:bg-accent-600 transition-colors'
            onClick={resetRange}
          >
            {t('clear')}
          </button>
        )}
      </div>
    </div>
  )
}
