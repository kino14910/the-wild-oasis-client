import Link from 'next/link'
import Image from 'next/image'
import { getTranslations } from 'next-intl/server'
import Navigation from './Navigation'
import UserMenu from './UserMenu'
import LanguageSwitcher from './LanguageSwitcher'
import { getCurrentProfile } from '@/server/auth/session'

export default async function Header() {
  const t = await getTranslations('Navigation')
  const profile = await getCurrentProfile()

  return (
    <header className='border-b border-primary-800 px-4 sm:px-8 py-5'>
      <div className='max-w-7xl mx-auto flex items-center justify-between gap-6'>
        <Link href='/' className='flex items-center gap-4'>
          <Image src='/logo.png' alt='The Wild Oasis' width={40} height={40} priority />
          <span className='font-display text-xl font-semibold tracking-wide text-primary-50'>
            The Wild Oasis
          </span>
        </Link>

        <div className='flex items-center gap-4 sm:gap-8'>
          <Navigation />
          <span aria-hidden className='hidden sm:block h-6 w-px bg-primary-700' />
          <UserMenu profile={profile} />
          <LanguageSwitcher />
        </div>
      </div>
    </header>
  )
}
