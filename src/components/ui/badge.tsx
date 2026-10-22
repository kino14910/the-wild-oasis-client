import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-bold uppercase tracking-wide',
  {
    variants: {
      variant: {
        default: 'bg-primary-700 text-primary-100',
        accent: 'bg-accent-600 text-primary-950',
        success: 'bg-green-800 text-green-200',
        warning: 'bg-yellow-800 text-yellow-200',
        danger: 'bg-red-800 text-red-200',
        outline: 'border border-primary-600 text-primary-200',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

export function Badge({
  className,
  variant,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />
}

export { badgeVariants }
