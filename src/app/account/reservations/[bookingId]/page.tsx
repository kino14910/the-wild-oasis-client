import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { getTranslations } from 'next-intl/server'
import { ArrowLeft } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { getCurrentProfile } from '@/server/auth/session'
import { getBookingById } from '@/modules/bookings/service'
import { bookingStatusVariant } from '@/modules/bookings/status-ui'
import { cabinImage } from '@/lib/cabin-image'
import { formatCents, formatDate, formatDateTime } from '@/lib/format'
import { ForbiddenError, NotFoundError } from '@/lib/errors'
import EditReservationForm from './EditReservationForm'
import CancelButton from './CancelButton'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ bookingId: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { bookingId } = await params
  const t = await getTranslations('Bookings')
  return { title: `${t('details')} #${bookingId}` }
}

export default async function BookingDetailPage({ params }: Props) {
  const { bookingId } = await params
  const id = Number(bookingId)
  if (!Number.isInteger(id) || id <= 0) notFound()

  const profile = await getCurrentProfile()
  if (!profile) return null

  const t = await getTranslations('Bookings')

  let booking
  try {
    booking = await getBookingById(id)
  } catch (error) {
    if (error instanceof NotFoundError) notFound()
    throw error
  }

  if (profile.role !== 'admin' && booking.profileId !== profile.id) {
    throw new ForbiddenError()
  }

  const editable = booking.status === 'pending' || booking.status === 'confirmed'

  return (
    <div className='space-y-8'>
      <Link
        href='/account/reservations'
        className='inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-primary-300 hover:text-accent-400'
      >
        <ArrowLeft className='h-4 w-4' aria-hidden />
        {t('backToReservations')}
      </Link>

      <div className='flex flex-wrap items-center gap-4'>
        <h1 className='text-3xl font-semibold text-accent-400'>
          {t('details')} #{booking.id}
        </h1>
        <Badge variant={bookingStatusVariant(booking.status)}>
          {t(`status.${booking.status}`)}
        </Badge>
      </div>

      <div className='grid gap-10 lg:grid-cols-[3fr_2fr]'>
        <div className='border border-primary-800'>
          {booking.cabin && (
            <div className='relative h-56'>
              <Image
                src={cabinImage(booking.cabin.image)}
                alt={`Cabin ${booking.cabin.name}`}
                fill
                sizes='(max-width: 1024px) 100vw, 60vw'
                className='object-cover'
              />
            </div>
          )}
          <dl className='divide-y divide-primary-800'>
            <Row label={t('cabin')} value={`Cabin ${booking.cabin?.name ?? '-'}`} />
            <Row
              label={t('stayDates')}
              value={`${formatDate(booking.startDate)} — ${formatDate(booking.endDate)}`}
            />
            <Row
              label={t('nights')}
              value={String(booking.numNights)}
            />
            <Row label={t('guestsLabel')} value={String(booking.numGuests)} />
            {booking.hasBreakfast && (
              <Row label={t('breakfastIncluded')} value={t('yes')} />
            )}
            <Row label={t('cabinPrice')} value={formatCents(booking.cabinPrice)} />
            {booking.extrasPrice > 0 && (
              <Row label={t('extrasPrice')} value={formatCents(booking.extrasPrice)} />
            )}
            <Row
              label={t('totalPrice')}
              value={formatCents(booking.totalPrice)}
            />
            <Row
              label={booking.isPaid ? t('paid') : t('unpaid')}
              value={booking.isPaid ? t('paid') : t('unpaid')}
            />
            <Row
              label={t('createdAt')}
              value={formatDateTime(booking.createdAt)}
            />
            {booking.observations && (
              <Row label={t('observations')} value={booking.observations} />
            )}
          </dl>
        </div>

        <div className='space-y-6'>
          {editable ? (
            <EditReservationForm
              booking={{
                id: booking.id,
                numGuests: booking.numGuests,
                hasBreakfast: booking.hasBreakfast,
                observations: booking.observations ?? '',
              }}
            />
          ) : (
            <p className='text-primary-300'>{t('noLongerEditable')}</p>
          )}

          {(booking.status === 'pending' || booking.status === 'confirmed') && (
            <CancelButton bookingId={booking.id} />
          )}
        </div>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className='flex justify-between gap-6 px-6 py-4'>
      <dt className='text-primary-300'>{label}</dt>
      <dd className='text-right text-primary-50'>{value}</dd>
    </div>
  )
}
