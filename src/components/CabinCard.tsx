import Image from 'next/image'
import Link from 'next/link'
import { Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { formatCents } from '@/lib/format'
import { cabinImage } from '@/lib/cabin-image'
import type { Cabin } from '@/modules/cabins/service'

export default function CabinCard({ cabin }: { cabin: Cabin }) {
  const t = useTranslations('CabinCard')
  const discounted = cabin.regularPrice - cabin.discount

  return (
    <Link
      href={`/cabins/${cabin.id}`}
      className='group block border border-primary-800 bg-primary-900 transition-colors hover:border-accent-500'
    >
      <div className='relative aspect-4/3 overflow-hidden'>
        <Image
          src={cabinImage(cabin.image)}
          alt={`${t('cabin')} ${cabin.name}`}
          fill
          sizes='(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'
          className='object-cover transition-transform duration-500 group-hover:scale-105'
        />
      </div>
      <div className='p-5 flex flex-col gap-2'>
        <div className='flex items-baseline justify-between gap-4'>
          <h3 className='text-xl font-semibold text-primary-50'>
            {t('cabin')} {cabin.name}
          </h3>
          <p className='flex items-center gap-1 text-sm text-primary-300'>
            <Users className='h-4 w-4' aria-hidden />
            {t('forUpTo')} {cabin.maxCapacity}
          </p>
        </div>
        <p className='flex items-baseline gap-2'>
          {cabin.discount > 0 && (
            <span className='line-through text-primary-400'>
              {formatCents(cabin.regularPrice)}
            </span>
          )}
          <span className='text-2xl font-semibold text-accent-400'>
            {formatCents(discounted)}
          </span>
          <span className='text-primary-400 text-sm'>{t('perNight')}</span>
        </p>
        <p className='mt-2 text-sm font-semibold uppercase tracking-wide text-primary-200 transition-colors group-hover:text-accent-400'>
          {t('detailsAndReservation')}
        </p>
      </div>
    </Link>
  )
}
