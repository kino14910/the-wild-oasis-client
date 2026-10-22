'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'

const links = [
  { href: '/', key: 'home' },
  { href: '/cabins', key: 'cabins' },
  { href: '/about', key: 'about' },
]

export default function Navigation() {
  const pathname = usePathname()
  const t = useTranslations('Navigation')

  return (
    <nav aria-label='Main'>
      <ul className='flex gap-6 sm:gap-8 text-sm font-semibold uppercase tracking-wide'>
        {links.map((link) => {
          const active =
            link.href === '/'
              ? pathname === '/'
              : pathname.startsWith(link.href)
          return (
            <li key={link.href}>
              <Link
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'transition-colors hover:text-accent-400',
                  active ? 'text-accent-400' : 'text-primary-200',
                )}
              >
                {t(link.key)}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
