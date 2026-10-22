import Image from 'next/image'
import { EyeClosed, MapPin, Users } from 'lucide-react'
import { useTranslations } from 'next-intl'
import TextExpander from './TextExpander'
import { cabinImage } from '@/lib/cabin-image'
import { formatCents } from '@/lib/format'
import type { Cabin } from '@/modules/cabins/service'

export default function CabinDetail({ cabin }: { cabin: Cabin }) {
  const t = useTranslations('CabinCard')
  const discounted = cabin.regularPrice - cabin.discount

  return (
    <div className='grid grid-cols-1 lg:grid-cols-[3fr_4fr] gap-10 lg:gap-20 border border-primary-800 py-3 px-6 lg:px-10 mb-16 lg:mb-24'>
      <div className='relative aspect-4/3 lg:aspect-auto lg:min-h-100'>
        <Image
          src={cabinImage(cabin.image)}
          alt={`${t('cabin')} ${cabin.name}`}
          fill
          sizes='(max-width: 1024px) 100vw, 40vw'
          className='object-cover'
        />
      </div>

      <div>
        <h3 className='text-accent-100 font-display text-4xl lg:text-6xl mb-5'>
          {t('cabin')} {cabin.name}
        </h3>

        <div className='text-lg text-primary-300 mb-10'>
          <TextExpander>{cabin.description}</TextExpander>
        </div>

        <ul className='flex flex-col gap-4 mb-7'>
          <li className='flex gap-3 items-center'>
            <Users className='h-5 w-5 text-primary-600' aria-hidden />
            <span className='text-lg'>
              For up to <span className='font-bold'>{cabin.maxCapacity}</span>{' '}
              guests
            </span>
          </li>
          <li className='flex gap-3 items-center'>
            <MapPin className='h-5 w-5 text-primary-600' aria-hidden />
            <span className='text-lg'>
              Located in the heart of the{' '}
              <span className='font-bold'>Dolomites</span> (Italy)
            </span>
          </li>
          <li className='flex gap-3 items-center'>
            <EyeClosed className='h-5 w-5 text-primary-600' aria-hidden />
            <span className='text-lg'>
              Privacy <span className='font-bold'>100%</span> guaranteed
            </span>
          </li>
        </ul>

        <p className='flex items-baseline gap-3'>
          {cabin.discount > 0 && (
            <span className='line-through text-primary-400 text-lg'>
              {formatCents(cabin.regularPrice)}
            </span>
          )}
          <span className='text-3xl font-semibold text-accent-400'>
            {formatCents(discounted)}
          </span>
          <span className='text-primary-400'>{t('perNight')}</span>
        </p>
      </div>
    </div>
  )
}
