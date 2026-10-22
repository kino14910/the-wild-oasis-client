import Link from 'next/link'
import { CalendarDays, Home, User } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import { getCurrentProfile } from '@/server/auth/session'
import { redirect } from 'next/navigation'

const links = [
  { href: '/account/reservations', key: 'reservations', icon: CalendarDays },
  { href: '/account/profile', key: 'guestProfile', icon: User },
]

export default async function AccountLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const profile = await getCurrentProfile()
  if (!profile) redirect('/login?next=/account')

  const t = await getTranslations('SideNavigation')
  const tAccount = await getTranslations('Account')

  return (
    <div className='grid grid-cols-1 lg:grid-cols-[18rem_1fr] gap-10'>
      <nav aria-label={t('guestArea')}>
        <p className='text-lg text-primary-200 mb-6'>
          {tAccount('welcome')}{' '}
          <span className='font-semibold text-primary-50'>
            {profile.fullName}
          </span>
        </p>
        <ul className='flex lg:flex-col gap-2'>
          <li>
            <Link
              href='/'
              className='flex items-center gap-3 px-4 py-3 text-sm font-semibold uppercase tracking-wide text-primary-200 transition-colors hover:bg-primary-800 hover:text-accent-400'
            >
              <Home className='h-4 w-4' aria-hidden />
              {t('home')}
            </Link>
          </li>
          {links.map((link) => (
            <li key={link.href}>
              <Link
                href={link.href}
                className='flex items-center gap-3 px-4 py-3 text-sm font-semibold uppercase tracking-wide text-primary-200 transition-colors hover:bg-primary-800 hover:text-accent-400'
              >
                <link.icon className='h-4 w-4' aria-hidden />
                {t(link.key)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className='min-w-0'>{children}</div>
    </div>
  )
}
