import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { useRef } from 'react'
import { cn } from '@/lib/utils'

interface Props {
  src: string
  alt: string
  className?: string
  imgClassName?: string
  /** biên độ dịch chuyển (% chiều cao ảnh) */
  strength?: number
  priority?: boolean
}

/** Ảnh trôi chậm hơn nội dung khi cuộn: tạo chiều sâu. */
export function ParallaxImage({ src, alt, className, imgClassName, strength = 12, priority }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [`-${strength}%`, `${strength}%`])

  return (
    <div ref={ref} className={cn('relative overflow-hidden', className)}>
      <motion.img
        src={src}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        style={reduce ? undefined : { y, scale: 1 + (strength * 2.2) / 100 }}
        className={cn('absolute inset-0 h-full w-full object-cover will-change-transform', imgClassName)}
      />
    </div>
  )
}
