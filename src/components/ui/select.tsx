import type { SelectHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

// Native select: full keyboard and mobile support without a custom listbox.
export function Select({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className='relative'>
      <select
        className={cn(
          'flex h-10 w-full appearance-none rounded-sm border border-primary-600 bg-primary-900 px-3 py-2 pr-9 text-base text-primary-50 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className='pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary-300'
        aria-hidden
      />
    </div>
  )
}
