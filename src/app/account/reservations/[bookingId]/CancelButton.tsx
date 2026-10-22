'use client'

import { useTransition } from 'react'
import { useTranslations } from 'next-intl'
import { useRouter } from 'next/navigation'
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

export default function CancelButton({ bookingId }: { bookingId: number }) {
  const t = useTranslations('Bookings')
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant='destructive'>{t('cancel')}</Button>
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
                router.refresh()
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
