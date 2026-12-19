import { motion } from 'framer-motion'
import { useMemo } from 'react'
import { fadeUp, stagger } from '@/lib/motion'
import type { CarSpec } from '@/types/api'

export function SpecsGrid({ specs }: { specs: CarSpec[] }) {
  const groups = useMemo(() => {
    const map = new Map<string, CarSpec[]>()
    for (const s of specs) map.set(s.group, [...(map.get(s.group) ?? []), s])
    return [...map.entries()]
  }, [specs])

  return (
    <div className="grid gap-x-12 gap-y-14 md:grid-cols-2">
      {groups.map(([group, items]) => (
        <motion.section
          key={group}
          aria-label={group}
          variants={stagger(0.05)}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, amount: 0.3 }}
        >
          <motion.h3
            variants={fadeUp}
            className="text-brand mb-4 text-sm font-semibold tracking-[0.16em] uppercase"
          >
            {group}
          </motion.h3>
          <dl>
            {items.map((s) => (
              <motion.div
                key={s.label}
                variants={fadeUp}
                className="flex items-baseline justify-between gap-6 border-b border-neutral-200 py-4 dark:border-white/10"
              >
                <dt className="text-neutral-500 dark:text-neutral-400">{s.label}</dt>
                <dd className="text-right font-medium">{s.value}</dd>
              </motion.div>
            ))}
          </dl>
        </motion.section>
      ))}
    </div>
  )
}
