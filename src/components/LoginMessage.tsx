import Link from 'next/link'
import { LogIn } from 'lucide-react'
import { useTranslations } from 'next-intl'

export default function LoginMessage() {
  const t = useTranslations('Reservation')

  return (
    <div className='flex flex-col items-center justify-center gap-6 p-10 text-center'>
      <LogIn className='h-10 w-10 text-primary-500' aria-hidden />
      <p className='text-lg text-primary-200'>{t('loginRequired')}</p>
      <Link
        href='/login'
        className='inline-flex items-center gap-2 bg-accent-500 px-6 py-3 text-sm font-semibold uppercase tracking-wide text-primary-950 transition-colors hover:bg-accent-400'
      >
        {t('loginCta')}
      </Link>
    </div>
  )
}
