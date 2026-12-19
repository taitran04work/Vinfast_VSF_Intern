import { motion } from 'framer-motion'
import { ArrowUpRight, BatteryFull, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { CAR_TYPE_LABEL } from '@/lib/labels'
import { formatNumber, formatVnd } from '@/lib/format'
import { easeOutExpo } from '@/lib/motion'
import type { CarSummary } from '@/types/api'

export function CarCard({ car, priority }: { car: CarSummary; priority?: boolean }) {
  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.8, ease: easeOutExpo }}
      className="group relative"
    >
      <Link
        to={`/xe/${car.slug}`}
        className="block rounded-3xl focus-visible:outline-offset-4"
        aria-label={`${car.name}, giá từ ${formatVnd(car.priceFrom)}`}
      >
        <div className="bg-mist dark:bg-ink-card relative aspect-[4/3] overflow-hidden rounded-3xl">
          <img
            src={car.cardImage}
            alt={car.name}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            width={1200}
            height={900}
            className="h-full w-full object-cover transition-transform duration-[1.4s] ease-(--ease-out-expo) group-hover:scale-[1.06]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-80" />
          <span className="text-ink absolute top-4 left-4 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold backdrop-blur">
            {CAR_TYPE_LABEL[car.type]}
          </span>
          <span className="text-ink shadow-lift absolute right-4 bottom-4 grid size-12 translate-y-2 place-items-center rounded-full bg-white opacity-0 transition-all duration-500 ease-(--ease-out-expo) group-hover:translate-y-0 group-hover:opacity-100">
            <ArrowUpRight className="size-5" />
          </span>
        </div>
        <div className="mt-5 flex items-start justify-between gap-4 px-1">
          <div>
            <h3 className="text-2xl font-semibold tracking-tight">{car.name}</h3>
            <p className="mt-1 line-clamp-1 text-[15px] text-neutral-500 dark:text-neutral-400">
              {car.tagline}
            </p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-xs text-neutral-500">Giá từ</p>
            <p className="font-semibold tabular-nums">{formatVnd(car.priceFrom)}</p>
          </div>
        </div>
        <div className="mt-4 flex gap-5 px-1 text-sm text-neutral-600 dark:text-neutral-400">
          <span className="flex items-center gap-1.5">
            <BatteryFull className="text-brand size-4" aria-hidden /> {formatNumber(car.rangeKm)} km
          </span>
          <span className="flex items-center gap-1.5">
            <Users className="text-brand size-4" aria-hidden /> {car.seats} chỗ
          </span>
        </div>
      </Link>
    </motion.article>
  )
}
