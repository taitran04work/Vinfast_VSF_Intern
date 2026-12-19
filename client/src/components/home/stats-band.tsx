import { animate, motion, useInView, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { STATS, type Stat } from '@/data/home'
import { formatNumber } from '@/lib/format'
import { fadeUp, stagger } from '@/lib/motion'

export function StatsBand() {
  return (
    <section className="container-page py-28 md:py-36" aria-label="Con số nổi bật">
      <motion.dl
        className="grid grid-cols-2 gap-x-6 gap-y-14 lg:grid-cols-4 lg:gap-x-12"
        variants={stagger(0.12)}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.4 }}
      >
        {STATS.map((s) => (
          <motion.div
            key={s.label}
            variants={fadeUp}
            className="border-t border-neutral-200 pt-6 dark:border-white/10"
          >
            <dd className="text-display text-[2.125rem] tabular-nums sm:text-6xl lg:text-[3.5rem] xl:text-[4rem]">
              <CountUp stat={s} />
            </dd>
            <dt className="mt-3 max-w-[16rem] text-[15px] text-neutral-500 dark:text-neutral-400">
              {s.label}
            </dt>
          </motion.div>
        ))}
      </motion.dl>
    </section>
  )
}

function CountUp({ stat }: { stat: Stat }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, amount: 0.8 })
  const reduce = useReducedMotion()
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!inView || reduce) return
    const controls = animate(0, stat.value, {
      duration: 2.2,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setValue(Math.round(v)),
    })
    return () => controls.stop()
  }, [inView, reduce, stat.value])

  return (
    <span ref={ref} aria-label={`${formatNumber(stat.value)}${stat.suffix}`}>
      <span aria-hidden>
        {formatNumber(reduce ? stat.value : value)}
        <span className="text-brand">{stat.suffix}</span>
      </span>
    </span>
  )
}
