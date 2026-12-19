import { motion } from 'framer-motion'
import { Check } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { formatNumber, formatVnd } from '@/lib/format'
import { fadeUp, stagger } from '@/lib/motion'
import type { CarDetail } from '@/types/api'

export function Versions({ car }: { car: CarDetail }) {
  return (
    <motion.div
      className="grid gap-6 md:grid-cols-2"
      variants={stagger(0.12)}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.25 }}
    >
      {car.versions.map((v, i) => (
        <motion.article
          key={v.id}
          variants={fadeUp}
          className={
            i === car.versions.length - 1
              ? 'bg-ink dark:bg-ink-card relative flex flex-col rounded-3xl p-8 text-white sm:p-10 dark:ring-1 dark:ring-white/10'
              : 'bg-mist dark:bg-ink-soft relative flex flex-col rounded-3xl p-8 sm:p-10'
          }
        >
          <h3 className="text-3xl font-semibold tracking-tight">
            {car.name.replace('VinFast ', '')} {v.name}
          </h3>
          <p className="mt-2 text-sm opacity-70">Giá thuê pin</p>
          <p className="text-2xl font-semibold tabular-nums">{formatVnd(v.price)}</p>
          <p className="mt-1 text-sm opacity-70">
            Mua pin: {formatVnd(v.price + v.batteryPrice)} · Thuê pin {formatVnd(v.batteryRentalMonthly)}
            /tháng
          </p>
          <dl className="mt-8 grid grid-cols-3 gap-4 border-y border-current/10 py-6">
            <div>
              <dd className="text-xl font-semibold tabular-nums">{formatNumber(v.rangeKm)} km</dd>
              <dt className="text-xs opacity-60">Quãng đường</dt>
            </div>
            <div>
              <dd className="text-xl font-semibold tabular-nums">{v.powerKw} kW</dd>
              <dt className="text-xs opacity-60">Công suất</dt>
            </div>
            <div>
              <dd className="text-xl font-semibold tabular-nums">{formatNumber(v.acceleration, 1)}s</dd>
              <dt className="text-xs opacity-60">0–100 km/h</dt>
            </div>
          </dl>
          <ul className="mt-6 flex-1 space-y-3">
            {v.features.map((f) => (
              <li key={f} className="flex gap-3 text-[15px]">
                <Check className="text-brand mt-0.5 size-4 shrink-0" aria-hidden /> {f}
              </li>
            ))}
          </ul>
          <Button
            asChild
            className="mt-8 w-full sm:w-auto"
            variant={i === car.versions.length - 1 ? 'light' : 'dark'}
          >
            <Link to={`/xe/${car.slug}/cau-hinh?phien-ban=${v.id}`}>Chọn {v.name}</Link>
          </Button>
        </motion.article>
      ))}
    </motion.div>
  )
}
