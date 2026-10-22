'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { FieldError, Input, Label, Textarea } from '@/components/ui/input'
import { updateBookingAction } from '@/modules/bookings/actions'

const editSchema = z.object({
  numGuests: z.number().int().positive(),
  hasBreakfast: z.boolean(),
  observations: z.string().max(1000),
})

type EditFormValues = z.infer<typeof editSchema>

export default function EditReservationForm({
  booking,
}: {
  booking: {
    id: number
    numGuests: number
    hasBreakfast: boolean
    observations: string
  }
}) {
  const t = useTranslations('Bookings')
  const tReservation = useTranslations('Reservation')
  const tCommon = useTranslations('Common')
  const router = useRouter()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EditFormValues>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      numGuests: booking.numGuests,
      hasBreakfast: booking.hasBreakfast,
      observations: booking.observations,
    },
  })

  async function onSubmit(values: EditFormValues) {
    setServerError(null)
    const formData = new FormData()
    formData.set('numGuests', String(values.numGuests))
    formData.set('observations', values.observations)
    if (values.hasBreakfast) formData.set('hasBreakfast', 'on')

    const result = await updateBookingAction(booking.id, null, formData)
    if (result?.error) {
      setServerError(result.error)
      return
    }
    router.refresh()
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className='space-y-5'>
      <h2 className='text-xl font-semibold text-accent-400'>{t('edit')}</h2>

      <div className='space-y-2'>
        <Label htmlFor='numGuests'>{tReservation('guests')}</Label>
        <Input
          id='numGuests'
          type='number'
          min={1}
          {...register('numGuests', { valueAsNumber: true })}
        />
        {errors.numGuests && <FieldError message={errors.numGuests.message} />}
      </div>

      <label className='flex items-center gap-3 text-base'>
        <input
          type='checkbox'
          className='h-4 w-4 accent-accent-500'
          {...register('hasBreakfast')}
        />
        {tReservation('breakfast')}
      </label>

      <div className='space-y-2'>
        <Label htmlFor='observations'>{tReservation('observations')}</Label>
        <Textarea id='observations' rows={4} {...register('observations')} />
        {errors.observations && (
          <FieldError message={errors.observations.message} />
        )}
      </div>

      {serverError && (
        <p role='alert' className='text-sm text-red-400'>
          {serverError}
        </p>
      )}

      <Button type='submit' disabled={isSubmitting}>
        {isSubmitting && <Loader2 className='animate-spin' aria-hidden />}
        {isSubmitting ? tCommon('saving') : tCommon('save')}
      </Button>
    </form>
  )
}
