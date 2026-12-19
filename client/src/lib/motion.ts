import type { Transition, Variants } from 'framer-motion'

export const easeOutExpo: [number, number, number, number] = [0.16, 1, 0.3, 1]
export const easeInOutQuart: [number, number, number, number] = [0.76, 0, 0.24, 1]

export const smooth: Transition = { duration: 1.1, ease: easeOutExpo }

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 48 },
  show: { opacity: 1, y: 0, transition: smooth },
}

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 1.2, ease: easeOutExpo } },
}

export const slideLeft: Variants = {
  hidden: { opacity: 0, x: 80 },
  show: { opacity: 1, x: 0, transition: smooth },
}

export const slideRight: Variants = {
  hidden: { opacity: 0, x: -80 },
  show: { opacity: 1, x: 0, transition: smooth },
}

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.94 },
  show: { opacity: 1, scale: 1, transition: { duration: 1.2, ease: easeOutExpo } },
}

export const stagger = (staggerChildren = 0.08, delayChildren = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren, delayChildren } },
})
