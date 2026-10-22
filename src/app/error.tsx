'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useTranslations } from 'next-intl'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  const t = useTranslations('Common')

  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className='flex flex-col items-center justify-center gap-6 py-20 text-center'>
      <h1 className='text-4xl font-semibold text-accent-400'>{t('error')}</h1>
      <p className='text-lg text-primary-200'>{t('errorBody')}</p>
      <div className='flex gap-4'>
        <button
          type='button'
          onClick={reset}
          className='inline-flex items-center gap-2 bg-accent-500 px-6 py-3 text-sm font-semibold uppercase tracking-wide text-primary-950 transition-colors hover:bg-accent-400'
        >
          {t('retry')}
        </button>
        <Link
          href='/'
          className='inline-flex items-center gap-2 border border-primary-600 px-6 py-3 text-sm font-semibold uppercase tracking-wide text-primary-100 transition-colors hover:bg-primary-800'
        >
          {t('backHome')}
        </Link>
      </div>
    </div>
  )
}
