import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { listCabins } from '@/modules/cabins/service'
import { formatCents } from '@/lib/format'
import { cabinImage } from '@/lib/cabin-image'

export default async function HomePage() {
  const t = await getTranslations('HomePage')
  const tCard = await getTranslations('CabinCard')
  const cabins = await listCabins()
  const featured = cabins.slice(0, 3)

  return (
    <div className='-mx-4 sm:-mx-8 -my-8 sm:-my-12'>
      <section className='relative h-[70vh] min-h-100 flex items-center justify-center'>
        <Image
          src='/bg.png'
          alt={t('backgroundAlt')}
          fill
          priority
          sizes='100vw'
          className='object-cover'
        />
        <div className='absolute inset-0 bg-primary-950/60' aria-hidden />
        <div className='relative z-10 text-center px-4'>
          <h1 className='font-display text-4xl sm:text-6xl font-semibold text-primary-50 mb-8 drop-shadow-lg'>
            {t('welcomeTitle')}
          </h1>
          <Link
            href='/cabins'
            className='inline-flex items-center gap-2 bg-accent-500 px-8 py-4 text-base font-semibold uppercase tracking-wide text-primary-950 transition-colors hover:bg-accent-400'
          >
            {t('exploreCabins')}
            <ArrowRight className='h-5 w-5' aria-hidden />
          </Link>
        </div>
      </section>

      {featured.length > 0 && (
        <section className='max-w-7xl mx-auto px-4 sm:px-8 py-16'>
          <h2 className='text-3xl font-semibold text-accent-400 mb-10'>
            {tCard('detailsAndReservation').replace(' →', '')}
          </h2>
          <ul className='grid gap-8 sm:grid-cols-2 lg:grid-cols-3'>
            {featured.map((cabin) => (
              <li key={cabin.id}>
                <Link
                  href={`/cabins/${cabin.id}`}
                  className='group block border border-primary-800 bg-primary-900 transition-colors hover:border-accent-500'
                >
                  <div className='relative aspect-4/3 overflow-hidden'>
                    <Image
                      src={cabinImage(cabin.image)}
                      alt={`Cabin ${cabin.name}`}
                      fill
                      sizes='(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'
                      className='object-cover transition-transform duration-500 group-hover:scale-105'
                    />
                  </div>
                  <div className='p-5'>
                    <h3 className='text-xl font-semibold text-primary-50'>
                      {tCard('cabin')} {cabin.name}
                    </h3>
                    <p className='text-primary-300 mt-1'>
                      {tCard('forUpTo')} {cabin.maxCapacity}{' '}
                      {tCard('guests')}
                    </p>
                    <p className='mt-3 text-accent-400 font-semibold'>
                      {formatCents(cabin.regularPrice - cabin.discount)}
                      <span className='text-primary-400 font-normal text-sm'>
                        {tCard('perNight')}
                      </span>
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
