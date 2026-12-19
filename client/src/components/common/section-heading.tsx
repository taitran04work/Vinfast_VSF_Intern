import { motion } from 'framer-motion'
import type { ReactNode } from 'react'
import { fadeUp, stagger } from '@/lib/motion'
import { cn } from '@/lib/utils'

interface Props {
  eyebrow?: string
  title: ReactNode
  description?: ReactNode
  align?: 'left' | 'center'
  className?: string
  invert?: boolean
  action?: ReactNode
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = 'left',
  className,
  invert,
  action,
}: Props) {
  return (
    <motion.div
      variants={stagger(0.1)}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.4 }}
      className={cn(
        'flex flex-col gap-6 md:flex-row md:items-end md:justify-between',
        align === 'center' && 'items-center text-center md:flex-col md:items-center',
        className,
      )}
    >
      <div className={cn('max-w-3xl', align === 'center' && 'mx-auto')}>
        {eyebrow && (
          <motion.p
            variants={fadeUp}
            className={cn(
              'text-brand mb-4 text-sm font-semibold tracking-[0.18em] uppercase',
              invert && 'text-brand-400',
            )}
          >
            {eyebrow}
          </motion.p>
        )}
        <motion.h2
          variants={fadeUp}
          className={cn('text-display text-4xl text-balance sm:text-5xl lg:text-6xl', invert && 'text-white')}
        >
          {title}
        </motion.h2>
        {description && (
          <motion.p
            variants={fadeUp}
            className={cn(
              'mt-5 text-lg leading-relaxed text-pretty text-neutral-600 dark:text-neutral-400',
              invert && 'text-neutral-300',
            )}
          >
            {description}
          </motion.p>
        )}
      </div>
      {action && <motion.div variants={fadeUp}>{action}</motion.div>}
    </motion.div>
  )
}
