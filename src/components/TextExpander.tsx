'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'

export default function TextExpander({ children }: { children: string }) {
  const [expanded, setExpanded] = useState(false)
  const t = useTranslations('Common')

  if (children.length <= 220) {
    return <p>{children}</p>
  }

  return (
    <p>
      {expanded ? children : `${children.slice(0, 220)}... `}
      <button
        type='button'
        className='text-accent-400 font-semibold hover:underline'
        onClick={() => setExpanded((value) => !value)}
        aria-expanded={expanded}
      >
        {expanded ? t('close') : 'Show more'}
      </button>
    </p>
  )
}
