'use client'

import { useTransition } from 'react'
import { useTranslations } from 'next-intl'
import { Trash2 } from 'lucide-react'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { cancelBookingAction } from '@/modules/bookings/actions'

export default function DeleteReservation({
  bookingId,
  onCancel,
}: {
  bookingId: number
  onCancel: (bookingId: number) => void
}) {
  const t = useTranslations('Bookings')
  const [pending, startTransition] = useTransition()

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type='button'
          className='group flex flex-1 items-center justify-center gap-2 uppercase text-xs font-bold text-primary-300 px-3 py-4 hover:bg-red-700 transition-colors hover:text-red-50'
        >
          <Trash2 className='h-4 w-4' aria-hidden />
          <span className='mt-0.5'>{t('cancel')}</span>
        </button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('cancelTitle')}</DialogTitle>
          <DialogDescription>{t('cancelBody')}</DialogDescription>
        </DialogHeader>
        <div className='flex justify-end gap-3 pt-4'>
          <DialogClose asChild>
            <Button variant='outline'>{t('cancelKeep')}</Button>
          </DialogClose>
          <Button
            variant='destructive'
            disabled={pending}
            onClick={() => {
              startTransition(async () => {
                await cancelBookingAction(bookingId)
                onCancel(bookingId)
              })
            }}
          >
            {t('cancelConfirm')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
