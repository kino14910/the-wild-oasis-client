'use client'

import Image from 'next/image'
import Link from 'next/link'
import { differenceInDays, format, formatDistance, isPast, isToday, parseISO } from 'date-fns'
import { useTranslations } from 'next-intl'
import { Pencil, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import DeleteReservation from './DeleteReservation'
import { formatCents } from '@/lib/format'
import { cabinImage } from '@/lib/cabin-image'
import { bookingStatusVariant } from '@/modules/bookings/status-ui'
import type { UserBooking } from '@/modules/bookings/service'

export function formatDistanceFromNow(dateStr: string) {
  return formatDistance(parseISO(dateStr), new Date(), { addSuffix: true }).replace(
    'about ',
    '',
  )
}

export default function ReservationCard({
  booking,
  onCancel,
}: {
  booking: UserBooking
  onCancel: (bookingId: number) => void
}) {
  const t = useTranslations('Bookings')

  return (
    <div className='flex flex-col sm:flex-row border border-primary-800'>
      <div className='relative h-40 sm:h-auto sm:w-44 aspect-square shrink-0'>
        <Image
          src={cabinImage(booking.cabinImage)}
          alt={`Cabin ${booking.cabinName ?? ''}`}
          fill
          sizes='(max-width: 640px) 100vw, 176px'
          className='object-cover sm:border-r border-primary-800'
        />
      </div>

      <div className='grow px-6 py-4 flex flex-col gap-2'>
        <div className='flex flex-wrap items-center justify-between gap-3'>
          <h3 className='text-xl font-semibold'>
            {t(booking.numNights === 1 ? 'nightInCabin' : 'nightsInCabin', {
              cabin: booking.cabinName ?? '',
            })}
          </h3>
          <div className='flex items-center gap-2'>
            <Badge variant={bookingStatusVariant(booking.status)}>
              {t(`status.${booking.status}`)}
            </Badge>
            {isPast(new Date(booking.startDate)) ? (
              <Badge variant='outline'>{t('past')}</Badge>
            ) : (
              <Badge variant='success'>{t('upcoming')}</Badge>
            )}
          </div>
        </div>

        <p className='text-lg text-primary-300'>
          {format(new Date(booking.startDate), 'EEE, MMM dd yyyy')} (
          {isToday(new Date(booking.startDate))
            ? 'Today'
            : formatDistanceFromNow(booking.startDate)}
          ) &mdash; {format(new Date(booking.endDate), 'EEE, MMM dd yyyy')}
        </p>

        <div className='flex flex-wrap gap-5 mt-auto items-baseline'>
          <p className='text-xl font-semibold text-accent-400'>
            {formatCents(booking.totalPrice)}
          </p>
          <p className='text-primary-300'>•</p>
          <p className='text-primary-300'>
            {t('guests', { count: booking.numGuests })}
          </p>
          <p className='text-sm text-primary-400 sm:ml-auto'>
            {t('bookedOn')} {format(new Date(booking.createdAt), 'MMM dd yyyy')}
          </p>
        </div>
      </div>

      {(booking.status === 'pending' || booking.status === 'confirmed') && (
        <div className='flex sm:flex-col border-t sm:border-t-0 sm:border-l border-primary-800 sm:w-28'>
          <Link
            href={`/account/reservations/${booking.id}`}
            className='group flex flex-1 items-center justify-center gap-2 uppercase text-xs font-bold text-primary-300 border-b border-primary-800 px-3 py-4 hover:bg-accent-600 transition-colors hover:text-primary-900'
          >
            <Pencil className='h-4 w-4' aria-hidden />
            <span className='mt-0.5'>{t('edit')}</span>
          </Link>
          <DeleteReservation bookingId={booking.id} onCancel={onCancel} />
        </div>
      )}
    </div>
  )
}
