import type { Metadata } from 'next'
import Link from 'next/link'
import { getTranslations } from 'next-intl/server'
import { ArrowLeft } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Thank you',
}

export default async function ThankYouPage() {
  const t = await getTranslations('Thankyou')

  return (
    <div className='max-w-2xl mx-auto text-center space-y-8'>
      <h1 className='text-4xl font-semibold text-accent-400'>{t('title')}</h1>
      <p className='text-lg text-primary-200'>{t('body')}</p>
      <div className='flex flex-col sm:flex-row gap-4 justify-center'>
        <Link
          href='/account/reservations'
          className='inline-flex items-center justify-center gap-2 bg-accent-500 px-6 py-3 text-sm font-semibold uppercase tracking-wide text-primary-950 transition-colors hover:bg-accent-400'
        >
          {t('viewReservations')}
        </Link>
        <Link
          href='/'
          className='inline-flex items-center justify-center gap-2 border border-primary-600 px-6 py-3 text-sm font-semibold uppercase tracking-wide text-primary-100 transition-colors hover:bg-primary-800'
        >
          <ArrowLeft className='h-4 w-4' aria-hidden />
          {t('backHome')}
        </Link>
      </div>
    </div>
  )
}
