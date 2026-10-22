import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'

export const metadata: Metadata = {
  title: 'About',
}

export default async function AboutPage() {
  const t = await getTranslations('About')

  return (
    <div className='space-y-16'>
      <section className='grid gap-10 lg:grid-cols-2 items-center'>
        <div>
          <h1 className='text-4xl font-semibold text-accent-400 mb-6'>
            {t('welcomeTitle')}
          </h1>
          <div className='space-y-4 text-lg text-primary-200'>
            <p>{t('welcomeParagraph1')}</p>
            <p>{t('welcomeParagraph2')}</p>
            <p>{t('welcomeParagraph3')}</p>
          </div>
        </div>
        <div className='relative aspect-4/3'>
          <Image
            src='/about-1.jpg'
            alt={t('image1Alt')}
            fill
            sizes='(max-width: 1024px) 100vw, 50vw'
            className='object-cover'
          />
        </div>
      </section>

      <section className='grid gap-10 lg:grid-cols-2 items-center'>
        <div className='lg:order-2'>
          <h2 className='text-3xl font-semibold text-accent-400 mb-6'>
            {t('managedTitle')}
          </h2>
          <div className='space-y-4 text-lg text-primary-200'>
            <p>{t('managedParagraph1')}</p>
            <p>{t('managedParagraph2')}</p>
          </div>
          <Link
            href='/cabins'
            className='mt-8 inline-flex items-center gap-2 bg-accent-500 px-6 py-3 text-sm font-semibold uppercase tracking-wide text-primary-950 transition-colors hover:bg-accent-400'
          >
            {t('exploreCabins')}
          </Link>
        </div>
        <div className='relative aspect-4/3 lg:order-1'>
          <Image
            src='/about-2.jpg'
            alt={t('image2Alt')}
            fill
            sizes='(max-width: 1024px) 100vw, 50vw'
            className='object-cover'
          />
        </div>
      </section>
    </div>
  )
}
