'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Globe } from 'lucide-react'
import { useLocale } from 'next-intl'
import { setLocaleAction } from '@/server/locale-actions'

const LOCALES = [
  { code: 'zh', label: '中文' },
  { code: 'en', label: 'EN' },
]

export default function LanguageSwitcher() {
  const locale = useLocale()
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function switchLocale(next: string) {
    startTransition(async () => {
      await setLocaleAction(next)
      router.refresh()
    })
  }

  return (
    <div
      className='flex items-center gap-1 text-xs'
      role='group'
      aria-label='Language'
    >
      <Globe className='h-4 w-4 text-primary-400' aria-hidden />
      {LOCALES.map((item) => (
        <button
          key={item.code}
          type='button'
          disabled={pending || item.code === locale}
          onClick={() => switchLocale(item.code)}
          className={
            item.code === locale
              ? 'px-2 py-1 font-bold text-accent-400'
              : 'px-2 py-1 text-primary-300 hover:text-primary-100 disabled:opacity-50'
          }
          lang={item.code}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}
