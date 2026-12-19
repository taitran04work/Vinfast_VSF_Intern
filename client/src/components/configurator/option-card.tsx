import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

interface Props {
  selected: boolean
  onSelect: () => void
  title: ReactNode
  subtitle?: ReactNode
  aside?: ReactNode
  children?: ReactNode
  layoutGroup: string
}

/** Thẻ lựa chọn dạng radio */
export function OptionCard({ selected, onSelect, title, subtitle, aside, children, layoutGroup }: Props) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        'relative w-full rounded-2xl border p-5 text-left transition-colors duration-300',
        selected
          ? 'border-transparent'
          : 'border-neutral-200 hover:border-neutral-400 dark:border-white/10 dark:hover:border-white/30',
      )}
    >
      {selected && (
        <motion.span
          layoutId={`${layoutGroup}-ring`}
          className="border-brand bg-brand-50/60 dark:bg-brand/10 absolute inset-0 rounded-2xl border-2"
          transition={{ type: 'spring', stiffness: 420, damping: 36 }}
        />
      )}
      <span className="relative flex items-start justify-between gap-4">
        <span>
          <span className="block text-lg font-semibold">{title}</span>
          {subtitle && (
            <span className="mt-1 block text-sm text-neutral-500 dark:text-neutral-400">{subtitle}</span>
          )}
        </span>
        {aside && <span className="shrink-0 text-right font-semibold tabular-nums">{aside}</span>}
      </span>
      {children && <span className="relative mt-3 block">{children}</span>}
    </button>
  )
}
