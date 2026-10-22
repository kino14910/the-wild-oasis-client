'use client'

import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { cn } from '@/lib/utils'

const FILTERS = [
  { value: 'all', minCapacity: undefined },
  { value: '2', minCapacity: 2 },
  { value: '4', minCapacity: 4 },
  { value: '6', minCapacity: 6 },
  { value: '8', minCapacity: 8 },
]

export default function Filter() {
  const searchParams = useSearchParams()
  const active = searchParams.get('capacity') ?? 'all'
  const t = useTranslations('Filter')

  return (
    <div
      className='flex items-center gap-2'
      role='group'
      aria-label={t('capacity')}
    >
      <span className='text-sm font-semibold uppercase tracking-wide text-primary-300'>
        {t('capacity')}
      </span>
      {FILTERS.map((filter) => {
        const isActive = active === filter.value
        const href =
          filter.value === 'all'
            ? '/cabins'
            : `/cabins?capacity=${filter.value}`
        return (
          <Link
            key={filter.value}
            href={href}
            scroll={false}
            aria-current={isActive ? 'true' : undefined}
            className={cn(
              'px-3 py-1.5 text-sm font-semibold border transition-colors',
              isActive
                ? 'border-accent-500 bg-accent-500 text-primary-950'
                : 'border-primary-700 text-primary-200 hover:border-accent-500 hover:text-accent-400',
            )}
          >
            {filter.value === 'all'
              ? t('all')
              : `${filter.value}+`}
          </Link>
        )
      })}
    </div>
  )
}
