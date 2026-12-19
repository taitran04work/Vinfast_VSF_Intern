import { motion, type Variants } from 'framer-motion'
import type { ReactNode } from 'react'
import { fadeUp } from '@/lib/motion'
import { cn } from '@/lib/utils'

type Tag = 'div' | 'section' | 'li' | 'ul' | 'h2' | 'p' | 'span' | 'article'

interface RevealProps {
  children: ReactNode
  variants?: Variants
  className?: string
  delay?: number
  as?: Tag
  amount?: number
}

/** Hiện dần phần tử khi cuộn tới (một lần). */
export function Reveal({
  children,
  variants = fadeUp,
  className,
  delay = 0,
  as = 'div',
  amount = 0.25,
}: RevealProps) {
  const Comp = motion[as]
  return (
    <Comp
      className={cn(className)}
      variants={variants}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount }}
      transition={delay ? { delay } : undefined}
    >
      {children}
    </Comp>
  )
}

/** Chia câu thành từng dòng/chữ và hiện lần lượt từ dưới lên */
export function RevealWords({ text, className }: { text: string; className?: string }) {
  const words = text.split(' ')
  return (
    <motion.span
      className={cn('inline', className)}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.5 }}
      transition={{ staggerChildren: 0.045 }}
      aria-label={text}
    >
      {words.map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.12em] align-bottom" aria-hidden>
          <motion.span
            className="inline-block"
            variants={{
              hidden: { y: '110%' },
              show: { y: '0%', transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] } },
            }}
          >
            {w}
            {i < words.length - 1 ? '\u00a0' : ''}
          </motion.span>
        </span>
      ))}
    </motion.span>
  )
}
