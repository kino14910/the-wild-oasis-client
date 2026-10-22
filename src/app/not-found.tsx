import Link from 'next/link'
import { getTranslations } from 'next-intl/server'

export default async function NotFound() {
  const t = await getTranslations('Common')

  return (
    <div className='flex flex-col items-center justify-center gap-6 py-20 text-center'>
      <h1 className='text-4xl font-semibold text-accent-400'>
        {t('notFoundTitle')}
      </h1>
      <p className='text-lg text-primary-200'>{t('notFoundBody')}</p>
      <Link
        href='/'
        className='inline-flex items-center gap-2 bg-accent-500 px-6 py-3 text-sm font-semibold uppercase tracking-wide text-primary-950 transition-colors hover:bg-accent-400'
      >
        {t('backHome')}
      </Link>
    </div>
  )
}
