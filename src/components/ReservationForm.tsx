'use client'

import { useId, useState } from 'react'
import { useActionState } from 'react'
import { differenceInDays } from 'date-fns'
import { useTranslations } from 'next-intl'
import { Loader2 } from 'lucide-react'
import { useReservation } from './ReservationContext'
import { Button } from '@/components/ui/button'
import { FieldError, Label, Textarea } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { createBookingAction, type ActionState } from '@/modules/bookings/actions'
import { formatCents } from '@/lib/format'
import { toCalendarDate } from '@/modules/bookings/dates'
import type { CurrentProfile } from '@/server/auth/session'

type ReservationFormProps = {
  cabin: {
    id: number
    maxCapacity: number
    regularPrice: number
    discount: number
  }
  settings: { breakfastPrice: number }
  user: CurrentProfile
}

export default function ReservationForm({
  cabin,
  settings,
  user,
}: ReservationFormProps) {
  const { range } = useReservation()
  const t = useTranslations('Reservation')
  const [state, formAction, pending] = useActionState<ActionState, FormData>(
    createBookingAction,
    null,
  )
  const [idempotencyKey] = useState(() => crypto.randomUUID())
  const [numGuests, setNumGuests] = useState(1)
  const [hasBreakfast, setHasBreakfast] = useState(false)
  const formId = useId()

  const startDate = range.from ? toCalendarDate(range.from) : ''
  const endDate = range.to ? toCalendarDate(range.to) : ''
  const numNights =
    range.from && range.to ? differenceInDays(range.to, range.from) : 0

  const nightlyPrice = cabin.regularPrice - cabin.discount
  const cabinPrice = numNights * nightlyPrice
  const extrasPrice = hasBreakfast
    ? settings.breakfastPrice * numGuests * numNights
    : 0

  return (
    <div className='scale-[1.01]'>
      <div className='bg-primary-800 text-primary-300 px-6 py-2 flex justify-between items-center'>
        <p>{t('loggedInAs')}</p>
        <p className='font-semibold text-primary-100'>{user.fullName}</p>
      </div>

      <form
        action={formAction}
        className='bg-primary-900 py-8 px-6 text-lg flex gap-5 flex-col'
      >
        <input type='hidden' name='idempotencyKey' value={idempotencyKey} />
        <input type='hidden' name='cabinId' value={cabin.id} />
        <input type='hidden' name='startDate' value={startDate} />
        <input type='hidden' name='endDate' value={endDate} />

        <div className='space-y-2'>
          <Label htmlFor={`${formId}-guests`}>{t('guests')}</Label>
          <Select
            id={`${formId}-guests`}
            name='numGuests'
            value={numGuests}
            onChange={(event) => setNumGuests(Number(event.target.value))}
          >
            {Array.from({ length: cabin.maxCapacity }, (_, i) => i + 1).map(
              (count) => (
                <option value={count} key={count}>
                  {count}
                </option>
              ),
            )}
          </Select>
          {state?.fields?.numGuests && (
            <FieldError message={state.fields.numGuests} />
          )}
        </div>

        <label className='flex items-start gap-3 text-base'>
          <input
            type='checkbox'
            name='hasBreakfast'
            checked={hasBreakfast}
            onChange={(event) => setHasBreakfast(event.target.checked)}
            className='mt-1 h-4 w-4 accent-accent-500'
          />
          <span>
            {t('breakfast')}
            <span className='block text-sm text-primary-400'>
              +{formatCents(settings.breakfastPrice)} {t('breakfastPrice')}
            </span>
          </span>
        </label>

        <div className='space-y-2'>
          <Label htmlFor={`${formId}-observations`}>{t('observations')}</Label>
          <Textarea
            id={`${formId}-observations`}
            name='observations'
            placeholder={t('observationsPlaceholder')}
            rows={3}
          />
        </div>

        <dl className='border-t border-primary-800 pt-4 text-base space-y-1'>
          <div className='flex justify-between'>
            <dt className='text-primary-300'>{t('cabinPrice')}</dt>
            <dd>{formatCents(cabinPrice)}</dd>
          </div>
          {extrasPrice > 0 && (
            <div className='flex justify-between'>
              <dt className='text-primary-300'>{t('extrasPrice')}</dt>
              <dd>{formatCents(extrasPrice)}</dd>
            </div>
          )}
          <div className='flex justify-between font-semibold text-accent-400 text-lg'>
            <dt>{t('totalPrice')}</dt>
            <dd>{formatCents(cabinPrice + extrasPrice)}</dd>
          </div>
        </dl>

        {state?.error && (
          <p role='alert' className='text-sm text-red-400'>
            {state.error}
          </p>
        )}

        <div className='flex justify-end items-center gap-6'>
          {!(range.from && range.to) ? (
            <p className='text-primary-300 text-base'>{t('selectDates')}</p>
          ) : (
            <Button type='submit' disabled={pending}>
              {pending && <Loader2 className='animate-spin' aria-hidden />}
              {pending ? t('reserving') : t('reserveNow')}
            </Button>
          )}
        </div>
      </form>
    </div>
  )
}
