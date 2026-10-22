'use client'

import Link from 'next/link'
import { LogIn, LogOut, User } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { signOutAction } from '@/server/auth/actions'
import type { CurrentProfile } from '@/server/auth/session'

export default function UserMenu({ profile }: { profile: CurrentProfile | null }) {
  const t = useTranslations('Navigation')
  const tSignOut = useTranslations('SignOut')

  if (!profile) {
    return (
      <Link
        href='/login'
        className='flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-primary-200 transition-colors hover:text-accent-400'
      >
        <LogIn className='h-4 w-4' aria-hidden />
        {t('guestArea')}
      </Link>
    )
  }

  const initials = profile.fullName
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <div className='flex items-center gap-4'>
      <Link
        href='/account/reservations'
        className='flex items-center gap-2 text-sm font-semibold text-primary-100 transition-colors hover:text-accent-400'
      >
        <span
          aria-hidden
          className='flex h-8 w-8 items-center justify-center rounded-full bg-accent-600 text-xs font-bold text-primary-950'
        >
          {initials || <User className='h-4 w-4' />}
        </span>
        <span className='hidden sm:inline'>{profile.fullName}</span>
      </Link>
      <form action={signOutAction}>
        <button
          type='submit'
          className='flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-primary-300 transition-colors hover:text-accent-400'
        >
          <LogOut className='h-4 w-4' aria-hidden />
          <span className='hidden sm:inline'>{tSignOut('signOut')}</span>
        </button>
      </form>
    </div>
  )
}
