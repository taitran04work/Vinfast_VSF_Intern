import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { formatNumber, formatVnd } from '@/lib/format'
import { easeOutExpo, fadeUp, stagger } from '@/lib/motion'
import type { CarDetail } from '@/types/api'

export function CarHero({ car }: { car: CarDetail }) {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const imgY = useTransform(scrollYProgress, [0, 1], ['0%', '20%'])
  const imgScale = useTransform(scrollYProgress, [0, 1], [1.04, 1.16])
  const contentOpacity = useTransform(scrollYProgress, [0, 0.6], [1, 0])

  const best = car.versions.reduce((a, v) => (v.powerKw > a.powerKw ? v : a), car.versions[0]!)
  const quickest = Math.min(...car.versions.map((v) => v.acceleration))
  const facts = [
    { value: `${formatNumber(car.rangeKm)} km`, label: 'Quãng đường tối đa' },
    { value: `${formatNumber(quickest, 1)} giây`, label: 'Tăng tốc 0–100 km/h' },
    { value: `${best.powerKw} kW`, label: 'Công suất tối đa' },
    { value: `${car.seats} chỗ`, label: 'Số chỗ ngồi' },
  ]

  return (
    <section
      ref={ref}
      className="bg-ink relative isolate h-[100svh] min-h-[640px] overflow-hidden text-white"
    >
      <motion.img
        src={car.heroImage}
        alt={car.name}
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 -z-10 h-full w-full object-cover"
        style={reduce ? undefined : { y: imgY, scale: imgScale }}
        initial={reduce ? false : { opacity: 0, scale: 1.12 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.6, ease: easeOutExpo }}
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/90 via-black/30 to-black/45" />

      <motion.div
        className="container-page flex h-full flex-col justify-end pb-10 md:pb-14"
        style={reduce ? undefined : { opacity: contentOpacity }}
      >
        <motion.div variants={stagger(0.1, 0.25)} initial="hidden" animate="show">
          <motion.p
            variants={fadeUp}
            className="text-sm font-semibold tracking-[0.2em] text-white/75 uppercase"
          >
            {car.type} · Giá từ {formatVnd(car.priceFrom)}
          </motion.p>
          <motion.h1 variants={fadeUp} className="text-display mt-4 text-6xl sm:text-7xl lg:text-[8rem]">
            {car.name.replace('VinFast ', '')}
          </motion.h1>
          <motion.p variants={fadeUp} className="mt-4 max-w-xl text-lg text-white/80 sm:text-xl">
            {car.tagline}
          </motion.p>
          <motion.div variants={fadeUp} className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="light">
              <Link to={`/xe/${car.slug}/cau-hinh`}>
                Cấu hình & tính giá <ArrowRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="glass">
              <Link to={`/dang-ky?loai=lai-thu&xe=${car.slug}`}>Đăng ký lái thử</Link>
            </Button>
          </motion.div>

          <motion.dl
            variants={fadeUp}
            className="mt-12 grid grid-cols-2 gap-6 border-t border-white/20 pt-8 md:grid-cols-4"
          >
            {facts.map((f) => (
              <div key={f.label}>
                <dd className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{f.value}</dd>
                <dt className="mt-1 text-sm text-white/65">{f.label}</dt>
              </div>
            ))}
          </motion.dl>
        </motion.div>
      </motion.div>
    </section>
  )
}
