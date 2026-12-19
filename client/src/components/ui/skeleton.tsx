import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden
      className={cn('animate-pulse rounded-2xl bg-neutral-200/70 dark:bg-white/[0.06]', className)}
      {...props}
    />
  )
}
